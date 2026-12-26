import { useState } from 'react';
import { CheckCircle2, ExternalLink, Globe, Play, RefreshCw, ShieldAlert } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type { DiscoveryRun, DiscoverySource, Opportunity } from '../types.ts';

interface DiscoverViewProps {
  sources: DiscoverySource[];
  existingOpportunities: Opportunity[];
  isSignedIn: boolean;
  isAdmin: boolean;
  onDiscoveredItems: (items: Opportunity[], run: DiscoveryRun) => Promise<void>;
  onRequireAuth: () => void;
  onViewOpportunity: (opp: Opportunity) => void;
}

export function DiscoverView({
  sources,
  existingOpportunities,
  isSignedIn,
  isAdmin,
  onDiscoveredItems,
  onRequireAuth,
  onViewOpportunity,
}: DiscoverViewProps) {
  const [focusQuery, setFocusQuery] = useState('fully funded law scholarships and UN legal internships 2026 2027');
  const [prioritizePakistan, setPrioritizePakistan] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['Scholarship', 'Internship', 'Fellowship']);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [lastRun, setLastRun] = useState<DiscoveryRun | null>(null);
  const [foundItems, setFoundItems] = useState<Opportunity[]>([]);
  const [citations, setCitations] = useState<Array<{ url: string; title?: string }>>([]);

  const [checkingSourceId, setCheckingSourceId] = useState<string | null>(null);
  const [sourceChecks, setSourceChecks] = useState<
    Record<string, { reachable: boolean; statusCode: number | null; checkedAt: string; error?: string }>
  >({});

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? (prev.length > 1 ? prev.filter((c) => c !== cat) : prev) : [...prev, cat]
    );
  };

  const runDiscovery = async () => {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    setRunning(true);
    setError('');
    try {
      const existingDedupKeys = existingOpportunities
        .map((o) => o.dedupKey || `${o.officialSourceUrl}::${o.title}`)
        .filter(Boolean);

      const res = await authFetch('/api/discover/run', {
        method: 'POST',
        body: JSON.stringify({
          focusQuery: focusQuery.trim(),
          categories: selectedCategories,
          existingDedupKeys,
          prioritizePakistan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.run) setLastRun(data.run);
        throw new Error(data.error || 'Discovery pipeline failed.');
      }
      const discovered = (data.discovered || []) as Opportunity[];
      const run = data.run as DiscoveryRun;
      setFoundItems(discovered);
      setCitations(data.citations || []);
      setLastRun(run);
      await onDiscoveredItems(discovered, run);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run discovery pipeline.');
    } finally {
      setRunning(false);
    }
  };

  const verifySource = async (src: DiscoverySource) => {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    setCheckingSourceId(src.id);
    try {
      const res = await authFetch('/api/discover/verify-source', {
        method: 'POST',
        body: JSON.stringify({ url: src.url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Check failed');
      setSourceChecks((prev) => ({ ...prev, [src.id]: data }));
    } catch (err) {
      setSourceChecks((prev) => ({
        ...prev,
        [src.id]: {
          reachable: false,
          statusCode: null,
          checkedAt: new Date().toISOString(),
          error: err instanceof Error ? err.message : 'Failed to reach source',
        },
      }));
    } finally {
      setCheckingSourceId(null);
    }
  };

  const groupedSources = sources.reduce<Record<string, DiscoverySource[]>>((acc, src) => {
    acc[src.group] = acc[src.group] || [];
    acc[src.group].push(src);
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 dark:border-[#1E2D45] lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-medium text-[#96752B] dark:text-[#D4B05E]">Automated Official Source Discovery</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#0B1F3A] dark:text-white">
            Daily Opportunity Collector
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Searches official UN agencies, international courts, scholarship boards, and Pakistani legal institutes
            using live grounded search. Deduplicates records and clearly flags verification status.
          </p>
        </div>
      </div>

      {/* Run Discovery Controls */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Discovery search focus
            </label>
            <input
              value={focusQuery}
              onChange={(e) => setFocusQuery(e.target.value)}
              placeholder="e.g., International Humanitarian Law internships, LLM scholarships for Pakistan"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none dark:border-slate-700 dark:bg-[#09111E] dark:text-white dark:focus:border-[#D4B05E]"
            />
          </div>
          <div className="lg:col-span-5">
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Opportunity categories
            </label>
            <div className="flex flex-wrap gap-2">
              {['Scholarship', 'Internship', 'Fellowship', 'Program'].map((cat) => {
                const active = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`rounded-md border px-3 py-2 text-xs font-medium ${
                      active
                        ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white dark:border-[#D4B05E] dark:bg-[#D4B05E] dark:text-[#09111E]'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-[#09111E] dark:text-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-[#1E2D45]">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={prioritizePakistan}
              onChange={(e) => setPrioritizePakistan(e.target.checked)}
              className="h-4 w-4 accent-[#0B1F3A] dark:accent-[#D4B05E]"
            />
            <span>Prioritize opportunities open to Pakistani students & graduates</span>
          </label>

          <button
            type="button"
            disabled={running}
            onClick={runDiscovery}
            className="flex items-center gap-2 rounded-md bg-[#0B1F3A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#132d52] disabled:opacity-60 dark:bg-[#B08D3B] dark:text-[#09111E] dark:hover:bg-[#D4B05E]"
          >
            {running ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            <span>{running ? 'Collecting official listings...' : 'Run Discovery Now'}</span>
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {lastRun && (
          <div className="mt-5 border-t border-slate-100 pt-4 text-xs dark:border-[#1E2D45]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-[#0B1F3A] dark:text-white">
                Run status: {lastRun.status === 'completed' ? 'Completed' : lastRun.status === 'partial' ? 'Partial' : 'Failed'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{lastRun.sourcesChecked} sources queried</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{lastRun.newFound} new found</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{lastRun.duplicatesSkipped} duplicates skipped</span>
              {lastRun.sourcesFailed > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-red-600 dark:text-red-400">
                    {lastRun.sourcesFailed} failed
                  </span>
                </>
              )}
            </div>
            {lastRun.summary && <p className="mt-2 text-slate-500 dark:text-slate-400">{lastRun.summary}</p>}
            {!isAdmin && lastRun.newFound > 0 && (
              <p className="mt-2 text-[#96752B] dark:text-[#D4B05E]">
                Newly discovered listings have been submitted as Pending Review so an admin can verify them before
                public listing.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Discovered Opportunities Result */}
      {foundItems.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
            Newly Discovered Opportunities ({foundItems.length})
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {foundItems.map((opp) => (
              <div
                key={opp.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 dark:border-[#1E2D45] dark:bg-[#0F1A2C]"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-[#96752B] dark:text-[#D4B05E]">{opp.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{opp.country}</span>
                    <span aria-hidden="true">·</span>
                    <span>{opp.fundingType}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-[#0B1F3A] dark:text-white">{opp.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{opp.organization}</p>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{opp.description}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-[#1E2D45]">
                  <a
                    href={opp.officialSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 font-medium text-[#96752B] hover:underline dark:text-[#D4B05E]"
                  >
                    <span>Official source</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onViewOpportunity(opp)}
                    className="font-medium text-[#0B1F3A] hover:underline dark:text-slate-200"
                  >
                    Inspect details
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Grounded Citations */}
      {citations.length > 0 && (
        <section className="space-y-3 border-t border-slate-200 pt-6 dark:border-[#1E2D45]">
          <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">Verified Web Citations Returned</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {citations.slice(0, 12).map((c) => (
              <a
                key={c.url}
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 hover:border-[#0B1F3A] dark:border-[#1E2D45] dark:bg-[#0F1A2C] dark:text-slate-300"
              >
                <span className="truncate">{c.title || c.url}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Monitored Authoritative Source Registry */}
      <section className="space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
            Monitored Official Sources ({sources.length})
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click Verify to test live HTTP reachability respecting robots.txt and rate limits.
          </p>
        </div>

        <div className="space-y-6">
          {Object.entries(groupedSources).map(([group, groupItems]) => (
            <div key={group}>
              <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {group}
              </h3>
              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-500 dark:border-[#1E2D45] dark:bg-[#0B1525] dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">Organization</th>
                      <th className="px-4 py-2.5">Collection Method</th>
                      <th className="px-4 py-2.5">Live Check Status</th>
                      <th className="px-4 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1E2D45]">
                    {groupItems.map((src) => {
                      const check = sourceChecks[src.id];
                      return (
                        <tr key={src.id} className="hover:bg-slate-50/70 dark:hover:bg-[#132238]/60">
                          <td className="px-4 py-3">
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 font-medium text-[#0B1F3A] hover:underline dark:text-slate-100"
                            >
                              <Globe className="h-3.5 w-3.5 text-slate-400" />
                              <span>{src.name}</span>
                            </a>
                          </td>
                          <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                            {src.method === 'search_grounding' ? 'Search Grounding' : src.method.toUpperCase()}
                          </td>
                          <td className="px-4 py-3">
                            {check ? (
                              <span
                                className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                                  check.reachable
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {check.reachable ? (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    HTTP {check.statusCode} reachable
                                  </>
                                ) : (
                                  check.error || 'Unreachable / restricted'
                                )}
                              </span>
                            ) : (
                              <span className="text-slate-400 dark:text-slate-500">Not checked this session</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              disabled={checkingSourceId === src.id}
                              onClick={() => verifySource(src)}
                              className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#0B1F3A] disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:border-[#D4B05E]"
                            >
                              {checkingSourceId === src.id ? 'Checking...' : 'Verify URL'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
