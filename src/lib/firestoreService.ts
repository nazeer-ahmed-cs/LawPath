import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import type {
  AIDraft,
  ApplicationRecord,
  DiscoveryRun,
  DiscoverySource,
  NotificationItem,
  Opportunity,
  SavedOpportunity,
  UserProfile,
} from '../types.ts';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export function sanitizeId(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 110) || `id-${Date.now()}`;
}

// --- User Profile ---
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(profile: UserProfile, isNew = false): Promise<void> {
  const path = `users/${profile.uid}`;
  const payload = stripUndefined({
    ...profile,
    fullName: (profile.fullName || 'LawPath Scholar').slice(0, 120),
    email: profile.email.slice(0, 200),
    updatedAt: new Date().toISOString(),
    ...(isNew ? { createdAt: profile.createdAt || new Date().toISOString() } : {}),
  });
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', profile.uid), payload);
    } else {
      await updateDoc(doc(db, 'users', profile.uid), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

// --- Opportunities ---
export async function loadVerifiedOpportunities(): Promise<Opportunity[]> {
  const path = 'opportunities';
  try {
    const q = query(
      collection(db, 'opportunities'),
      where('verificationStatus', '==', 'verified'),
      limit(120)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Opportunity);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllOpportunitiesAdmin(): Promise<Opportunity[]> {
  const path = 'opportunities';
  try {
    const q = query(collection(db, 'opportunities'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Opportunity);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertOpportunity(opportunity: Opportunity): Promise<void> {
  const safeId = sanitizeId(opportunity.id);
  const path = `opportunities/${safeId}`;
  const payload = stripUndefined({
    ...opportunity,
    id: safeId,
    title: opportunity.title.slice(0, 240),
    organization: opportunity.organization.slice(0, 180),
    description: opportunity.description.slice(0, 4000),
    officialSourceUrl: opportunity.officialSourceUrl.slice(0, 600),
    officialApplyUrl: opportunity.officialApplyUrl?.slice(0, 600),
    legalFields: (opportunity.legalFields || []).slice(0, 10),
    requiredDocuments: (opportunity.requiredDocuments || []).slice(0, 15),
    updatedAt: new Date().toISOString(),
    createdAt: opportunity.createdAt || new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'opportunities', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteOpportunity(opportunityId: string): Promise<void> {
  const safeId = sanitizeId(opportunityId);
  const path = `opportunities/${safeId}`;
  try {
    await deleteDoc(doc(db, 'opportunities', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Seed authoritative sources & verified reference opportunities (admin action)
export async function seedVerifiedCatalog(
  opportunities: Opportunity[],
  sources: DiscoverySource[]
): Promise<number> {
  try {
    const batch = writeBatch(db);
    let count = 0;
    for (const opp of opportunities.slice(0, 30)) {
      const safeId = sanitizeId(opp.id);
      batch.set(
        doc(db, 'opportunities', safeId),
        stripUndefined({
          ...opp,
          id: safeId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
      );
      count += 1;
    }
    for (const src of sources.slice(0, 30)) {
      const safeId = sanitizeId(src.id);
      batch.set(doc(db, 'sources', safeId), stripUndefined({ ...src, id: safeId }));
    }
    await batch.commit();
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'opportunities');
  }
}

// --- Saved Opportunities ---
export async function loadSavedOpportunities(userId: string): Promise<SavedOpportunity[]> {
  const path = `users/${userId}/saved`;
  try {
    const q = query(collection(db, 'users', userId, 'saved'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SavedOpportunity);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveBookmark(userId: string, opp: Opportunity): Promise<SavedOpportunity> {
  const safeId = sanitizeId(opp.id);
  const path = `users/${userId}/saved/${safeId}`;
  const entry: SavedOpportunity = {
    opportunityId: safeId,
    userId,
    title: opp.title.slice(0, 240),
    organization: opp.organization.slice(0, 180),
    savedAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'users', userId, 'saved', safeId), entry);
    return entry;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeBookmark(userId: string, oppId: string): Promise<void> {
  const safeId = sanitizeId(oppId);
  const path = `users/${userId}/saved/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'saved', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Applications Tracker ---
export async function loadUserApplications(userId: string): Promise<ApplicationRecord[]> {
  const path = `users/${userId}/applications`;
  try {
    const q = query(collection(db, 'users', userId, 'applications'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ApplicationRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveApplication(userId: string, record: ApplicationRecord, isNew: boolean): Promise<void> {
  const safeId = sanitizeId(record.id);
  const path = `users/${userId}/applications/${safeId}`;
  const payload = stripUndefined({
    ...record,
    id: safeId,
    userId,
    opportunityTitle: record.opportunityTitle.slice(0, 240),
    notes: (record.notes || '').slice(0, 3000),
    documents: (record.documents || []).slice(0, 20),
    history: (record.history || []).slice(0, 30),
    updatedAt: new Date().toISOString(),
    ...(isNew ? { createdAt: record.createdAt || new Date().toISOString() } : {}),
  });
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', userId, 'applications', safeId), payload);
    } else {
      const updatePayload = stripUndefined({
        status: record.status,
        notes: (record.notes || '').slice(0, 3000),
        submissionDate: record.submissionDate || '',
        reminderDate: record.reminderDate || '',
        documents: (record.documents || []).slice(0, 20),
        history: (record.history || []).slice(0, 30),
        deadline: record.deadline || '',
        updatedAt: new Date().toISOString(),
      });
      await updateDoc(doc(db, 'users', userId, 'applications', safeId), updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteApplication(userId: string, appId: string): Promise<void> {
  const safeId = sanitizeId(appId);
  const path = `users/${userId}/applications/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'applications', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Notifications ---
export async function loadNotifications(userId: string): Promise<NotificationItem[]> {
  const path = `users/${userId}/notifications`;
  try {
    const q = query(
      collection(db, 'users', userId, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as NotificationItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createNotification(userId: string, item: Omit<NotificationItem, 'id' | 'userId'>): Promise<NotificationItem> {
  const id = sanitizeId(`notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const full: NotificationItem = {
    ...item,
    id,
    userId,
    title: item.title.slice(0, 180),
    message: item.message.slice(0, 600),
    createdAt: item.createdAt || new Date().toISOString(),
  };
  const path = `users/${userId}/notifications/${id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'notifications', id), stripUndefined({ ...full }));
    return full;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(userId: string, notifId: string): Promise<void> {
  const path = `users/${userId}/notifications/${notifId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'notifications', notifId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(userId: string, ids: string[]): Promise<void> {
  if (!ids.length) return;
  try {
    const batch = writeBatch(db);
    for (const id of ids.slice(0, 40)) {
      batch.update(doc(db, 'users', userId, 'notifications', id), { read: true });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/notifications`);
  }
}

// --- AI Drafts ---
export async function loadAIDrafts(userId: string): Promise<AIDraft[]> {
  const path = `users/${userId}/ai_drafts`;
  try {
    const q = query(collection(db, 'users', userId, 'ai_drafts'), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AIDraft);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAIDraft(userId: string, draft: Omit<AIDraft, 'id' | 'userId'>): Promise<AIDraft> {
  const id = sanitizeId(`draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const full: AIDraft = {
    ...draft,
    id,
    userId,
    draftType: draft.draftType.slice(0, 80),
    content: draft.content.slice(0, 12000),
    opportunityTitle: draft.opportunityTitle?.slice(0, 240),
    createdAt: draft.createdAt || new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'users', userId, 'ai_drafts', id), stripUndefined({ ...full }));
    return full;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${userId}/ai_drafts/${id}`);
  }
}

export async function deleteAIDraft(userId: string, draftId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', userId, 'ai_drafts', draftId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${userId}/ai_drafts/${draftId}`);
  }
}

// --- Sources & Discovery Runs ---
export async function loadDiscoverySources(): Promise<DiscoverySource[]> {
  try {
    const q = query(collection(db, 'sources'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DiscoverySource);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'sources');
  }
}

export async function saveDiscoverySource(source: DiscoverySource): Promise<void> {
  const safeId = sanitizeId(source.id);
  try {
    await setDoc(doc(db, 'sources', safeId), stripUndefined({ ...source, id: safeId }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sources/${safeId}`);
  }
}

export async function loadDiscoveryRuns(): Promise<DiscoveryRun[]> {
  try {
    const q = query(collection(db, 'discovery_runs'), orderBy('startedAt', 'desc'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DiscoveryRun);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'discovery_runs');
  }
}

export async function recordDiscoveryRun(run: DiscoveryRun): Promise<void> {
  const safeId = sanitizeId(run.id);
  try {
    await setDoc(doc(db, 'discovery_runs', safeId), stripUndefined({ ...run, id: safeId }));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `discovery_runs/${safeId}`);
  }
}
