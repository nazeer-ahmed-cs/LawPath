import { GoogleGenAI } from '@google/genai';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

export const AI_MODEL = 'gemini-helium';

export interface CitationSource {
  url: string;
  title?: string;
}

export function extractCitationsFromInteraction(interaction: { steps?: Array<Record<string, unknown>> }): CitationSource[] {
  const seen = new Set<string>();
  const citations: CitationSource[] = [];
  for (const step of interaction.steps ?? []) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block && typeof block === 'object' && (block as { type?: string }).type === 'text') {
          const annotations = (block as { annotations?: Array<{ type?: string; url?: string; title?: string }> }).annotations;
          if (Array.isArray(annotations)) {
            for (const ann of annotations) {
              if (ann.type === 'url_citation' && ann.url && /^https?:\/\//i.test(ann.url) && !seen.has(ann.url)) {
                seen.add(ann.url);
                citations.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }
  }
  return citations;
}

export function formatGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('GEMINI_API_KEY')) {
    return {
      status: 503,
      message: 'AI service key is not configured. Please check Settings > Secrets.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message: 'AI service authorization failed. Please verify the API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI service rate limit or quota reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: 'AI request could not be completed. Please try again.',
  };
}
