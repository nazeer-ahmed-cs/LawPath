export type OpportunityCategory = 'Scholarship' | 'Internship' | 'Fellowship' | 'Program';
export type FundingType =
  | 'Fully Funded'
  | 'Partially Funded'
  | 'Paid'
  | 'Unpaid'
  | 'Stipend Only'
  | 'Tuition Only'
  | 'Unknown';
export type WorkArrangement = 'Onsite' | 'Remote' | 'Hybrid';
export type EmploymentType = 'Full-time' | 'Part-time' | 'Academic';
export type OpportunityRegion = 'Pakistan' | 'International' | 'Global';
export type OpportunityStatus =
  | 'active'
  | 'closing_soon'
  | 'expired'
  | 'closed'
  | 'pending_review'
  | 'rejected';
export type VerificationStatus = 'verified' | 'pending_review' | 'unverified';

export type ApplicationStatus =
  | 'Interested'
  | 'Saved'
  | 'Preparing'
  | 'Applied'
  | 'Interview'
  | 'Accepted'
  | 'Rejected';

export type NotificationType =
  | 'new_opportunity'
  | 'deadline'
  | 'scholarship'
  | 'internship'
  | 'update'
  | 'application';

export type DiscoveryMethod = 'api' | 'rss' | 'search_grounding' | 'structured_feed';

export const LEGAL_FIELDS = [
  'International Law',
  'Human Rights Law',
  'Constitutional Law',
  'Criminal Law',
  'Corporate Law',
  'Environmental Law',
  'Humanitarian Law',
  'International Trade Law',
  'Arbitration',
  'Intellectual Property Law',
  'Public Policy',
  'Refugee and Migration Law',
] as const;

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Interested',
  'Saved',
  'Preparing',
  'Applied',
  'Interview',
  'Accepted',
  'Rejected',
];

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  photoUrl?: string;
  role: 'user' | 'admin';
  citizenship?: string;
  residence?: string;
  educationLevel?: string;
  degreeProgram?: string;
  university?: string;
  currentYear?: string;
  cgpa?: string;
  cgpaScale?: string;
  graduationDate?: string;
  previousQualifications?: string;
  workExperience?: string;
  internshipExperience?: string;
  researchExperience?: string;
  publications?: string;
  volunteerExperience?: string;
  extracurriculars?: string;
  languageTests?: string;
  preferredCountries?: string[];
  legalInterests?: string[];
  fundingPreference?: string;
  internshipPreference?: string;
  workArrangement?: 'Any' | 'Onsite' | 'Remote' | 'Hybrid';
  employmentType?: 'Any' | 'Full-time' | 'Part-time';
  preferredDuration?: string;
  academicPerformance?: string;
  academicAchievements?: string;
  researchInterests?: string;
  careerGoals?: string;
  onboardingComplete: boolean;
  notificationFrequency?: 'daily' | 'weekly' | 'instant' | 'off';
  emailAlerts?: boolean;
  deadlineAlerts?: boolean;
  scholarshipAlerts?: boolean;
  internshipAlerts?: boolean;
  themePreference?: 'light' | 'dark' | 'system';
  createdAt?: string;
  updatedAt?: string;
}

export const DEFAULT_STUDENT_PROFILE: UserProfile = {
  uid: 'default-majid-ali',
  email: '',
  fullName: 'Majid Ali',
  role: 'user',
  citizenship: 'Pakistan',
  residence: 'Pakistan',
  educationLevel: 'University Student',
  degreeProgram: 'Law Student (LLB)',
  university: 'Shah Abdul Latif University, Khairpur',
  cgpa: '3.38',
  cgpaScale: '4.00',
  academicPerformance: 'Outstanding Academic Performance',
  academicAchievements: '',
  internshipExperience: '',
  researchInterests: '',
  careerGoals: '',
  legalInterests: ['International Law', 'Human Rights Law', 'Constitutional Law'],
  preferredCountries: ['United Kingdom', 'Netherlands', 'United States', 'Pakistan'],
  workArrangement: 'Any',
  employmentType: 'Any',
  onboardingComplete: false,
  notificationFrequency: 'daily',
  emailAlerts: true,
  deadlineAlerts: true,
  scholarshipAlerts: true,
  internshipAlerts: true,
};

