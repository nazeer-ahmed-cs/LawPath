import { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileText,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type { MatchAnalysis, Opportunity, UserProfile } from '../types.ts';

interface OpportunityDetailDrawerProps {
  opportunity: Opportunity;
  baselineMatch: MatchAnalysis;
  profile: UserProfile | null;
  saved: boolean;
  isSignedIn: boolean;
  onClose: () => void;
  onToggleSave: (opp: Opportunity) => void;
  onTrackApplication: (opp: Opportunity) => void;
  onOpenDraftAssistant: (opp: Opportunity) => void;
  onRequireAuth: () => void;
}

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
}

const SUGGESTED_QUESTIONS = [
  'Am I eligible?',
  'Can Pakistani students apply?',
  'Is this fully funded?',
  'What documents do I need?',
  'Is IELTS required?',
  'How can I improve my chances?',
];

export function OpportunityDetailDrawer({
  opportunity,
  baselineMatch,
  profile,
  saved,
  isSignedIn,
  onClose,
  onToggleSave,
  onTrackApplication,
  onOpenDraftAssistant,
  onRequireAuth,
}: OpportunityDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'eligibility' | 'ask-ai'>('overview');
  const [aiAnalysis, setAiAnalysis] = useState<MatchAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  const [chatHistory, setChatHistory] = useState<ChatMsg[]>([]);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState('');

  const displayMatch = aiAnalysis || baselineMatch;

  const runDeepAnalysis = async () => {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    setAnalyzing(true);
    setAnalysisError('');
    try {
      const res = await authFetch('/api/ai/analyze-eligibility', {
        method: 'POST',
        body: JSON.stringify({ opportunity, profile: profile || {} }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed.');
      setAiAnalysis(data.analysis);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Unable to run AI eligibility analysis.');
    } finally {
      setAnalyzing(false);
    }
  };

  const askQuestion = async (qText?: string) => {
    const prompt = (qText ?? question).trim();
    if (!prompt) return;
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    setQuestion('');
    setAskError('');
    const nextHistory: ChatMsg[] = [...chatHistory, { role: 'user', text: prompt }];
    setChatHistory(nextHistory);
    setAsking(true);
    try {
      const res = await authFetch('/api/ai/ask-opportunity', {
        method: 'POST',
        body: JSON.stringify({
          question: prompt,
          opportunity,
          profile: profile || {},
          history: chatHistory.slice(-8),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to get answer.');
      setChatHistory([...nextHistory, { role: 'assistant', text: data.answer }]);
    } catch (err) {
      setAskError(err instanceof Error ? err.message : 'Assistant error.');
    } finally {
      setAsking(false);
    }
  };

  const safeHref = (url?: string) => (url && /^https?:\/\//i.test(url) ? url : undefined);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#09111E]/60 backdrop-blur-[2px]">
      <div className="animate-panel flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
        {/* Header */}
        <div className="border-b border-slate-200 px-6 py-5 dark:border-[#1E2D45]">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-[#96752B] dark:text-[#D4B05E]">{opportunity.category}</span>
                <span aria-hidden="true">·</span>
                <span>{opportunity.country}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{displayMatch.matchPercentage}% match</span>
              </div>
              <h2 className="mt-1.5 font-display text-xl font-semibold leading-snug text-[#0B1F3A] dark:text-white sm:text-2xl">
                {opportunity.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{opportunity.organization}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close opportunity details"
              className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {safeHref(opportunity.officialApplyUrl || opportunity.officialSourceUrl) && (
              <a
                href={safeHref(opportunity.officialApplyUrl || opportunity.officialSourceUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-md bg-[#0B1F3A] px-4 py-2 text-xs font-medium text-white hover:bg-[#132d52] dark:bg-[#B08D3B] dark:text-[#09111E] dark:hover:bg-[#D4B05E]"
              >
                <span>Official Application</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onToggleSave(opportunity)}
              className="flex items-center gap-1.5 rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {saved ? <BookmarkCheck className="h-3.5 w-3.5 text-[#96752B]" /> : <Bookmark className="h-3.5 w-3.5" />}
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={() => onTrackApplication(opportunity)}
              className="flex items-center gap-1.5 rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Track Application</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenDraftAssistant(opportunity)}
              className="flex items-center gap-1.5 rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Draft Letter</span>
            </button>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="mt-5 flex gap-6 border-b border-slate-200 -mb-5 dark:border-[#1E2D45]">
            {[
              { id: 'overview', label: 'Details & Funding' },
              { id: 'eligibility', label: 'AI Eligibility Analysis' },
              { id: 'ask-ai', label: 'Ask AI About This' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`border-b-2 pb-3 text-xs font-semibold whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-[#0B1F3A] text-[#0B1F3A] dark:border-[#D4B05E] dark:text-[#D4B05E]'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {activeTab === 'overview' && (
            <div className="space-y-7 text-sm">
              {/* Verification Notice */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 text-xs dark:border-[#1E2D45]">
                <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                  <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <span className="font-medium">
                    {opportunity.verificationStatus === 'verified'
                      ? 'Verified official source'
                      : 'Pending manual verification'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Last checked: {opportunity.lastVerifiedDate || opportunity.dateDiscovered || 'Unknown'}
                  </span>
                </div>
                {safeHref(opportunity.officialSourceUrl) && (
                  <a
                    href={safeHref(opportunity.officialSourceUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#96752B] hover:underline dark:text-[#D4B05E]"
                  >
                    View official source
                  </a>
                )}
              </div>

              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Program Description
                </h3>
                <p className="mt-2 leading-relaxed text-slate-700 dark:text-slate-300">{opportunity.description}</p>
              </section>

              {opportunity.organizationBackground && (
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Organization Background
                  </h3>
                  <p className="mt-2 leading-relaxed text-slate-700 dark:text-slate-300">
                    {opportunity.organizationBackground}
                  </p>
                </section>
              )}

              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Funding & Support
                </h3>
                <dl className="mt-3 grid gap-4 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2 dark:border-[#1E2D45]">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Funding classification</dt>
                    <dd className="mt-0.5 font-semibold text-[#0B1F3A] dark:text-white">{opportunity.fundingType}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Tuition coverage</dt>
                    <dd className="mt-0.5 text-slate-700 dark:text-slate-300">
                      {opportunity.tuitionCoverage || 'Verify on official portal'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Monthly stipend</dt>
                    <dd className="mt-0.5 text-slate-700 dark:text-slate-300">
                      {opportunity.monthlyStipend || 'Verify on official portal'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Travel & accommodation</dt>
                    <dd className="mt-0.5 text-slate-700 dark:text-slate-300">
                      {[opportunity.travelSupport, opportunity.accommodationSupport].filter(Boolean).join(' · ') ||
                        'Verify on official portal'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Eligibility & Timeline
                </h3>
                <dl className="mt-3 grid gap-4 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2 dark:border-[#1E2D45]">
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500 dark:text-slate-400">Eligible nationalities</dt>
                    <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                      {opportunity.eligibleNationalities || 'Verify on official portal'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Academic requirements</dt>
                    <dd className="mt-0.5 text-slate-700 dark:text-slate-300">
                      {opportunity.academicRequirements || 'Check official portal'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Minimum CGPA</dt>
                    <dd className="mt-0.5 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {opportunity.minCgpa || 'Not specified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Experience required</dt>
                    <dd className="mt-0.5 text-slate-700 dark:text-slate-300">
                      {opportunity.requiredExperience || 'Check official portal'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Language requirements</dt>
                    <dd className="mt-0.5 text-slate-700 dark:text-slate-300">
                      {opportunity.languageRequirements || 'Check official portal'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Deadline</dt>
                    <dd className="mt-0.5 font-mono font-medium tabular-nums text-[#0B1F3A] dark:text-[#D4B05E]">
                      {opportunity.deadline || 'Check official portal'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Duration & arrangement</dt>
                    <dd className="mt-0.5 text-slate-700 dark:text-slate-300">
                      {[opportunity.duration, opportunity.workArrangement, opportunity.employmentType]
                        .filter(Boolean)
                        .join(' · ')}
                    </dd>
                  </div>
                </dl>
              </section>

              {opportunity.requiredDocuments && opportunity.requiredDocuments.length > 0 && (
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Required Documents
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {opportunity.requiredDocuments.map((docItem) => (
                      <li key={docItem} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#96752B] dark:text-[#D4B05E]" />
                        <span>{docItem}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {opportunity.applicationProcedure && (
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Application Procedure
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {opportunity.applicationProcedure}
                  </p>
                </section>
              )}

              <p className="border-t border-slate-100 pt-4 text-[11px] leading-relaxed text-slate-400 dark:border-[#1E2D45] dark:text-slate-500">
                Accuracy note: Always confirm exact deadlines, stipend rates, and eligibility directly on the official
                source link before submitting. LawPath AI does not guarantee admission or selection.
              </p>
            </div>
          )}

          {activeTab === 'eligibility' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-[#1E2D45]">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {displayMatch.generatedBy === 'ai' ? 'Deep AI Evaluation' : 'Profile-Based Baseline Match'}
                  </p>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="font-mono text-3xl font-semibold tabular-nums text-[#0B1F3A] dark:text-[#D4B05E]">
                      {displayMatch.matchPercentage}%
                    </span>
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {displayMatch.eligibilityStatus}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={runDeepAnalysis}
                  className="rounded-md bg-[#0B1F3A] px-4 py-2 text-xs font-medium text-white hover:bg-[#132d52] disabled:opacity-60 dark:bg-[#B08D3B] dark:text-[#09111E] dark:hover:bg-[#D4B05E]"
                >
                  {analyzing ? 'Analyzing profile...' : aiAnalysis ? 'Refresh AI Analysis' : 'Run AI Eligibility Check'}
                </button>
              </div>

              {analysisError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
                  {analysisError}
                </div>
              )}

              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {displayMatch.eligibilitySummary}
              </p>

              <div className="space-y-5 text-xs">
                {displayMatch.reasons.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-slate-900 dark:text-white">Reasons for Recommendation</h4>
                    <ul className="mt-2 list-disc space-y-1.5 pl-4 text-slate-600 dark:text-slate-300">
                      {displayMatch.reasons.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {displayMatch.missingQualifications.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-slate-900 dark:text-white">Missing or Unverified Qualifications</h4>
                    <ul className="mt-2 list-disc space-y-1.5 pl-4 text-amber-800 dark:text-amber-300">
                      {displayMatch.missingQualifications.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {displayMatch.weaknesses.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-slate-900 dark:text-white">Potential Weaknesses</h4>
                    <ul className="mt-2 list-disc space-y-1.5 pl-4 text-slate-600 dark:text-slate-300">
                      {displayMatch.weaknesses.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {displayMatch.suggestedImprovements.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-slate-900 dark:text-white">Suggested Improvements</h4>
                    <ul className="mt-2 list-disc space-y-1.5 pl-4 text-slate-600 dark:text-slate-300">
                      {displayMatch.suggestedImprovements.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {displayMatch.preparationSteps.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-slate-900 dark:text-white">Recommended Preparation Plan</h4>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-slate-600 dark:text-slate-300">
                      {displayMatch.preparationSteps.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'ask-ai' && (
            <div className="flex h-full min-h-[420px] flex-col">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ask questions strictly grounded in this official opportunity record and your profile.
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => askQuestion(q)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-[#0B1F3A] dark:border-slate-800 dark:bg-[#09111E] dark:text-slate-300 dark:hover:border-[#D4B05E]"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="mt-5 flex-1 space-y-4 overflow-y-auto border-t border-slate-100 pt-4 dark:border-[#1E2D45]">
                {chatHistory.length === 0 && (
                  <p className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                    Select a quick prompt above or type your own question below.
                  </p>
                )}
                {chatHistory.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'ml-8 bg-[#0B1F3A] text-white dark:bg-[#1E3F6E]'
                        : 'mr-4 border border-slate-200 bg-slate-50 text-slate-800 dark:border-[#1E2D45] dark:bg-[#09111E] dark:text-slate-200'
                    }`}
                  >
                    {msg.text}
                  </div>
                ))}
                {asking && <p className="text-xs text-slate-400">Reviewing official record and your profile...</p>}
                {askError && (
                  <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                    {askError}
                  </p>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  askQuestion();
                }}
                className="mt-4 flex items-center gap-2 border-t border-slate-200 pt-4 dark:border-[#1E2D45]"
              >
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask about eligibility, documents, IELTS, or funding..."
                  className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none dark:border-slate-700 dark:bg-[#09111E] dark:text-white dark:focus:border-[#D4B05E]"
                />
                <button
                  type="submit"
                  disabled={asking || !question.trim()}
                  className="flex items-center gap-1.5 rounded-md bg-[#0B1F3A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#132d52] disabled:opacity-50 dark:bg-[#B08D3B] dark:text-[#09111E]"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Ask</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
