import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  AI_MODEL,
  extractCitationsFromInteraction,
  formatGeminiError,
  getGeminiClient,
} from './src/server/gemini.ts';
import { isVerifiedAdmin, requireAuth, type AuthRequest } from './src/server/auth.ts';
import { AUTHORITATIVE_SOURCES, checkSourceReachability } from './src/server/sources.ts';
import { VERIFIED_REFERENCE_OPPORTUNITIES } from './src/server/seedOpportunities.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

// Security headers (iframe-friendly, no X-Frame-Options)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'LawPath AI' });
});

app.get('/api/discover/sources', (_req, res) => {
  res.json({ sources: AUTHORITATIVE_SOURCES });
});

app.get('/api/opportunities/reference', (_req, res) => {
  res.json({ opportunities: VERIFIED_REFERENCE_OPPORTUNITIES });
});

// Safe SSRF-protected live source reachability check
const verifySourceSchema = z.object({
  url: z.string().url().max(600),
});

app.post('/api/discover/verify-source', requireAuth, async (req: AuthRequest, res) => {
  const parsed = verifySourceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid URL provided.' });
    return;
  }
  const result = await checkSourceReachability(parsed.data.url);
  res.json(result);
});

// Daily Automated Discovery Pipeline using Gemini Google Search Grounding
const discoveryRunSchema = z.object({
  focusQuery: z.string().max(240).optional(),
  categories: z.array(z.enum(['Scholarship', 'Internship', 'Fellowship', 'Program'])).max(4).optional(),
  sourceIds: z.array(z.string().max(64)).max(25).optional(),
  existingDedupKeys: z.array(z.string().max(240)).max(200).optional(),
  prioritizePakistan: z.boolean().optional(),
});

