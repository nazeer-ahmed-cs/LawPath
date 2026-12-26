import { useState } from 'react';
import { Copy, Download, Save, Trash2 } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type { AIDraft, Opportunity, UserProfile } from '../types.ts';

interface AIAssistantViewProps {
  opportunities: Opportunity[];
  initialOpportunity?: Opportunity | null;
  profile: UserProfile | null;
  drafts: AIDraft[];
  isSignedIn: boolean;
  onSaveDraft: (draft: Omit<AIDraft, 'id' | 'userId'>) => Promise<void>;
  onDeleteDraft: (id: string) => Promise<void>;
  onRequireAuth: () => void;
}

const DRAFT_TYPES = [
  'Scholarship Motivation Letter',
  'Internship Cover Letter',
  'Personal Statement',
  'CV Improvement Review',
  'Research Proposal Outline',
  'Recommendation Letter Guidance',
  'Interview Preparation Guide',
] as const;

export function AIAssistantView({
  opportunities,
  initialOpportunity,
  profile,
  drafts,
  isSignedIn,
  onSaveDraft,
  onDeleteDraft,
  onRequireAuth,
}: AIAssistantViewProps) {
  const [selectedOppId, setSelectedOppId] = useState(initialOpportunity?.id || opportunities[0]?.id || '');
  const [draftType, setDraftType] = useState<string>(DRAFT_TYPES[0]);
  const [customInstructions, setCustomInstructions] = useState('');
  const [generating, setGenerating] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const selectedOpp = opportunities.find((o) => o.id === selectedOppId);

  const generateDraft = async () => {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    setGenerating(true);
    setError('');
    setSavedNotice(false);
    try {
      const res = await authFetch('/api/ai/draft-document', {
        method: 'POST',
        body: JSON.stringify({
          draftType,
          opportunity: selectedOpp || undefined,
          profile: profile || {},
          customInstructions: customInstructions.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate draft.');
      setOutput(data.content || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation error.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${draftType.toLowerCase().replace(/\s+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = async () => {
    if (!output) return;
    await onSaveDraft({
      opportunityId: selectedOpp?.id,
      opportunityTitle: selectedOpp?.title || 'General Application',
      draftType,
      content: output,
      createdAt: new Date().toISOString(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* Editorial Header with Generated Photography */}
      <div className="grid items-stretch overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-[#1E2D45] dark:bg-[#0F1A2C] lg:grid-cols-12">
        <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-8">
          <p className="text-xs font-medium text-[#96752B] dark:text-[#D4B05E]">Honest, Fact-Grounded Writing Studio</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#0B1F3A] dark:text-white">
            AI Application Assistant
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-400">
            Generate motivation letters, cover letters, research proposals, and interview prep strictly from your
            verified profile and selected official opportunity. Missing details appear as bracketed prompts rather
            than fabricated achievements.
          </p>
        </div>
        <div className="relative hidden min-h-[160px] lg:col-span-4 lg:block">
          <img
            src="/src/assets/images/legal_scholarship_desk_1798275707462.jpg"
            alt="Hardbound international law volumes and brass fountain pen"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 dark:border-[#1E2D45] dark:bg-[#0F1A2C] lg:col-span-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Document type
            </label>
            <select
              value={draftType}
              onChange={(e) => setDraftType(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#09111E] dark:text-white"
            >
              {DRAFT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Target opportunity
            </label>
            <select
              value={selectedOppId}
              onChange={(e) => setSelectedOppId(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#09111E] dark:text-white"
            >
              <option value="">General legal application (no specific listing)</option>
              {opportunities.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Specific guidance or word limit
            </label>
            <textarea
              rows={4}
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              placeholder="e.g., Target 500 words. Emphasize constitutional law clinic work and Pakistan climate litigation interest."
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#09111E] dark:text-white"
            />
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={generating}
            onClick={generateDraft}
            className="w-full rounded-md bg-[#0B1F3A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#132d52] disabled:opacity-60 dark:bg-[#B08D3B] dark:text-[#09111E] dark:hover:bg-[#D4B05E]"
          >
            {generating ? 'Drafting document...' : `Generate ${draftType}`}
          </button>
        </div>

        {/* Output */}
        <div className="flex flex-col rounded-lg border border-slate-200 bg-white p-6 dark:border-[#1E2D45] dark:bg-[#0F1A2C] lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-[#1E2D45]">
            <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">Generated Draft</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!output}
                onClick={handleCopy}
                className="flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                disabled={!output}
                onClick={handleDownload}
                className="flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Export
              </button>
              <button
                type="button"
                disabled={!output || !isSignedIn}
                onClick={handleSave}
                className="flex items-center gap-1 rounded-md bg-[#0B1F3A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#132d52] disabled:opacity-40 dark:bg-[#B08D3B] dark:text-[#09111E]"
              >
                <Save className="h-3.5 w-3.5" />
                {savedNotice ? 'Saved' : 'Save Draft'}
              </button>
            </div>
          </div>

          <textarea
            value={output}
            onChange={(e) => setOutput(e.target.value)}
            rows={16}
            placeholder="Your tailored document will appear here. Review every bracketed placeholder before submitting."
            className="mt-4 w-full flex-1 resize-none rounded-md border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 focus:border-[#0B1F3A] focus:outline-none dark:border-[#1E2D45] dark:bg-[#09111E] dark:text-slate-200"
          />
        </div>
      </div>

      {/* Saved Drafts */}
      {drafts.length > 0 && (
        <section className="space-y-3 border-t border-slate-200 pt-6 dark:border-[#1E2D45]">
          <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">Saved Drafts</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {drafts.map((d) => (
              <div
                key={d.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 dark:border-[#1E2D45] dark:bg-[#0F1A2C]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOutput(d.content);
                    setDraftType(d.draftType);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="text-xs font-medium text-[#96752B] dark:text-[#D4B05E]">{d.draftType}</p>
                  <p className="mt-1 truncate text-sm font-semibold text-[#0B1F3A] dark:text-white">
                    {d.opportunityTitle || 'General Application'}
                  </p>
                  <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-400">
                    {d.createdAt.slice(0, 10)}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteDraft(d.id)}
                  aria-label="Delete draft"
                  className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
