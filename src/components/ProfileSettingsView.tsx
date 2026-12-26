import { useEffect, useState } from 'react';
import { Award, Check, GraduationCap, Moon, Sun } from 'lucide-react';
import { resetPassword } from '../lib/firebase.ts';
import { LEGAL_FIELDS, type UserProfile } from '../types.ts';

interface ProfileSettingsViewProps {
  mode: 'profile' | 'settings';
  profile: UserProfile;
  darkMode: boolean;
  isSignedIn: boolean;
  onToggleDarkMode: () => void;
  onSaveProfile: (updated: UserProfile) => Promise<void>;
  onRequireAuth?: () => void;
}

export function ProfileSettingsView({
  mode,
  profile,
  darkMode,
  isSignedIn,
  onToggleDarkMode,
  onSaveProfile,
  onRequireAuth,
}: ProfileSettingsViewProps) {
  const [form, setForm] = useState<UserProfile>({ ...profile });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [resetMsg, setResetMsg] = useState('');

  useEffect(() => {
    setForm({ ...profile });
  }, [profile]);

  const inputCls =
    'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:outline-none dark:border-slate-700 dark:bg-[#09111E] dark:text-white dark:focus:border-[#D4B05E]';
  const labelCls = 'mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await onSaveProfile({ ...form, onboardingComplete: true });
      setSavedMsg(isSignedIn ? 'Profile saved to your account.' : 'Profile updated locally for this session.');
      setTimeout(() => setSavedMsg(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const toggleField = (field: string) => {
    const list = form.legalInterests || [];
    const next = list.includes(field) ? list.filter((i) => i !== field) : [...list, field].slice(0, 15);
    setForm({ ...form, legalInterests: next });
  };

  const triggerPasswordReset = async () => {
    if (!profile.email) {
      setResetMsg('Sign in with your email account to send a password recovery link.');
      return;
    }
    try {
      await resetPassword(profile.email);
      setResetMsg(`Password recovery email sent to ${profile.email}.`);
    } catch (err) {
      setResetMsg(err instanceof Error ? err.message : 'Unable to send reset email.');
    }
  };

  if (mode === 'settings') {
    return (
      <form onSubmit={handleSave} className="max-w-3xl space-y-8">
        <div className="border-b border-slate-200 pb-5 dark:border-[#1E2D45]">
          <p className="text-xs font-medium text-[#96752B] dark:text-[#D4B05E]">Account & Alerts</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#0B1F3A] dark:text-white">Settings</h1>
        </div>

        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
          <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">Appearance</h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Interface theme</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between executive light canvas and obsidian navy dark mode.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="flex items-center gap-2 rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4 text-[#D4B05E]" /> : <Moon className="h-4 w-4" />}
              <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
            </button>
          </div>
        </section>

        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
          <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">Notification Preferences</h2>
          <div>
            <label className={labelCls}>Digest frequency</label>
            <select
              className={inputCls}
              value={form.notificationFrequency || 'daily'}
              onChange={(e) =>
                setForm({
                  ...form,
                  notificationFrequency: e.target.value as UserProfile['notificationFrequency'],
                })
              }
            >
              <option value="daily">Daily new-opportunity digest</option>
              <option value="weekly">Weekly curated briefing</option>
              <option value="instant">Instant matching alerts</option>
              <option value="off">Paused</option>
            </select>
          </div>

          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            {[
              { key: 'emailAlerts', label: 'Email notification alerts' },
              { key: 'deadlineAlerts', label: 'Deadline closing-soon reminders' },
              { key: 'scholarshipAlerts', label: 'New scholarship alerts' },
              { key: 'internshipAlerts', label: 'New internship alerts' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                <input
                  type="checkbox"
                  checked={Boolean(form[item.key as keyof UserProfile] ?? true)}
                  onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                  className="h-4 w-4 accent-[#0B1F3A] dark:accent-[#D4B05E]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-lg border border-slate-200 bg-white p-6 dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
          <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">Security & Password Recovery</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {profile.email ? `Signed in as ${profile.email}` : 'Sign in to sync settings across devices.'}
          </p>
          <button
            type="button"
            onClick={triggerPasswordReset}
            className="rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Send password reset email
          </button>
          {resetMsg && <p className="text-xs text-emerald-700 dark:text-emerald-400">{resetMsg}</p>}
        </section>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-[#0B1F3A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#132d52] disabled:opacity-60 dark:bg-[#B08D3B] dark:text-[#09111E]"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
          {savedMsg && (
            <span className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="h-4 w-4" />
              {savedMsg}
            </span>
          )}
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-8">
      {/* Executive Academic Profile Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] font-display text-xl font-semibold text-[#D4B05E]">
              {(form.fullName || 'M')
                .split(' ')
                .slice(0, 2)
                .map((n) => n[0])
                .join('')}
            </div>
            <div>
              <p className="text-xs font-medium text-[#96752B] dark:text-[#D4B05E]">
                {form.educationLevel || 'University Student'} · Law Student
              </p>
              <h1 className="mt-0.5 font-display text-3xl font-semibold text-[#0B1F3A] dark:text-white">
                {form.fullName || 'Majid Ali'}
              </h1>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                <GraduationCap className="h-4 w-4 text-[#96752B] dark:text-[#D4B05E]" />
                <span>{form.university || 'Shah Abdul Latif University, Khairpur'}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-left sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0 dark:border-[#1E2D45]">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">CGPA</p>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#0B1F3A] dark:text-white">
                {form.cgpa || '3.38'} <span className="text-xs font-normal text-slate-400">/ {form.cgpaScale || '4.00'}</span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Academic Standing</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <Award className="h-3.5 w-3.5 shrink-0" />
                <span>{form.academicPerformance || 'Outstanding Academic Performance'}</span>
              </p>
            </div>
          </div>
        </div>

        {!isSignedIn && onRequireAuth && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-[#1E2D45] dark:text-slate-400">
            <span>You can edit this profile anytime. Sign in with Google to permanently sync updates across devices.</span>
            <button
              type="button"
              onClick={onRequireAuth}
              className="font-semibold text-[#96752B] hover:underline dark:text-[#D4B05E]"
            >
              Sign in to sync
            </button>
          </div>
        )}
      </section>

      {/* Personal & Academic Affiliation */}
      <section className="grid gap-4 rounded-lg border border-slate-200 bg-white p-6 dark:border-[#1E2D45] dark:bg-[#0F1A2C] sm:grid-cols-2">
        <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white sm:col-span-2">
          Identity & University Affiliation
        </h2>
        <div>
          <label className={labelCls}>Full name</label>
          <input
            className={inputCls}
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>University affiliation</label>
          <input
            className={inputCls}
            value={form.university || ''}
            onChange={(e) => setForm({ ...form, university: e.target.value })}
            placeholder="Shah Abdul Latif University, Khairpur"
          />
        </div>
        <div>
          <label className={labelCls}>Academic status</label>
          <input
            className={inputCls}
            value={form.educationLevel || ''}
            onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
            placeholder="University Student"
          />
        </div>
        <div>
          <label className={labelCls}>Degree program</label>
          <input
            className={inputCls}
            value={form.degreeProgram || ''}
            onChange={(e) => setForm({ ...form, degreeProgram: e.target.value })}
            placeholder="Law Student (LLB)"
          />
        </div>
        <div>
          <label className={labelCls}>CGPA (manual edit only — never auto-changed)</label>
          <input
            className={`${inputCls} font-mono tabular-nums`}
            value={form.cgpa || ''}
            onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>CGPA scale</label>
          <input
            className={`${inputCls} font-mono tabular-nums`}
            value={form.cgpaScale || '4.00'}
            onChange={(e) => setForm({ ...form, cgpaScale: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Academic performance designation</label>
          <input
            className={inputCls}
            value={form.academicPerformance || ''}
            onChange={(e) => setForm({ ...form, academicPerformance: e.target.value })}
            placeholder="Outstanding Academic Performance"
          />
        </div>
        <div>
          <label className={labelCls}>Language proficiency / tests</label>
          <input
            className={inputCls}
            value={form.languageTests || ''}
            onChange={(e) => setForm({ ...form, languageTests: e.target.value })}
            placeholder="Add IELTS / TOEFL / English proficiency details when available"
          />
        </div>
        <div>
          <label className={labelCls}>Country of citizenship</label>
          <input
            className={inputCls}
            value={form.citizenship || ''}
            onChange={(e) => setForm({ ...form, citizenship: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Expected graduation date</label>
          <input
            className={inputCls}
            value={form.graduationDate || ''}
            onChange={(e) => setForm({ ...form, graduationDate: e.target.value })}
            placeholder="e.g., June 2027"
          />
        </div>
      </section>

      {/* Achievements, Internships, Research & Career Goals (never fabricated) */}
      <section className="grid gap-4 rounded-lg border border-slate-200 bg-white p-6 dark:border-[#1E2D45] dark:bg-[#0F1A2C] sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
            Achievements, Experience & Career Goals
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Enter only your verified achievements, internships, research interests, and goals. LawPath AI will never
            invent credentials.
          </p>
        </div>
        <div>
          <label className={labelCls}>Academic achievements</label>
          <textarea
            rows={3}
            className={inputCls}
            value={form.academicAchievements || ''}
            onChange={(e) => setForm({ ...form, academicAchievements: e.target.value })}
            placeholder="Add verified honors, dean’s list mentions, moot court awards, or scholarships..."
          />
        </div>
        <div>
          <label className={labelCls}>Internship experience</label>
          <textarea
            rows={3}
            className={inputCls}
            value={form.internshipExperience || ''}
            onChange={(e) => setForm({ ...form, internshipExperience: e.target.value })}
            placeholder="Add chambers, legal aid clinics, NGOs, or research internships..."
          />
        </div>
        <div>
          <label className={labelCls}>Research interests</label>
          <textarea
            rows={3}
            className={inputCls}
            value={form.researchInterests || ''}
            onChange={(e) => setForm({ ...form, researchInterests: e.target.value })}
            placeholder="e.g., Constitutional reforms in Pakistan, international humanitarian law, climate justice..."
          />
        </div>
        <div>
          <label className={labelCls}>Career goals</label>
          <textarea
            rows={3}
            className={inputCls}
            value={form.careerGoals || ''}
            onChange={(e) => setForm({ ...form, careerGoals: e.target.value })}
            placeholder="Describe your target LLM specialization, international career path, or public service goals..."
          />
        </div>
        <div>
          <label className={labelCls}>Work & volunteer experience</label>
          <textarea
            rows={3}
            className={inputCls}
            value={form.workExperience || ''}
            onChange={(e) => setForm({ ...form, workExperience: e.target.value })}
            placeholder="Optional legal work, community service, or pro bono roles..."
          />
        </div>
        <div>
          <label className={labelCls}>Publications & writing</label>
          <textarea
            rows={3}
            className={inputCls}
            value={form.publications || ''}
            onChange={(e) => setForm({ ...form, publications: e.target.value })}
            placeholder="Optional articles, essays, blogs, or academic papers..."
          />
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
        <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">Legal Interests</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {LEGAL_FIELDS.map((field) => {
            const active = (form.legalInterests || []).includes(field);
            return (
              <button
                key={field}
                type="button"
                onClick={() => toggleField(field)}
                className={`rounded-md border px-2.5 py-2 text-left text-xs font-medium ${
                  active
                    ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white dark:border-[#D4B05E] dark:bg-[#D4B05E] dark:text-[#09111E]'
                    : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-[#09111E] dark:text-slate-300'
                }`}
              >
                {field}
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-[#0B1F3A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#132d52] disabled:opacity-60 dark:bg-[#B08D3B] dark:text-[#09111E]"
        >
          {saving ? 'Saving profile...' : 'Save Profile Changes'}
        </button>
        {savedMsg && (
          <span className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <Check className="h-4 w-4" />
            {savedMsg}
          </span>
        )}
      </div>
    </form>
  );
}