export interface Opportunity {
  id: string;
  title: string;
  organization: string;
  organizationBackground?: string;
  description: string;
  category: OpportunityCategory;
  legalFields?: string[];
  country: string;
  region?: OpportunityRegion;
  eligibleNationalities?: string;
  pakistanEligible?: boolean;
  academicRequirements?: string;
  minCgpa?: string;
  requiredExperience?: string;
  languageRequirements?: string;
  fundingType: FundingType;
  tuitionCoverage?: string;
  monthlyStipend?: string;
  travelSupport?: string;
  accommodationSupport?: string;
  openingDate?: string;
  deadline?: string;
  publishedDate?: string;
  duration?: string;
  workArrangement?: WorkArrangement;
  employmentType?: EmploymentType;
  officialApplyUrl?: string;
  officialSourceUrl: string;
  requiredDocuments?: string[];
  applicationProcedure?: string;
  dateDiscovered?: string;
  lastVerifiedDate?: string;
  status: OpportunityStatus;
  verificationStatus: VerificationStatus;
  sourceId?: string;
  dedupKey?: string;
  submittedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApplicationDocItem {
  name: string;
  status: 'pending' | 'ready' | 'submitted';
  notes?: string;
}

export interface ApplicationHistoryItem {
  date: string;
  status: ApplicationStatus;
  note: string;
}

export interface ApplicationRecord {
  id: string;
  userId: string;
  opportunityId: string;
  opportunityTitle: string;
  organization?: string;
  category?: string;
  deadline?: string;
  status: ApplicationStatus;
  notes?: string;
  submissionDate?: string;
  reminderDate?: string;
  documents?: ApplicationDocItem[];
  history?: ApplicationHistoryItem[];
  updatedAt?: string;
  createdAt?: string;
}

export interface SavedOpportunity {
  opportunityId: string;
  userId: string;
  title: string;
  organization?: string;
  savedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  opportunityId?: string;
  read: boolean;
  createdAt: string;
}

export interface AIDraft {
  id: string;
  userId: string;
  opportunityId?: string;
  opportunityTitle?: string;
  draftType: string;
  content: string;
  createdAt: string;
}

export interface DiscoverySource {
  id: string;
  name: string;
  group: string;
  url: string;
  method: DiscoveryMethod;
  enabled: boolean;
  lastCheckedAt?: string;
  lastStatus: 'ok' | 'failed' | 'never_run';
  lastError?: string;
  itemsFound?: number;
}

export interface DiscoveryRun {
  id: string;
  startedAt: string;
  completedAt?: string;
  trigger: 'scheduled_daily' | 'manual_admin' | 'manual_user';
  status: 'completed' | 'partial' | 'failed';
  sourcesChecked: number;
  sourcesFailed: number;
  newFound: number;
  duplicatesSkipped: number;
  summary?: string;
  triggeredBy?: string;
}

export interface MatchAnalysis {
  opportunityId: string;
  matchPercentage: number;
  eligibilityStatus: 'Eligible' | 'Likely Eligible' | 'Conditional' | 'May Not Meet Requirements';
  eligibilitySummary: string;
  reasons: string[];
  missingQualifications: string[];
  weaknesses: string[];
  suggestedImprovements: string[];
  preparationSteps: string[];
  generatedBy: 'ai' | 'profile_match';
}

export type AppView =
  | 'dashboard'
  | 'scholarships'
  | 'internships'
  | 'fellowships'
  | 'discover'
  | 'applications'
  | 'saved'
  | 'ai-assistant'
  | 'profile'
  | 'settings'
  | 'admin';

export const ADMIN_EMAIL = 'nazeerahmedkhaskhelin51@gmail.com';
