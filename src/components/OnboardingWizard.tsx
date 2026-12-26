import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { LEGAL_FIELDS, type UserProfile } from '../types.ts';

interface OnboardingWizardProps {
  profile: UserProfile;
  onComplete: (updated: UserProfile) => Promise<void>;
  onSkip?: () => void;
}

const SUGGESTED_COUNTRIES = [
  'Pakistan',
  'United Kingdom',
  'United States',
  'Netherlands',
  'Germany',
  'Switzerland',
  'European Union',
  'Canada',
  'Australia',
  'Italy',
  'France',
  'Singapore',
];

export function OnboardingWizard({ profile, onComplete, onSkip }: OnboardingWizardProps) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<UserProfile>({
    ...profile,
    fullName: profile.fullName || 'Majid Ali',
    citizenship: profile.citizenship || 'Pakistan',
    residence: profile.residence || 'Pakistan',
    educationLevel: profile.educationLevel || 'University Student',
    degreeProgram: profile.degreeProgram || 'Law Student (LLB)',
    university: profile.university || 'Shah Abdul Latif University, Khairpur',
    cgpa: profile.cgpa || '3.38',
    cgpaScale: profile.cgpaScale || '4.00',
    academicPerformance: profile.academicPerformance || 'Outstanding Academic Performance',
    fundingPreference: profile.fundingPreference || 'Fully Funded / Paid Preferred',
    internshipPreference: profile.internshipPreference || 'International & Pakistan',
    workArrangement: profile.workArrangement || 'Any',
    employmentType: profile.employmentType || 'Any',
    preferredDuration: profile.preferredDuration || '3–12 months',
    preferredCountries: profile.preferredCountries || ['United Kingdom', 'Netherlands', 'United States', 'Pakistan'],
    legalInterests: profile.legalInterests || ['International Law', 'Human Rights Law', 'Constitutional Law'],
  });

  const toggleItem = (key: 'preferredCountries' | 'legalInterests', value: string) => {
    const current = form[key] || [];
    const exists = current.includes(value);
    const next = exists ? current.filter((i) => i !== value) : [...current, value].slice(0, 15);
    setForm({ ...form, [key]: next });
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      await onComplete({ ...form, onboardingComplete: true });
    } finally {
      setSaving(false);
    }
  };

  const steps = ['Personal', 'Academic', 'Experience', 'Legal Focus & Preferences'];

  const inputCls =
    'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:outline-none dark:border-slate-700 dark:bg-[#09111E] dark:text-white dark:focus:border-[#D4B05E]';
  const labelCls = 'mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#09111E]/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#1E2D45] dark:bg-[#0F1A2C] sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5 dark:border-[#1E2D45]">
          <div>
            <p className="text-xs font-medium text-[#96752B] dark:text-[#D4B05E]">
              Profile Setup · Step {step + 1} of {steps.length}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#0B1F3A] dark:text-white">
              {steps[step]}
            </h2>
          </div>
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Finish later
            </button>
          )}
        </div>

        {/* Step progress line */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          {steps.map((label, idx) => (
            <div key={label} className="space-y-1.5">
              <div
                className={`h-1 rounded-full ${
                  idx <= step ? 'bg-[#0B1F3A] dark:bg-[#D4B05E]' : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
              <span className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">{label}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 max-h-[55vh] overflow-y-auto pr-1">
          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelCls}>Full name</label>
                <input
                  className={inputCls}
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Enter your full legal name"
                />
              </div>
              <div>
                <label className={labelCls}>Country of citizenship</label>
                <input
                  className={inputCls}
                  value={form.citizenship || ''}
                  onChange={(e) => setForm({ ...form, citizenship: e.target.value })}
                  placeholder="Pakistan"
                />
              </div>
              <div>
                <label className={labelCls}>Country of residence</label>
                <input
                  className={inputCls}
                  value={form.residence || ''}
                  onChange={(e) => setForm({ ...form, residence: e.target.value })}
                  placeholder="Pakistan"
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Language proficiency / test scores</label>
                <input
                  className={inputCls}
                  value={form.languageTests || ''}
                  onChange={(e) => setForm({ ...form, languageTests: e.target.value })}
                  placeholder="e.g., IELTS 7.5, TOEFL 102, English Medium Instruction"
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Current education level</label>
                <select
                  className={inputCls}
                  value={form.educationLevel || ''}
                  onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
                >
                  <option>Undergraduate</option>
                  <option>Recent Graduate</option>
                  <option>Master’s / LLM Student</option>
                  <option>Master’s / LLM Graduate</option>
                  <option>Doctoral / PhD Researcher</option>
                  <option>Practicing Lawyer</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Degree program</label>
                <input
                  className={inputCls}
                  value={form.degreeProgram || ''}
                  onChange={(e) => setForm({ ...form, degreeProgram: e.target.value })}
                  placeholder="LLB, BA-LLB, LLM, PhD"
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>University / Law School</label>
                <input
                  className={inputCls}
                  value={form.university || ''}
                  onChange={(e) => setForm({ ...form, university: e.target.value })}
                  placeholder="e.g., LUMS, Quaid-i-Azam University, Punjab University, University of London"
                />
              </div>
              <div>
                <label className={labelCls}>Current semester / year</label>
                <input
                  className={inputCls}
                  value={form.currentYear || ''}
                  onChange={(e) => setForm({ ...form, currentYear: e.target.value })}
                  placeholder="e.g., 7th Semester / Final Year / Graduated"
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
              <div>
                <label className={labelCls}>CGPA or GPA</label>
                <input
                  className={inputCls}
                  value={form.cgpa || ''}
                  onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                  placeholder="e.g., 3.65"
                />
              </div>
              <div>
                <label className={labelCls}>Scale</label>
                <select
                  className={inputCls}
                  value={form.cgpaScale || '4.0'}
                  onChange={(e) => setForm({ ...form, cgpaScale: e.target.value })}
                >
                  <option value="4.0">4.0 scale</option>
                  <option value="5.0">5.0 scale</option>
                  <option value="UK Class">UK Honours Class</option>
                  <option value="Percentage">Percentage (%)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Previous academic qualifications</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={form.previousQualifications || ''}
                  onChange={(e) => setForm({ ...form, previousQualifications: e.target.value })}
                  placeholder="A-Levels, FSc, prior degrees, academic honors..."
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Work experience</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={form.workExperience || ''}
                  onChange={(e) => setForm({ ...form, workExperience: e.target.value })}
                  placeholder="Law firm roles, judicial clerkships, compliance, teaching..."
                />
              </div>
              <div>
                <label className={labelCls}>Internship experience</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={form.internshipExperience || ''}
                  onChange={(e) => setForm({ ...form, internshipExperience: e.target.value })}
                  placeholder="NGOs, chambers, government legal departments, remote research..."
                />
              </div>
              <div>
                <label className={labelCls}>Research experience & publications</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={form.researchExperience || ''}
                  onChange={(e) => setForm({ ...form, researchExperience: e.target.value })}
                  placeholder="Law review editing, policy papers, thesis topic..."
                />
              </div>
              <div>
                <label className={labelCls}>Volunteer work & extracurriculars (moots, clinics)</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={form.volunteerExperience || ''}
                  onChange={(e) => setForm({ ...form, volunteerExperience: e.target.value })}
                  placeholder="Jessup Moot, legal aid clinics, pro bono advocacy..."
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <label className={labelCls}>Interested legal fields (select all relevant)</label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {LEGAL_FIELDS.map((field) => {
                    const active = (form.legalInterests || []).includes(field);
                    return (
                      <button
                        key={field}
                        type="button"
                        onClick={() => toggleItem('legalInterests', field)}
                        className={`rounded-md border px-2.5 py-2 text-left text-xs font-medium ${
                          active
                            ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white dark:border-[#D4B05E] dark:bg-[#D4B05E] dark:text-[#09111E]'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#09111E] dark:text-slate-300'
                        }`}
                      >
                        {field}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className={labelCls}>Preferred countries / regions</label>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_COUNTRIES.map((country) => {
                    const active = (form.preferredCountries || []).includes(country);
                    return (
                      <button
                        key={country}
                        type="button"
                        onClick={() => toggleItem('preferredCountries', country)}
                        className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                          active
                            ? 'border-[#96752B] bg-[#F6EED9] text-[#0B1F3A] dark:border-[#D4B05E] dark:bg-[#D4B05E]/20 dark:text-[#F6EED9]'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-[#09111E] dark:text-slate-300'
                        }`}
                      >
                        {country}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>Funding priority</label>
                  <select
                    className={inputCls}
                    value={form.fundingPreference || ''}
                    onChange={(e) => setForm({ ...form, fundingPreference: e.target.value })}
                  >
                    <option>Fully Funded / Paid Preferred</option>
                    <option>Fully Funded Only</option>
                    <option>Partially Funded Accepted</option>
                    <option>Any (incl. Unpaid Internships)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Work arrangement</label>
                  <select
                    className={inputCls}
                    value={form.workArrangement || 'Any'}
                    onChange={(e) =>
                      setForm({ ...form, workArrangement: e.target.value as UserProfile['workArrangement'] })
                    }
                  >
                    <option value="Any">Any</option>
                    <option value="Remote">Remote</option>
                    <option value="Onsite">Onsite</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Commitment</label>
                  <select
                    className={inputCls}
                    value={form.employmentType || 'Any'}
                    onChange={(e) =>
                      setForm({ ...form, employmentType: e.target.value as UserProfile['employmentType'] })
                    }
                  >
                    <option value="Any">Any</option>
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5 dark:border-[#1E2D45]">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          {step < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="flex items-center gap-1.5 rounded-md bg-[#0B1F3A] px-5 py-2 text-sm font-medium text-white hover:bg-[#132d52] dark:bg-[#B08D3B] dark:text-[#09111E] dark:hover:bg-[#D4B05E]"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="flex items-center gap-1.5 rounded-md bg-[#0B1F3A] px-5 py-2 text-sm font-medium text-white hover:bg-[#132d52] disabled:opacity-60 dark:bg-[#B08D3B] dark:text-[#09111E] dark:hover:bg-[#D4B05E]"
            >
              <Check className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save profile & continue'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