app.post('/api/discover/run', requireAuth, async (req: AuthRequest, res) => {
  const parsed = discoveryRunSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid discovery request parameters.' });
    return;
  }

  const startedAt = new Date().toISOString();
  const {
    focusQuery = 'law scholarships internships fellowships 2026 2027',
    categories = ['Scholarship', 'Internship', 'Fellowship'],
    sourceIds,
    existingDedupKeys = [],
    prioritizePakistan = true,
  } = parsed.data;

  const selectedSources = sourceIds?.length
    ? AUTHORITATIVE_SOURCES.filter((s) => sourceIds.includes(s.id) && s.enabled)
    : AUTHORITATIVE_SOURCES.filter((s) => s.enabled).slice(0, 12);

  if (selectedSources.length === 0) {
    res.status(400).json({ error: 'No enabled sources matched your selection.' });
    return;
  }

  const existingSet = new Set(existingDedupKeys.map((k) => k.toLowerCase()));

  try {
    const ai = getGeminiClient();
    const sourceListText = selectedSources.map((s) => `- ${s.name} (${s.url})`).join('\n');
    const prompt = `Search official institutional websites right now for REAL, verifiable ${categories.join(', ')} opportunities for law students, LLB/LLM graduates, and legal researchers.
${prioritizePakistan ? 'Prioritize opportunities eligible for Pakistani law students as well as global international applicants.' : 'Focus on global international applicants.'}
Search focus: ${focusQuery}

Prioritize these official sources:
${sourceListText}

STRICT ACCURACY RULES:
1. ONLY include REAL programs verified in live search results from official domains (.org, .gov, .edu, .ac.uk, .de, .int, .eu, rsilpak.org, usefp.org, etc.).
2. NEVER fabricate deadlines, stipends, or payment claims. If a deadline is rolling or varies by cycle, say "Check official portal" rather than inventing a date.
3. Clearly distinguish Fully Funded, Partially Funded, Paid, Unpaid, Stipend Only, Tuition Only, or Unknown.
4. Provide the exact officialSourceUrl from your search results.
5. Return between 4 and 8 opportunities in strict JSON wrapped in a \`\`\`json code block matching this exact shape:
{
  "opportunities": [
    {
      "title": "string",
      "organization": "string",
      "description": "string (2-3 factual sentences)",
      "category": "Scholarship" | "Internship" | "Fellowship" | "Program",
      "legalFields": ["International Law"],
      "country": "string",
      "region": "Pakistan" | "International" | "Global",
      "eligibleNationalities": "string",
      "pakistanEligible": true,
      "academicRequirements": "string",
      "minCgpa": "string",
      "requiredExperience": "string",
      "languageRequirements": "string",
      "fundingType": "Fully Funded" | "Partially Funded" | "Paid" | "Unpaid" | "Stipend Only" | "Tuition Only" | "Unknown",
      "tuitionCoverage": "string",
      "monthlyStipend": "string",
      "travelSupport": "string",
      "accommodationSupport": "string",
      "deadline": "string",
      "duration": "string",
      "workArrangement": "Onsite" | "Remote" | "Hybrid",
      "employmentType": "Full-time" | "Part-time" | "Academic",
      "officialApplyUrl": "https://...",
      "officialSourceUrl": "https://...",
      "sourceId": "matching source id or web-discovery",
      "requiredDocuments": ["string"],
      "applicationProcedure": "string"
    }
  ],
  "notes": "Brief factual summary of what could or could not be verified"
}`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const rawText = interaction.output_text ?? '';
    const citations = extractCitationsFromInteraction(interaction as unknown as { steps?: Array<Record<string, unknown>> });

    // Extract JSON block cleanly
    let parsedJson: { opportunities?: Array<Record<string, unknown>>; notes?: string } = {};
    const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(rawText);
    const jsonCandidate = fenceMatch ? fenceMatch[1].trim() : rawText.trim();
    try {
      parsedJson = JSON.parse(jsonCandidate);
    } catch {
      const startIdx = rawText.indexOf('{');
      const endIdx = rawText.lastIndexOf('}');
      if (startIdx >= 0 && endIdx > startIdx) {
        parsedJson = JSON.parse(rawText.slice(startIdx, endIdx + 1));
      } else {
        throw new Error('Discovery search returned unstructured output. No fabricated entries were added.');
      }
    }

    const rawOpps = Array.isArray(parsedJson.opportunities) ? parsedJson.opportunities : [];
    const today = new Date().toISOString().slice(0, 10);
    const discovered: Array<Record<string, unknown>> = [];
    let duplicatesSkipped = 0;

    for (const item of rawOpps) {
      const title = typeof item.title === 'string' ? item.title.trim() : '';
      const org = typeof item.organization === 'string' ? item.organization.trim() : '';
      const sourceUrl = typeof item.officialSourceUrl === 'string' ? item.officialSourceUrl.trim() : '';
      if (!title || !org || !/^https?:\/\//i.test(sourceUrl)) continue;

      const dedupKey = `${sourceUrl.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '').toLowerCase()}::${title.toLowerCase().slice(0, 60)}`;
      if (existingSet.has(dedupKey)) {
        duplicatesSkipped += 1;
        continue;
      }
      existingSet.add(dedupKey);

      const safeId = `disc-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48)}-${Math.random().toString(36).slice(2, 7)}`;
      const isAdmin = isVerifiedAdmin(req.user);

      discovered.push({
        id: safeId,
        title: title.slice(0, 230),
        organization: org.slice(0, 175),
        description: String(item.description || '').slice(0, 3500),
        category: ['Scholarship', 'Internship', 'Fellowship', 'Program'].includes(String(item.category))
          ? item.category
          : 'Scholarship',
        legalFields: Array.isArray(item.legalFields) ? item.legalFields.slice(0, 8).map(String) : ['International Law'],
        country: String(item.country || 'International').slice(0, 90),
        region: ['Pakistan', 'International', 'Global'].includes(String(item.region)) ? item.region : 'International',
        eligibleNationalities: String(item.eligibleNationalities || 'Check official portal').slice(0, 380),
        pakistanEligible: Boolean(item.pakistanEligible ?? true),
        academicRequirements: String(item.academicRequirements || 'Check official portal').slice(0, 750),
        minCgpa: String(item.minCgpa || 'Not specified — check portal').slice(0, 40),
        requiredExperience: String(item.requiredExperience || 'Check official portal').slice(0, 550),
        languageRequirements: String(item.languageRequirements || 'Check official portal').slice(0, 380),
        fundingType: [
          'Fully Funded',
          'Partially Funded',
          'Paid',
          'Unpaid',
          'Stipend Only',
          'Tuition Only',
          'Unknown',
        ].includes(String(item.fundingType))
          ? item.fundingType
          : 'Unknown',
        tuitionCoverage: String(item.tuitionCoverage || 'Verify on official portal').slice(0, 180),
        monthlyStipend: String(item.monthlyStipend || 'Verify on official portal').slice(0, 180),
        travelSupport: String(item.travelSupport || 'Verify on official portal').slice(0, 180),
        accommodationSupport: String(item.accommodationSupport || 'Verify on official portal').slice(0, 180),
        deadline: String(item.deadline || 'Check official portal').slice(0, 60),
        publishedDate: today,
        duration: String(item.duration || 'Varies').slice(0, 90),
        workArrangement: ['Onsite', 'Remote', 'Hybrid'].includes(String(item.workArrangement))
          ? item.workArrangement
          : 'Onsite',
        employmentType: ['Full-time', 'Part-time', 'Academic'].includes(String(item.employmentType))
          ? item.employmentType
          : 'Academic',
        officialApplyUrl:
          typeof item.officialApplyUrl === 'string' && /^https?:\/\//i.test(item.officialApplyUrl)
            ? item.officialApplyUrl.slice(0, 580)
            : sourceUrl.slice(0, 580),
        officialSourceUrl: sourceUrl.slice(0, 580),
        requiredDocuments: Array.isArray(item.requiredDocuments)
          ? item.requiredDocuments.slice(0, 12).map((d) => String(d).slice(0, 180))
          : ['CV / Resume', 'Academic Transcripts', 'Motivation Letter'],
        applicationProcedure: String(item.applicationProcedure || 'Apply via the official source URL.').slice(0, 1400),
        dateDiscovered: today,
        lastVerifiedDate: today,
        status: isAdmin ? 'active' : 'pending_review',
        verificationStatus: isAdmin ? 'verified' : 'pending_review',
        sourceId: String(item.sourceId || 'search-discovery').slice(0, 100),
        dedupKey: dedupKey.slice(0, 190),
        submittedBy: req.user!.uid,
      });
    }

    const completedAt = new Date().toISOString();
    res.json({
      run: {
        id: `run-${Date.now()}`,
        startedAt,
        completedAt,
        trigger: isVerifiedAdmin(req.user) ? 'manual_admin' : 'manual_user',
        status: discovered.length > 0 || citations.length > 0 ? 'completed' : 'partial',
        sourcesChecked: selectedSources.length,
        sourcesFailed: 0,
        newFound: discovered.length,
        duplicatesSkipped,
        summary:
          parsedJson.notes ||
          `Discovered ${discovered.length} opportunities across ${selectedSources.length} authoritative sources (${duplicatesSkipped} duplicates skipped).`,
        triggeredBy: req.user!.uid,
      },
      discovered,
      citations,
    });
  } catch (error) {
    console.error('Discovery run failed:', error);
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      error: formatted.message,
      run: {
        id: `run-${Date.now()}`,
        startedAt,
        completedAt: new Date().toISOString(),
        trigger: isVerifiedAdmin(req.user) ? 'manual_admin' : 'manual_user',
        status: 'failed',
        sourcesChecked: 0,
        sourcesFailed: selectedSources.length,
        newFound: 0,
        duplicatesSkipped: 0,
        summary: 'Automated discovery run failed — sources were not marked as checked.',
        triggeredBy: req.user!.uid,
      },
    });
  }
});

