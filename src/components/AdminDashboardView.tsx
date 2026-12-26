import { useState } from 'react';
import { CheckCircle2, Database, Plus, Trash2 } from 'lucide-react';
import type {
  DiscoveryRun,
  DiscoverySource,
  FundingType,
  Opportunity,
  OpportunityCategory,
  OpportunityRegion,
} from '../types.ts';

interface AdminDashboardViewProps {
  opportunities: Opportunity[];
  sources: DiscoverySource[];
  runs: DiscoveryRun[];
  onSeedCatalog: () => Promise<number>;
  onUpsertOpportunity: (opp: Opportunity) => Promise<void>;
  onDeleteOpportunity: (id: string) => Promise<void>;
  onToggleSource: (source: DiscoverySource) => Promise<void>;
}

export function AdminDashboardView({
  opportunities,
  sources,
  runs,
  onSeedCatalog,
  onUpsertOpportunity,
  onDeleteOpportunity,
  onToggleSource,
}: AdminDashboardViewProps) {
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newOpp, setNewOpp] = useState({
    title: '',
    organization: '',
    description: '',
    category: 'Scholarship' as OpportunityCategory,
    country: 'United Kingdom',
    region: 'International' as OpportunityRegion,
    fundingType: 'Fully Funded' as FundingType,
    deadline: '',
    officialSourceUrl: '',
    pakistanEligible: true,
  });

  const handleSeed = async () => {
    setSeeding(true);
    setSeedMessage('');
    try {
      const count = await onSeedCatalog();
      setSeedMessage(`Synced ${count} verified institutional programs and source definitions into Firestore.`);
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'Seed failed.');
    } finally {
      setSeeding(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().slice(0, 10);
    const id = `manual-${newOpp.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}-${Date.now().toString(36)}`;
    await onUpsertOpportunity({
      ...newOpp,
      id,
      legalFields: ['International Law'],
      officialApplyUrl: newOpp.officialSourceUrl,
      dateDiscovered: today,
      lastVerifiedDate: today,
      publishedDate: today,
      status: 'active',
      verificationStatus: 'verified',
      sourceId: 'manual-admin',
      workArrangement: 'Onsite',
      employmentType: newOpp.category === 'Internship' ? 'Full-time' : 'Academic',
    });
    setShowAddForm(false);
    setNewOpp({
      title: '',
      organization: '',
      description: '',
      category: 'Scholarship',
      country: 'United Kingdom',
      region: 'International',
      fundingType: 'Fully Funded',
      deadline: '',
      officialSourceUrl: '',
      pakistanEligible: true,
    });
  };

  const pendingCount = opportunities.filter((o) => o.verificationStatus !== 'verified').length;
  const expiredCount = opportunities.filter((o) => o.status === 'expired' || o.status === 'closed').length;
  const failedRuns = runs.filter((r) => r.status === 'failed').length;

  const inputCls =
    'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#09111E] dark:text-white';

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-[#1E2D45]">
        <div>
          <p className="text-xs font-medium text-[#96752B] dark:text-[#D4B05E]">Administration & Governance</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#0B1F3A] dark:text-white">
            Admin Console
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-[#0F1A2C] dark:text-slate-100"
          >
            <Database className="h-3.5 w-3.5" />
            <span>{seeding ? 'Syncing...' : 'Sync Verified Reference Catalog'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="flex items-center gap-1.5 rounded-md bg-[#0B1F3A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#132d52] dark:bg-[#B08D3B] dark:text-[#09111E]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Opportunity</span>
          </button>
        </div>
      </div>

      {seedMessage && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          {seedMessage}
        </div>
      )}

      {/* Platform Metrics */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: 'Total listings', value: opportunities.length },
          { label: 'Pending verification', value: pendingCount },
          { label: 'Expired / closed', value: expiredCount },
          { label: 'Failed discovery runs', value: failedRuns },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-lg border border-slate-200 bg-white p-5 dark:border-[#1E2D45] dark:bg-[#0F1A2C]"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{metric.label}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0B1F3A] dark:text-white">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="grid gap-4 rounded-lg border border-slate-200 bg-white p-6 dark:border-[#1E2D45] dark:bg-[#0F1A2C] sm:grid-cols-2"
        >
          <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white sm:col-span-2">
            Add Verified Opportunity Manually
          </h2>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Title</label>
            <input
              required
              className={inputCls}
              value={newOpp.title}
              onChange={(e) => setNewOpp({ ...newOpp, title: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Organization</label>
            <input
              required
              className={inputCls}
              value={newOpp.organization}
              onChange={(e) => setNewOpp({ ...newOpp, organization: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-slate-500">Official Source URL (HTTPS required)</label>
            <input
              required
              type="url"
              className={inputCls}
              value={newOpp.officialSourceUrl}
              onChange={(e) => setNewOpp({ ...newOpp, officialSourceUrl: e.target.value })}
              placeholder="https://..."
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Category</label>
            <select
              className={inputCls}
              value={newOpp.category}
              onChange={(e) => setNewOpp({ ...newOpp, category: e.target.value as OpportunityCategory })}
            >
              <option>Scholarship</option>
              <option>Internship</option>
              <option>Fellowship</option>
              <option>Program</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Funding Type</label>
            <select
              className={inputCls}
              value={newOpp.fundingType}
              onChange={(e) => setNewOpp({ ...newOpp, fundingType: e.target.value as FundingType })}
            >
              <option>Fully Funded</option>
              <option>Partially Funded</option>
              <option>Paid</option>
              <option>Unpaid</option>
              <option>Stipend Only</option>
              <option>Tuition Only</option>
              <option>Unknown</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Country</label>
            <input
              className={inputCls}
              value={newOpp.country}
              onChange={(e) => setNewOpp({ ...newOpp, country: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Deadline</label>
            <input
              className={inputCls}
              value={newOpp.deadline}
              onChange={(e) => setNewOpp({ ...newOpp, deadline: e.target.value })}
              placeholder="YYYY-MM-DD or Check official portal"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-slate-500">Description</label>
            <textarea
              required
              rows={3}
              className={inputCls}
              value={newOpp.description}
              onChange={(e) => setNewOpp({ ...newOpp, description: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-between sm:col-span-2">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={newOpp.pakistanEligible}
                onChange={(e) => setNewOpp({ ...newOpp, pakistanEligible: e.target.checked })}
              />
              Open to Pakistani applicants
            </label>
            <button
              type="submit"
              className="rounded-md bg-[#0B1F3A] px-4 py-2 text-xs font-medium text-white dark:bg-[#B08D3B] dark:text-[#09111E]"
            >
              Publish Verified Listing
            </button>
          </div>
        </form>
      )}

      {/* Opportunity Moderation Table */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
          Opportunity Moderation Queue
        </h2>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-500 dark:border-[#1E2D45] dark:bg-[#0B1525] dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Title</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Verification</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E2D45]">
              {opportunities.map((opp) => (
                <tr key={opp.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#0B1F3A] dark:text-white">{opp.title}</p>
                    <p className="text-[11px] text-slate-500">{opp.organization}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{opp.category}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        opp.verificationStatus === 'verified'
                          ? 'font-medium text-emerald-700 dark:text-emerald-400'
                          : 'font-medium text-amber-700 dark:text-amber-400'
                      }
                    >
                      {opp.verificationStatus === 'verified' ? 'Verified' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{opp.status}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {opp.verificationStatus !== 'verified' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpsertOpportunity({
                              ...opp,
                              verificationStatus: 'verified',
                              status: 'active',
                              lastVerifiedDate: new Date().toISOString().slice(0, 10),
                            })
                          }
                          className="flex items-center gap-1 rounded-md border border-emerald-200 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Approve
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onUpsertOpportunity({
                            ...opp,
                            status: opp.status === 'expired' ? 'active' : 'expired',
                          })
                        }
                        className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                      >
                        {opp.status === 'expired' ? 'Reopen' : 'Mark Expired'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteOpportunity(opp.id)}
                        aria-label="Remove listing"
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Discovery Runs Audit Log */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
          Discovery Collection History
        </h2>
        {runs.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">No discovery runs recorded yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-500 dark:border-[#1E2D45] dark:bg-[#0B1525] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Started</th>
                  <th className="px-4 py-2.5">Trigger</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Checked</th>
                  <th className="px-4 py-2.5 text-right">New Found</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E2D45]">
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {r.startedAt.slice(0, 16).replace('T', ' ')}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{r.trigger}</td>
                    <td className="px-4 py-2.5">{r.status}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{r.sourcesChecked}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{r.newFound}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Source toggles */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">Source Controls</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sources.map((src) => (
            <label
              key={src.id}
              className="flex cursor-pointer items-center justify-between rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs dark:border-[#1E2D45] dark:bg-[#0F1A2C]"
            >
              <span className="truncate pr-2 font-medium text-slate-800 dark:text-slate-200">{src.name}</span>
              <input
                type="checkbox"
                checked={src.enabled}
                onChange={() => onToggleSource({ ...src, enabled: !src.enabled })}
                className="h-4 w-4 accent-[#0B1F3A] dark:accent-[#D4B05E]"
              />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}
