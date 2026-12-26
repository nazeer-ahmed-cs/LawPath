import { useState } from 'react';
import { Calendar, CheckSquare, Plus, Square, Trash2 } from 'lucide-react';
import {
  APPLICATION_STATUSES,
  type ApplicationDocItem,
  type ApplicationRecord,
  type ApplicationStatus,
} from '../types.ts';

interface ApplicationsViewProps {
  applications: ApplicationRecord[];
  onUpdateApplication: (record: ApplicationRecord) => Promise<void>;
  onDeleteApplication: (id: string) => Promise<void>;
  onOpenDiscover: () => void;
}

export function ApplicationsView({
  applications,
  onUpdateApplication,
  onDeleteApplication,
  onOpenDiscover,
}: ApplicationsViewProps) {
  const [filterStatus, setFilterStatus] = useState<'All' | ApplicationStatus>('All');
  const [selectedId, setSelectedId] = useState<string | null>(applications[0]?.id || null);
  const [newDocName, setNewDocName] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered =
    filterStatus === 'All' ? applications : applications.filter((a) => a.status === filterStatus);
  const selected = applications.find((a) => a.id === selectedId) || filtered[0] || null;

  const updateField = async (app: ApplicationRecord, patch: Partial<ApplicationRecord>, historyNote?: string) => {
    setSaving(true);
    try {
      const nextHistory = historyNote
        ? [
            ...(app.history || []),
            {
              date: new Date().toISOString().slice(0, 10),
              status: patch.status || app.status,
              note: historyNote,
            },
          ].slice(-30)
        : app.history || [];

      await onUpdateApplication({
        ...app,
        ...patch,
        history: nextHistory,
      });
    } finally {
      setSaving(false);
    }
  };

  const addDocument = async (app: ApplicationRecord) => {
    if (!newDocName.trim()) return;
    const docs: ApplicationDocItem[] = [
      ...(app.documents || []),
      { name: newDocName.trim(), status: 'pending' },
    ];
    setNewDocName('');
    await updateField(app, { documents: docs }, `Added document checklist item: ${newDocName.trim()}`);
  };

  const toggleDocStatus = async (app: ApplicationRecord, idx: number) => {
    const docs = [...(app.documents || [])];
    const current = docs[idx];
    const nextStatus = current.status === 'pending' ? 'ready' : current.status === 'ready' ? 'submitted' : 'pending';
    docs[idx] = { ...current, status: nextStatus };
    await updateField(app, { documents: docs });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-[#1E2D45]">
        <div>
          <p className="text-xs font-medium text-[#96752B] dark:text-[#D4B05E]">Pipeline Management</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#0B1F3A] dark:text-white">
            My Applications
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['All', ...APPLICATION_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${
                filterStatus === status
                  ? 'bg-[#0B1F3A] text-white dark:bg-[#D4B05E] dark:text-[#09111E]'
                  : 'text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {applications.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#0F1A2C]">
          <h3 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
            No applications tracked yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Open any scholarship, internship, or fellowship and click Track Application to manage deadlines, document
            checklists, notes, and status history here.
          </p>
          <button
            type="button"
            onClick={onOpenDiscover}
            className="mt-5 rounded-md bg-[#0B1F3A] px-5 py-2 text-xs font-medium text-white hover:bg-[#132d52] dark:bg-[#B08D3B] dark:text-[#09111E]"
          >
            Browse Opportunities
          </button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* List */}
          <div className="space-y-2.5 lg:col-span-5">
            {filtered.map((app) => {
              const active = selected?.id === app.id;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => setSelectedId(app.id)}
                  className={`w-full rounded-lg border p-4 text-left ${
                    active
                      ? 'border-[#0B1F3A] bg-white dark:border-[#D4B05E] dark:bg-[#0F1A2C]'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-[#1E2D45] dark:bg-[#0F1A2C]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#96752B] dark:text-[#D4B05E]">{app.status}</span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {app.deadline || 'No deadline set'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#0B1F3A] dark:text-white">
                    {app.opportunityTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {app.organization || app.category || 'Legal Opportunity'}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Detail Editor */}
          {selected && (
            <div className="rounded-lg border border-slate-200 bg-white p-6 dark:border-[#1E2D45] dark:bg-[#0F1A2C] lg:col-span-7">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-[#1E2D45]">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
                    {selected.opportunityTitle}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{selected.organization}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteApplication(selected.id)}
                  aria-label="Delete application"
                  className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Status</label>
                  <select
                    value={selected.status}
                    disabled={saving}
                    onChange={(e) =>
                      updateField(
                        selected,
                        { status: e.target.value as ApplicationStatus },
                        `Status updated to ${e.target.value}`
                      )
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#09111E] dark:text-white"
                  >
                    {APPLICATION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Submission date
                  </label>
                  <input
                    type="date"
                    value={selected.submissionDate || ''}
                    onChange={(e) => updateField(selected, { submissionDate: e.target.value })}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900 dark:border-slate-700 dark:bg-[#09111E] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Reminder date
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={selected.reminderDate || ''}
                      onChange={(e) => updateField(selected, { reminderDate: e.target.value })}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900 dark:border-slate-700 dark:bg-[#09111E] dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Application notes
                </label>
                <textarea
                  rows={4}
                  value={selected.notes || ''}
                  onChange={(e) => updateField(selected, { notes: e.target.value })}
                  placeholder="Key essay themes, referee contacts, scholarship interview reminders..."
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none dark:border-slate-700 dark:bg-[#09111E] dark:text-white dark:focus:border-[#D4B05E]"
                />
              </div>

              {/* Document Checklist */}
              <div className="mt-6 border-t border-slate-100 pt-5 dark:border-[#1E2D45]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Document Checklist
                </h3>
                <div className="mt-3 space-y-2">
                  {(selected.documents || []).map((docItem, idx) => (
                    <button
                      key={`${docItem.name}-${idx}`}
                      type="button"
                      onClick={() => toggleDocStatus(selected, idx)}
                      className="flex w-full items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50 dark:border-[#1E2D45] dark:hover:bg-[#132238]"
                    >
                      <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
                        {docItem.status === 'pending' ? (
                          <Square className="h-3.5 w-3.5 text-slate-400" />
                        ) : (
                          <CheckSquare className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {docItem.name}
                      </span>
                      <span className="capitalize text-slate-500 dark:text-slate-400">{docItem.status}</span>
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addDocument(selected);
                  }}
                  className="mt-3 flex gap-2"
                >
                  <input
                    value={newDocName}
                    onChange={(e) => setNewDocName(e.target.value)}
                    placeholder="Add document (e.g., Official LLB Transcript, Reference Letter #1)"
                    className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#09111E] dark:text-white"
                  />
                  <button
                    type="submit"
                    className="flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </form>
              </div>

              {/* Application History */}
              {selected.history && selected.history.length > 0 && (
                <div className="mt-6 border-t border-slate-100 pt-5 dark:border-[#1E2D45]">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Application History
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs">
                    {[...selected.history].reverse().map((h, i) => (
                      <li key={i} className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="font-mono tabular-nums text-slate-500">{h.date}</span>
                        <span aria-hidden="true">·</span>
                        <span>{h.note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