// AI Eligibility & Match Analysis for a single opportunity
const analyzeSchema = z.object({
  opportunity: z.record(z.string(), z.unknown()),
  profile: z.record(z.string(), z.unknown()),
});

app.post('/api/ai/analyze-eligibility', requireAuth, async (req: AuthRequest, res) => {
  const parsed = analyzeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid analysis request.' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      system_instruction:
        'You are LawPath AI, a rigorous, honest legal scholarship and internship admissions advisor. Assess eligibility strictly based on the provided opportunity details and the user profile. Never invent credentials the user does not have, never guarantee admission, and explicitly highlight if Pakistani citizenship creates eligibility opportunities or restrictions.',
      input: `Analyze how well this applicant matches the opportunity.

OPPORTUNITY:
${JSON.stringify(parsed.data.opportunity, null, 2)}

APPLICANT PROFILE:
${JSON.stringify(parsed.data.profile, null, 2)}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            matchPercentage: { type: 'integer', description: 'Realistic match percentage 0 to 100 based on actual eligibility, funding fit, legal specialization, and credentials.' },
            eligibilityStatus: {
              type: 'string',
              enum: ['Eligible', 'Likely Eligible', 'Conditional', 'May Not Meet Requirements'],
            },
            eligibilitySummary: { type: 'string', description: '2-3 sentence honest eligibility assessment.' },
            reasons: { type: 'array', items: { type: 'string' }, description: '3-5 specific reasons why it matches or is prioritized.' },
            missingQualifications: { type: 'array', items: { type: 'string' }, description: 'Missing requirements or unknowns to verify.' },
            weaknesses: { type: 'array', items: { type: 'string' }, description: 'Potential application weaknesses.' },
            suggestedImprovements: { type: 'array', items: { type: 'string' }, description: 'Concrete steps to strengthen profile.' },
            preparationSteps: { type: 'array', items: { type: 'string' }, description: 'Ordered action plan before the deadline.' },
          },
          required: [
            'matchPercentage',
            'eligibilityStatus',
            'eligibilitySummary',
            'reasons',
            'missingQualifications',
            'weaknesses',
            'suggestedImprovements',
            'preparationSteps',
          ],
        },
      },
    });

    const data = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({
      analysis: {
        ...data,
        opportunityId: String(parsed.data.opportunity.id || ''),
        generatedBy: 'ai',
      },
    });
  } catch (error) {
    console.error('Eligibility analysis error:', error);
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// "Ask AI About This Opportunity" Q&A
const askSchema = z.object({
  question: z.string().min(2).max(1000),
  opportunity: z.record(z.string(), z.unknown()),
  profile: z.record(z.string(), z.unknown()).optional(),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(4000) }))
    .max(12)
    .optional(),
});

app.post('/api/ai/ask-opportunity', requireAuth, async (req: AuthRequest, res) => {
  const parsed = askSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid question payload.' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const historyText = (parsed.data.history ?? [])
      .map((m) => `${m.role === 'user' ? 'Student' : 'LawPath AI'}: ${m.text}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      system_instruction:
        'You are LawPath AI, an accurate legal opportunity advisor. Answer strictly using the provided official opportunity information and the student profile. Never invent deadlines, stipends, IELTS waivers, or guarantees of admission. If a detail is not confirmed in the provided data, clearly state that the applicant must verify it on the official source URL provided.',
      input: `OPPORTUNITY RECORD:
${JSON.stringify(parsed.data.opportunity, null, 2)}

STUDENT PROFILE:
${JSON.stringify(parsed.data.profile ?? {}, null, 2)}

${historyText ? `PRIOR CONVERSATION:\n${historyText}\n` : ''}
STUDENT QUESTION: ${parsed.data.question}`,
      store: false,
    });

    res.json({ answer: interaction.output_text || 'I could not generate a response for this question.' });
  } catch (error) {
    console.error('Ask opportunity error:', error);
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// AI Application Assistant — Draft Documents (never invents user achievements!)
const draftSchema = z.object({
  draftType: z.enum([
    'Scholarship Motivation Letter',
    'Internship Cover Letter',
    'Personal Statement',
    'CV Improvement Review',
    'Research Proposal Outline',
    'Recommendation Letter Guidance',
    'Interview Preparation Guide',
  ]),
  opportunity: z.record(z.string(), z.unknown()).optional(),
  profile: z.record(z.string(), z.unknown()),
  customInstructions: z.string().max(1500).optional(),
});

app.post('/api/ai/draft-document', requireAuth, async (req: AuthRequest, res) => {
  const parsed = draftSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid draft request.' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      system_instruction: `You are LawPath AI's senior legal applications editor. Draft polished, tailored ${parsed.data.draftType} content strictly using facts present in the student profile and target opportunity.
CRITICAL INTEGRITY RULES:
- NEVER fabricate or invent degrees, publications, awards, grades, employers, or volunteer work that are not stated in the profile.
- Where a detail is missing from the user's profile, insert a clear placeholder in square brackets like [Insert specific publication or moot court role] so the user can fill it in honestly.
- Write in crisp, authoritative, natural legal-academic prose with zero clichés.`,
      input: `DOCUMENT TYPE: ${parsed.data.draftType}

TARGET OPPORTUNITY:
${parsed.data.opportunity ? JSON.stringify(parsed.data.opportunity, null, 2) : 'General legal scholarship / internship application'}

VERIFIED STUDENT PROFILE:
${JSON.stringify(parsed.data.profile, null, 2)}

ADDITIONAL NOTES FROM STUDENT:
${parsed.data.customInstructions || 'None provided.'}`,
      store: false,
    });

    res.json({ content: interaction.output_text || '' });
  } catch (error) {
    console.error('Draft generation error:', error);
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Mount Vite in dev or serve static dist in production
async function startServer() {
  const port = Number(process.env.PORT || 3000);
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`LawPath AI server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
