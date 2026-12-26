import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bell,
  Bookmark,
  Briefcase,
  Compass,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Scale,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { auth, logOutUser, testConnection } from './lib/firebase.ts';
import {
  createNotification,
  deleteAIDraft,
  deleteApplication,
  deleteOpportunity,
  getUserProfile,
  loadAIDrafts,
  loadAllOpportunitiesAdmin,
  loadDiscoveryRuns,
  loadDiscoverySources,
  loadNotifications,
  loadSavedOpportunities,
  loadUserApplications,
  loadVerifiedOpportunities,
  markAllNotificationsRead,
  markNotificationRead,
  recordDiscoveryRun,
  removeBookmark,
  saveAIDraft,
  saveApplication,
  saveBookmark,
  saveDiscoverySource,
  saveUserProfile,
  seedVerifiedCatalog,
  upsertOpportunity,
} from './lib/firestoreService.ts';
import { computeMatchScore, isNewToday } from './lib/matching.ts';
import {
  ADMIN_EMAIL,
  DEFAULT_STUDENT_PROFILE,
  LEGAL_FIELDS,
  type AIDraft,
  type ApplicationRecord,
  type AppView,
  type DiscoveryRun,
  type DiscoverySource,
  type NotificationItem,
  type Opportunity,
  type SavedOpportunity,
  type UserProfile,
} from './types.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthGateModal } from './components/AuthGateModal.tsx';
import { OnboardingWizard } from './components/OnboardingWizard.tsx';
import { OpportunityCard } from './components/OpportunityCard.tsx';
import { OpportunityDetailDrawer } from './components/OpportunityDetailDrawer.tsx';
import { DiscoverView } from './components/DiscoverView.tsx';
import { ApplicationsView } from './components/ApplicationsView.tsx';
import { AIAssistantView } from './components/AIAssistantView.tsx';
import { ProfileSettingsView } from './components/ProfileSettingsView.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';

function LawPathApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_STUDENT_PROFILE);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [view, setView] = useState<AppView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('lawpath-theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [sources, setSources] = useState<DiscoverySource[]>([]);
  const [discoveryRuns, setDiscoveryRuns] = useState<DiscoveryRun[]>([]);
  const [savedItems, setSavedItems] = useState<SavedOpportunity[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [drafts, setDrafts] = useState<AIDraft[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [bannerError, setBannerError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedField, setSelectedField] = useState('All Fields');
  const [selectedFunding, setSelectedFunding] = useState('All Funding');
  const [selectedRegion, setSelectedRegion] = useState<'All' | 'Pakistan' | 'International'>('All');

  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [draftTargetOpp, setDraftTargetOpp] = useState<Opportunity | null>(null);
  const [showNotifPopover, setShowNotifPopover] = useState(false);

  const isAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === ADMIN_EMAIL
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('lawpath-theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  // Initial Firestore connectivity probe
  useEffect(() => {
    testConnection();
  }, []);

  // Load baseline public sources & verified opportunities from backend + Firestore
  useEffect(() => {
    let active = true;
    async function loadPublicData() {
      try {
        setLoadingData(true);
        const [refRes, srcRes] = await Promise.all([
          fetch('/api/opportunities/reference'),
          fetch('/api/discover/sources'),
        ]);
        const refData = refRes.ok ? await refRes.json() : { opportunities: [] };
        const srcData = srcRes.ok ? await srcRes.json() : { sources: [] };

        let fsOpps: Opportunity[] = [];
        try {
          fsOpps = await loadVerifiedOpportunities();
        } catch {
          // Graceful fallback to official backend reference feed before initial DB seed
        }

        let fsSources: DiscoverySource[] = [];
        try {
          fsSources = await loadDiscoverySources();
        } catch {
          // Use backend authoritative sources list
        }

        if (!active) return;

        // Merge Firestore verified listings with reference feed deduplicated by id
        const byId = new Map<string, Opportunity>();
        for (const opp of fsOpps) byId.set(opp.id, opp);
        if (byId.size === 0) {
          for (const opp of refData.opportunities || []) byId.set(opp.id, opp);
        }
        setOpportunities(Array.from(byId.values()));
        setSources(fsSources.length > 0 ? fsSources : srcData.sources || []);
      } catch (err) {
        if (active) {
          setBannerError(err instanceof Error ? err.message : 'Unable to load opportunity catalog.');
        }
      } finally {
        if (active) setLoadingData(false);
      }
    }
    loadPublicData();
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to Firebase Auth and load user-scoped Firestore records
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) {
        setProfile(DEFAULT_STUDENT_PROFILE);
        setSavedItems([]);
        setApplications([]);
        setNotifications([]);
        setDrafts([]);
        setDiscoveryRuns([]);
        return;
      }

      try {
        const existing = await getUserProfile(user.uid);
        const isUserAdmin =
          user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL;

        if (existing) {
          setProfile(existing);
          if (!existing.onboardingComplete) {
            setShowOnboarding(true);
          }
        } else {
          const freshProfile: UserProfile = {
            ...DEFAULT_STUDENT_PROFILE,
            uid: user.uid,
            email: user.email || '',
            fullName: DEFAULT_STUDENT_PROFILE.fullName,
            photoUrl: user.photoURL || undefined,
            role: isUserAdmin ? 'admin' : 'user',
            onboardingComplete: false,
            createdAt: new Date().toISOString(),
          };
          await saveUserProfile(freshProfile, true);
          setProfile(freshProfile);
          setShowOnboarding(true);

          // Welcome notification
          await createNotification(user.uid, {
            type: 'new_opportunity',
            title: 'Welcome to LawPath AI',
            message:
              'Complete your academic profile to sharpen AI match percentages and receive tailored scholarship and internship recommendations.',
            read: false,
            createdAt: new Date().toISOString(),
          });
        }

        const [saved, apps, notifs, userDrafts] = await Promise.all([
          loadSavedOpportunities(user.uid),
          loadUserApplications(user.uid),
          loadNotifications(user.uid),
          loadAIDrafts(user.uid),
        ]);
        setSavedItems(saved);
        setApplications(apps);
        setNotifications(notifs);
        setDrafts(userDrafts);

        if (isUserAdmin) {
          const [allOpps, runs] = await Promise.all([
            loadAllOpportunitiesAdmin(),
            loadDiscoveryRuns(),
          ]);
          if (allOpps.length > 0) setOpportunities(allOpps);
          setDiscoveryRuns(runs);
        }
      } catch (err) {
        console.error('Failed to load user workspace:', err);
        setBannerError('Some account records could not be loaded right now. Please refresh.');
      }
    });

    return unsubscribe;
  }, []);

  const savedIds = useMemo(() => new Set(savedItems.map((s) => s.opportunityId)), [savedItems]);

  // Compute match score for every opportunity
  const matchMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeMatchScore>>();
    for (const opp of opportunities) {
      map.set(opp.id, computeMatchScore(opp, profile));
    }
    return map;
  }, [opportunities, profile]);

  const rankedOpportunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return opportunities
      .filter((opp) => {
        if (opp.verificationStatus !== 'verified' && !isAdmin) return false;
        if (q) {
          const hay = `${opp.title} ${opp.organization} ${opp.country} ${opp.description} ${(opp.legalFields || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (selectedField !== 'All Fields') {
          const hasField = (opp.legalFields || []).some((f) =>
            f.toLowerCase().includes(selectedField.toLowerCase())
          );
          if (!hasField) return false;
        }
        if (selectedFunding !== 'All Funding' && opp.fundingType !== selectedFunding) return false;
        if (selectedRegion === 'Pakistan' && opp.region !== 'Pakistan' && !opp.pakistanEligible) return false;
        if (selectedRegion === 'International' && opp.region === 'Pakistan') return false;
        return true;
      })
      .sort((a, b) => (matchMap.get(b.id)?.matchPercentage || 0) - (matchMap.get(a.id)?.matchPercentage || 0));
  }, [opportunities, searchQuery, selectedField, selectedFunding, selectedRegion, matchMap, isAdmin]);

  // Dashboard metrics
  const kpis = useMemo(() => {
    const visible = opportunities.filter((o) => o.verificationStatus === 'verified' || isAdmin);
    return {
      total: visible.length,
      newToday: visible.filter(isNewToday).length,
      fullyFunded: visible.filter((o) => o.category === 'Scholarship' && o.fundingType === 'Fully Funded').length,
      paidInternships: visible.filter((o) => o.category === 'Internship' && o.fundingType === 'Paid').length,
      remoteInternships: visible.filter((o) => o.category === 'Internship' && o.workArrangement === 'Remote').length,
      closingSoon: visible.filter((o) => o.status === 'closing_soon').length,
      saved: savedItems.length,
      activeApps: applications.filter((a) => !['Rejected', 'Accepted'].includes(a.status)).length,
    };
  }, [opportunities, savedItems, applications, isAdmin]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Handlers
  const handleSaveProfile = async (updated: UserProfile) => {
    setProfile(updated);
    setShowOnboarding(false);
    if (!firebaseUser) {
      return;
    }
    await saveUserProfile({ ...updated, uid: firebaseUser.uid, email: firebaseUser.email || updated.email }, false);
  };

  const handleToggleSave = async (opp: Opportunity) => {
    if (!firebaseUser) {
      setShowAuthModal(true);
      return;
    }
    if (savedIds.has(opp.id)) {
      await removeBookmark(firebaseUser.uid, opp.id);
      setSavedItems((prev) => prev.filter((s) => s.opportunityId !== opp.id));
    } else {
      const entry = await saveBookmark(firebaseUser.uid, opp);
      setSavedItems((prev) => [entry, ...prev]);
    }
  };

  const handleTrackApplication = async (opp: Opportunity) => {
    if (!firebaseUser) {
      setShowAuthModal(true);
      return;
    }
    const existing = applications.find((a) => a.opportunityId === opp.id);
    if (existing) {
      setView('applications');
      setSelectedOpp(null);
      return;
    }
    const record: ApplicationRecord = {
      id: `app-${opp.id}`,
      userId: firebaseUser.uid,
      opportunityId: opp.id,
      opportunityTitle: opp.title,
      organization: opp.organization,
      category: opp.category,
      deadline: opp.deadline,
      status: 'Preparing',
      notes: '',
      documents: (opp.requiredDocuments || ['CV / Resume', 'Academic Transcripts']).map((name) => ({
        name,
        status: 'pending' as const,
      })),
      history: [
        {
          date: new Date().toISOString().slice(0, 10),
          status: 'Preparing',
          note: 'Added to Application Tracker',
        },
      ],
      createdAt: new Date().toISOString(),
    };
    await saveApplication(firebaseUser.uid, record, true);
    setApplications((prev) => [record, ...prev]);
    await createNotification(firebaseUser.uid, {
      type: 'application',
      title: 'Added to tracker',
      message: `${opp.title} is now in your Application Tracker under Preparing.`,
      opportunityId: opp.id,
      read: false,
      createdAt: new Date().toISOString(),
    }).then((n) => setNotifications((prev) => [n, ...prev]));
    setView('applications');
    setSelectedOpp(null);
  };

  const handleUpdateApplication = async (record: ApplicationRecord) => {
    if (!firebaseUser) return;
    await saveApplication(firebaseUser.uid, record, false);
    setApplications((prev) => prev.map((a) => (a.id === record.id ? record : a)));
  };

  const handleDeleteApplication = async (id: string) => {
    if (!firebaseUser) return;
    await deleteApplication(firebaseUser.uid, id);
    setApplications((prev) => prev.filter((a) => a.id !== id));
  };

  const handleDiscoveredItems = async (items: Opportunity[], run: DiscoveryRun) => {
    if (!firebaseUser) return;
    if (isAdmin) {
      await recordDiscoveryRun(run);
      setDiscoveryRuns((prev) => [run, ...prev]);
    }
    for (const opp of items) {
      try {
        await upsertOpportunity(opp);
        setOpportunities((prev) => (prev.some((p) => p.id === opp.id) ? prev : [opp, ...prev]));
      } catch (err) {
        console.error('Could not save discovered opportunity:', err);
      }
    }
    if (items.length > 0) {
      const notif = await createNotification(firebaseUser.uid, {
        type: 'new_opportunity',
        title: `${items.length} new opportunities discovered`,
        message: isAdmin
          ? 'Added as verified entries from official sources.'
          : 'Submitted to Pending Review queue for admin verification.',
        read: false,
        createdAt: new Date().toISOString(),
      });
      setNotifications((prev) => [notif, ...prev]);
    }
  };

  const handleSeedCatalog = async () => {
    const res = await fetch('/api/opportunities/reference');
    const data = await res.json();
    const refOpps = (data.opportunities || []) as Opportunity[];
    const count = await seedVerifiedCatalog(refOpps, sources);
    const allOpps = await loadAllOpportunitiesAdmin();
    setOpportunities(allOpps);
    return count;
  };

  const handleUpsertOpp = async (opp: Opportunity) => {
    await upsertOpportunity(opp);
    setOpportunities((prev) => {
      const exists = prev.some((p) => p.id === opp.id);
      return exists ? prev.map((p) => (p.id === opp.id ? opp : p)) : [opp, ...prev];
    });
  };

  const handleDeleteOpp = async (id: string) => {
    await deleteOpportunity(id);
    setOpportunities((prev) => prev.filter((p) => p.id !== id));
  };

  const handleToggleSource = async (src: DiscoverySource) => {
    await saveDiscoverySource(src);
    setSources((prev) => prev.map((s) => (s.id === src.id ? src : s)));
  };

  const handleSaveDraft = async (draft: Omit<AIDraft, 'id' | 'userId'>) => {
    if (!firebaseUser) return;
    const saved = await saveAIDraft(firebaseUser.uid, draft);
    setDrafts((prev) => [saved, ...prev]);
  };

  const handleDeleteDraft = async (id: string) => {
    if (!firebaseUser) return;
    await deleteAIDraft(firebaseUser.uid, id);
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const navItems: Array<{ id: AppView; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'scholarships', label: 'Scholarships', icon: GraduationCap },
    { id: 'internships', label: 'Internships', icon: Briefcase },
    { id: 'fellowships', label: 'Fellowships', icon: Scale },
    { id: 'discover', label: 'Discover', icon: Compass },
    { id: 'applications', label: 'My Applications', icon: FileText },
    { id: 'saved', label: 'Saved Opportunities', icon: Bookmark },
    { id: 'ai-assistant', label: 'AI Assistant', icon: Sparkles },
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'settings', label: 'Settings', icon: Settings },
    ...(isAdmin ? [{ id: 'admin' as AppView, label: 'Admin Console', icon: Shield }] : []),
  ];

  const renderOppGrid = (items: Opportunity[], emptyText: string) =>
    items.length === 0 ? (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-[#0F1A2C] dark:text-slate-400">
        {emptyText}
      </div>
    ) : (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((opp) => (
          <OpportunityCard
            key={opp.id}
            opportunity={opp}
            match={matchMap.get(opp.id) || computeMatchScore(opp, profile)}
            saved={savedIds.has(opp.id)}
            onViewDetails={setSelectedOpp}
            onToggleSave={handleToggleSave}
          />
        ))}
      </div>
    );

  const renderFilterBar = () => (
    <div className="flex flex-wrap items-center gap-3">
      <select
        value={selectedField}
        onChange={(e) => setSelectedField(e.target.value)}
        aria-label="Filter by legal field"
        className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0B1F3A] focus:outline-none dark:border-[#1E2D45] dark:bg-[#0F1A2C] dark:text-slate-200"
      >
        <option value="All Fields">All Legal Fields</option>
        {LEGAL_FIELDS.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>
      <select
        value={selectedFunding}
        onChange={(e) => setSelectedFunding(e.target.value)}
        aria-label="Filter by funding type"
        className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0B1F3A] focus:outline-none dark:border-[#1E2D45] dark:bg-[#0F1A2C] dark:text-slate-200"
      >
        <option value="All Funding">All Funding</option>
        <option value="Fully Funded">Fully Funded</option>
        <option value="Partially Funded">Partially Funded</option>
        <option value="Paid">Paid</option>
        <option value="Stipend Only">Stipend Only</option>
        <option value="Unpaid">Unpaid</option>
      </select>
      <div className="flex items-center rounded-md border border-slate-200 bg-white p-0.5 dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
        {(['All', 'Pakistan', 'International'] as const).map((reg) => (
          <button
            key={reg}
            type="button"
            onClick={() => setSelectedRegion(reg)}
            className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
              selectedRegion === reg
                ? 'bg-[#0B1F3A] text-white dark:bg-[#D4B05E] dark:text-[#09111E]'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {reg}
          </button>
        ))}
      </div>
    </div>
  );

  const renderMainContent = () => {
    if (view === 'discover') {
      return (
        <DiscoverView
          sources={sources}
          existingOpportunities={opportunities}
          isSignedIn={Boolean(firebaseUser)}
          isAdmin={isAdmin}
          onDiscoveredItems={handleDiscoveredItems}
          onRequireAuth={() => setShowAuthModal(true)}
          onViewOpportunity={setSelectedOpp}
        />
      );
    }

    if (view === 'applications') {
      if (!firebaseUser) {
        return (
          <div className="rounded-lg border border-slate-200 bg-white px-6 py-16 text-center dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
            <h2 className="font-display text-2xl font-semibold text-[#0B1F3A] dark:text-white">
              Sign in to track your applications
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Manage status workflows, deadlines, document checklists, notes, and reminders across all your devices.
            </p>
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="mt-5 rounded-md bg-[#0B1F3A] px-5 py-2.5 text-xs font-medium text-white dark:bg-[#B08D3B] dark:text-[#09111E]"
            >
              Sign in or register
            </button>
          </div>
        );
      }
      return (
        <ApplicationsView
          applications={applications}
          onUpdateApplication={handleUpdateApplication}
          onDeleteApplication={handleDeleteApplication}
          onOpenDiscover={() => setView('dashboard')}
        />
      );
    }

    if (view === 'saved') {
      const savedList = rankedOpportunities.filter((o) => savedIds.has(o.id));
      return (
        <div className="space-y-6">
          <div className="border-b border-slate-200 pb-5 dark:border-[#1E2D45]">
            <p className="text-xs font-medium text-[#96752B] dark:text-[#D4B05E]">Bookmarked Listings</p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[#0B1F3A] dark:text-white">
              Saved Opportunities
            </h1>
          </div>
          {!firebaseUser ? (
            <div className="rounded-lg border border-slate-200 bg-white px-6 py-14 text-center dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
              <p className="text-sm text-slate-600 dark:text-slate-300">Sign in to save and sync opportunities.</p>
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="mt-4 rounded-md bg-[#0B1F3A] px-4 py-2 text-xs font-medium text-white dark:bg-[#B08D3B] dark:text-[#09111E]"
              >
                Sign in
              </button>
            </div>
          ) : (
            renderOppGrid(
              savedList,
              'You have not bookmarked any scholarships or internships yet. Click the bookmark icon on any card to save it here.'
            )
          )}
        </div>
      );
    }

    if (view === 'ai-assistant') {
      return (
        <AIAssistantView
          opportunities={rankedOpportunities}
          initialOpportunity={draftTargetOpp}
          profile={profile}
          drafts={drafts}
          isSignedIn={Boolean(firebaseUser)}
          onSaveDraft={handleSaveDraft}
          onDeleteDraft={handleDeleteDraft}
          onRequireAuth={() => setShowAuthModal(true)}
        />
      );
    }

    if (view === 'profile' || view === 'settings') {
      return (
        <ProfileSettingsView
          mode={view}
          profile={profile}
          darkMode={darkMode}
          isSignedIn={Boolean(firebaseUser)}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onSaveProfile={handleSaveProfile}
          onRequireAuth={() => setShowAuthModal(true)}
        />
      );
    }

    if (view === 'admin' && isAdmin) {
      return (
        <AdminDashboardView
          opportunities={opportunities}
          sources={sources}
          runs={discoveryRuns}
          onSeedCatalog={handleSeedCatalog}
          onUpsertOpportunity={handleUpsertOpp}
          onDeleteOpportunity={handleDeleteOpp}
          onToggleSource={handleToggleSource}
        />
      );
    }

    if (view === 'scholarships' || view === 'internships' || view === 'fellowships') {
      const cat =
        view === 'scholarships' ? 'Scholarship' : view === 'internships' ? 'Internship' : 'Fellowship';
      const filtered = rankedOpportunities.filter((o) => o.category === cat);
      return (
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-[#1E2D45] lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-medium text-[#96752B] dark:text-[#D4B05E]">Verified Directory</p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-[#0B1F3A] dark:text-white">
                {cat === 'Scholarship' ? 'Law Scholarships' : cat === 'Internship' ? 'Legal Internships' : 'Legal Fellowships'}
              </h1>
            </div>
            {renderFilterBar()}
          </div>
          {loadingData ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-56 animate-pulse rounded-lg border border-slate-200 bg-slate-100 dark:border-[#1E2D45] dark:bg-[#0F1A2C]" />
              ))}
            </div>
          ) : (
            renderOppGrid(filtered, `No verified ${cat.toLowerCase()} listings match your current filters.`)
          )}
        </div>
      );
    }

    // MAIN DASHBOARD VIEW
    const recommended = rankedOpportunities.slice(0, 6);
    const recentlyAdded = [...rankedOpportunities]
      .sort((a, b) => (b.dateDiscovered || b.publishedDate || '').localeCompare(a.dateDiscovered || a.publishedDate || ''))
      .slice(0, 3);
    const scholarships = rankedOpportunities.filter((o) => o.category === 'Scholarship').slice(0, 3);
    const internships = rankedOpportunities.filter((o) => o.category === 'Internship').slice(0, 3);
    const fellowships = rankedOpportunities.filter((o) => o.category === 'Fellowship').slice(0, 3);
    const closingSoon = rankedOpportunities.filter((o) => o.status === 'closing_soon');
    const pakistanOpps = rankedOpportunities.filter((o) => o.pakistanEligible || o.region === 'Pakistan').slice(0, 3);
    const internationalOpps = rankedOpportunities.filter((o) => o.region !== 'Pakistan').slice(0, 3);

    return (
      <div className="space-y-10">
        {/* Hero Architectural Banner */}
        <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#0B1F3A] dark:border-[#1E2D45]">
          <img
            src="/src/assets/images/international_court_banner_1798275708493.jpg"
            alt="International justice palace courtyard reflecting pool"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09111E]/95 via-[#0B1F3A]/80 to-[#0B1F3A]/35" />
          <div className="relative z-10 flex flex-col justify-between gap-6 p-7 sm:p-9 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#D4B05E]">
                Global Law Scholarship & Internship Finder
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-balance text-white sm:text-4xl">
                Welcome back, {profile.fullName || 'Majid Ali'}!
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-200/90">
                Personalized legal scholarships, international court internships, and research fellowships evaluated
                against your academic standing and legal interests.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setView('discover')}
                className="rounded-md bg-[#D4B05E] px-4 py-2.5 text-xs font-semibold text-[#09111E] hover:bg-[#e1c27a]"
              >
                Run Daily Discovery
              </button>
              <button
                type="button"
                onClick={() => setView('profile')}
                className="rounded-md border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-medium text-white backdrop-blur-sm hover:bg-white/20"
              >
                Edit Academic Profile
              </button>
            </div>
          </div>
        </section>

        {/* Your Academic Profile Strip */}
        <section className="rounded-lg border border-slate-200 bg-white px-6 py-5 dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3 dark:border-[#1E2D45]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#96752B] dark:text-[#D4B05E]">
              Your Academic Profile
            </h2>
            <button
              type="button"
              onClick={() => setView('profile')}
              className="text-xs font-medium text-[#0B1F3A] hover:underline dark:text-slate-300"
            >
              Update profile
            </button>
          </div>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">University</dt>
              <dd className="mt-0.5 font-semibold text-[#0B1F3A] dark:text-white">
                {profile.university || 'Shah Abdul Latif University, Khairpur'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">CGPA</dt>
              <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#0B1F3A] dark:text-[#D4B05E]">
                {profile.cgpa || '3.38'} / {profile.cgpaScale || '4.00'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Academic Performance</dt>
              <dd className="mt-0.5 font-semibold text-emerald-700 dark:text-emerald-400">
                {(profile.academicPerformance || 'Outstanding').replace(' Academic Performance', '')}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Profile</dt>
              <dd className="mt-0.5 font-semibold text-[#0B1F3A] dark:text-white">Law Student</dd>
            </div>
          </dl>
        </section>

        {/* Full-width KPI Strip (Single-Elevation, Tabular Numerals) */}
        <section className="grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x dark:divide-[#1E2D45] dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
          {[
            { label: 'Available opportunities', value: kpis.total },
            { label: 'New / recent', value: kpis.newToday },
            { label: 'Fully funded scholarships', value: kpis.fullyFunded },
            { label: 'Paid internships', value: kpis.paidInternships },
            { label: 'Remote internships', value: kpis.remoteInternships },
            { label: 'Closing soon', value: kpis.closingSoon },
            { label: 'Saved opportunities', value: kpis.saved },
            { label: 'Active applications', value: kpis.activeApps },
          ].map((stat) => (
            <div key={stat.label} className="px-5 py-4">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0B1F3A] dark:text-white">
                {stat.value}
              </p>
            </div>
          ))}
        </section>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-[#1E2D45]">
          <h2 className="font-display text-2xl font-semibold text-[#0B1F3A] dark:text-white">
            01. Recommended for You
          </h2>
          {renderFilterBar()}
        </div>

        {loadingData ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-56 animate-pulse rounded-lg border border-slate-200 bg-slate-100 dark:border-[#1E2D45] dark:bg-[#0F1A2C]" />
            ))}
          </div>
        ) : (
          renderOppGrid(recommended, 'No opportunities match your active filters.')
        )}

        {/* Section 2: Recently Added */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
              02. Recently Added
            </h2>
            <button
              type="button"
              onClick={() => setView('discover')}
              className="text-xs font-medium text-[#96752B] hover:underline dark:text-[#D4B05E]"
            >
              Open discovery collector
            </button>
          </div>
          {renderOppGrid(recentlyAdded, 'Run discovery to pull new opportunities.')}
        </section>

        {/* Section 3: Scholarships */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
              03. Scholarships
            </h2>
            <button
              type="button"
              onClick={() => setView('scholarships')}
              className="text-xs font-medium text-[#96752B] hover:underline dark:text-[#D4B05E]"
            >
              View all scholarships
            </button>
          </div>
          {renderOppGrid(scholarships, 'No scholarships found for this filter.')}
        </section>

        {/* Section 4: Internships */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
              04. Internships
            </h2>
            <button
              type="button"
              onClick={() => setView('internships')}
              className="text-xs font-medium text-[#96752B] hover:underline dark:text-[#D4B05E]"
            >
              View all internships
            </button>
          </div>
          {renderOppGrid(internships, 'No internships found for this filter.')}
        </section>

        {/* Section 5: Fellowships */}
        {fellowships.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
                05. Fellowships
              </h2>
              <button
                type="button"
                onClick={() => setView('fellowships')}
                className="text-xs font-medium text-[#96752B] hover:underline dark:text-[#D4B05E]"
              >
                View all fellowships
              </button>
            </div>
            {renderOppGrid(fellowships, 'No fellowships found.')}
          </section>
        )}

        {/* Section 6: Opportunities Closing Soon */}
        {closingSoon.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
              06. Opportunities Closing Soon
            </h2>
            {renderOppGrid(closingSoon, 'No opportunities flagged as closing soon.')}
          </section>
        )}

        {/* Section 7 & 8: Pakistan & International */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
            07. Pakistan-Eligible Opportunities
          </h2>
          {renderOppGrid(pakistanOpps, 'No Pakistan-eligible opportunities match this filter.')}
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#0B1F3A] dark:text-white">
            08. International Opportunities
          </h2>
          {renderOppGrid(internationalOpps, 'No international opportunities match this filter.')}
        </section>
      </div>
    );
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] dark:bg-[#09111E]">
        <div className="flex items-center gap-2.5 text-[#0B1F3A] dark:text-[#D4B05E]">
          <Scale className="h-6 w-6 animate-pulse" />
          <span className="font-display text-xl font-semibold">LawPath AI</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] dark:bg-[#09111E] dark:text-[#F1F5F9]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white dark:border-[#1E2D45] dark:bg-[#0B1525] lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-6 dark:border-[#1E2D45]">
          <Scale className="h-5 w-5 text-[#B08D3B]" strokeWidth={1.8} />
          <span className="font-display text-xl font-semibold tracking-tight text-[#0B1F3A] dark:text-white whitespace-nowrap">
            LawPath AI
          </span>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium whitespace-nowrap ${
                  active
                    ? 'bg-[#0B1F3A] text-white dark:bg-[#1E3F6E] dark:text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:bg-[#132238] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 dark:border-[#1E2D45]">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#0B1F3A] dark:text-white">
                {profile.fullName || 'Majid Ali'}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {profile.university || 'Shah Abdul Latif University, Khairpur'}
              </p>
            </div>
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => logOutUser()}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          {!firebaseUser && (
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="mt-3 w-full rounded-md bg-[#0B1F3A] px-3 py-2 text-xs font-medium text-white hover:bg-[#132d52] dark:bg-[#B08D3B] dark:text-[#09111E]"
            >
              Sign in / Register
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#09111E]/60" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative flex w-72 max-w-[82vw] flex-col bg-white dark:bg-[#0B1525]">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-[#1E2D45]">
              <div className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-[#B08D3B]" />
                <span className="font-display text-lg font-semibold text-[#0B1F3A] dark:text-white">LawPath AI</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md p-2 text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setView(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-md px-3 text-sm font-medium ${
                      active
                        ? 'bg-[#0B1F3A] text-white dark:bg-[#1E3F6E]'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#132238]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-8 dark:border-[#1E2D45] dark:bg-[#0B1525]/95">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search scholarships, courts, countries, or legal fields..."
                className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:bg-white focus:outline-none dark:border-[#1E2D45] dark:bg-[#09111E] dark:text-white dark:focus:border-[#D4B05E]"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle dark mode"
              className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifPopover((s) => !s)}
                aria-label="Notifications"
                className="relative rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[#B08D3B] px-1 text-[9px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifPopover && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-[#1E2D45]">
                    <span className="text-xs font-semibold text-[#0B1F3A] dark:text-white">Notifications</span>
                    {firebaseUser && unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          await markAllNotificationsRead(
                            firebaseUser.uid,
                            notifications.filter((n) => !n.read).map((n) => n.id)
                          );
                          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                        }}
                        className="text-[11px] font-medium text-[#96752B] hover:underline dark:text-[#D4B05E]"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1E2D45]">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-400">No alerts yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={async () => {
                            if (!n.read && firebaseUser) {
                              await markNotificationRead(firebaseUser.uid, n.id);
                              setNotifications((prev) =>
                                prev.map((item) => (item.id === n.id ? { ...item, read: true } : item))
                              );
                            }
                            setShowNotifPopover(false);
                          }}
                          className={`w-full px-4 py-3 text-left text-xs hover:bg-slate-50 dark:hover:bg-[#132238] ${
                            n.read ? 'opacity-65' : 'bg-[#F6EED9]/30 dark:bg-[#D4B05E]/5'
                          }`}
                        >
                          <p className="font-semibold text-[#0B1F3A] dark:text-white">{n.title}</p>
                          <p className="mt-0.5 text-slate-600 dark:text-slate-400">{n.message}</p>
                          <p className="mt-1 font-mono text-[10px] tabular-nums text-slate-400">
                            {n.createdAt.slice(0, 10)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {!firebaseUser && (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="rounded-md bg-[#0B1F3A] px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-[#132d52] dark:bg-[#B08D3B] dark:text-[#09111E]"
              >
                Sign in
              </button>
            )}
          </div>
        </header>

        {bannerError && (
          <div className="mx-4 mt-4 flex items-center justify-between rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 sm:mx-8 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
            <span>{bannerError}</span>
            <button type="button" onClick={() => setBannerError('')} className="ml-4 font-semibold underline">
              Dismiss
            </button>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-8 sm:px-8">{renderMainContent()}</main>

        <footer className="border-t border-slate-200 px-4 py-6 text-xs text-slate-500 sm:px-8 dark:border-[#1E2D45] dark:text-slate-400">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-[#0B1F3A] dark:text-slate-200">
              Developed for Majid Ali | Shah Abdul Latif University, Khairpur
            </span>
            <span>Verify exact deadlines and funding on official institutional sources before applying.</span>
          </div>
        </footer>
      </div>

      {/* Modals & Drawers */}
      {showAuthModal && <AuthGateModal onClose={() => setShowAuthModal(false)} />}

      {showOnboarding && profile && (
        <OnboardingWizard
          profile={profile}
          onComplete={handleSaveProfile}
          onSkip={() => setShowOnboarding(false)}
        />
      )}

      {selectedOpp && (
        <OpportunityDetailDrawer
          opportunity={selectedOpp}
          baselineMatch={matchMap.get(selectedOpp.id) || computeMatchScore(selectedOpp, profile)}
          profile={profile}
          saved={savedIds.has(selectedOpp.id)}
          isSignedIn={Boolean(firebaseUser)}
          onClose={() => setSelectedOpp(null)}
          onToggleSave={handleToggleSave}
          onTrackApplication={handleTrackApplication}
          onOpenDraftAssistant={(opp) => {
            setDraftTargetOpp(opp);
            setSelectedOpp(null);
            setView('ai-assistant');
          }}
          onRequireAuth={() => setShowAuthModal(true)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LawPathApp />
    </ErrorBoundary>
  );
}
