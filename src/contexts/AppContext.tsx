import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../services/firebase/config';
import {
  deleteSubcollectionDoc,
  subscribeSubcollection,
  subscribeUserDoc,
  writeSubcollectionDoc,
  writeUserProfileDoc,
  type UserSubcollectionName,
} from '../services/database/firestoreService';
import { getFriendlyErrorMessage } from '../services/firebase/errorHandler';
import {
  loadLocalSnapshot,
  loadPendingMutations,
  saveLocalSnapshot,
  savePendingMutations,
} from '../services/sync/offlineStorage';
import {
  awardGardenPoints,
  createInitialGardenProgress,
  POINTS_PER_FOCUS_SESSION,
  POINTS_PER_HABIT,
  POINTS_PER_MILESTONE,
  POINTS_PER_TASK,
} from '../services/garden/gardenEngine';
import {
  cancelScheduledReminder,
  scheduleReminderNotification,
} from '../services/notifications/notificationService';
import { buildSampleWorkspace } from '../services/database/sampleData';
import { mergeByIdKeepingNewest } from '../utils/backupValidator';
import { generateId, hashToNotificationId, toDateKey } from '../utils/dateUtils';
import { makeHabitRecordId, makeTaskRecordId } from '../utils/taskSchedule';
import { logoutAccount } from '../services/auth/authService';
import type {
  AppDataSnapshot,
  DashboardWidgetsConfig,
  FocusSession,
  GardenProgress,
  Goal,
  Habit,
  HabitRecord,
  JournalEntry,
  Milestone,
  PendingMutation,
  Reminder,
  Resource,
  SyncStatus,
  Task,
  TaskRecord,
  UserProfile,
  UserSettings,
} from '../types';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

const DEFAULT_WIDGETS: DashboardWidgetsConfig = {
  showHabits: true,
  showTasks: true,
  showReminders: true,
  showWeeklyChart: true,
  showStreaks: true,
  showGoals: true,
  showGarden: true,
  showReflection: true,
};

function createDefaultSettings(userId: string): UserSettings {
  return {
    id: 'preferences',
    userId,
    accentTheme: 'meadow',
    weekStartsOn: 0,
    notificationsEnabled: true,
    focusDefaults: {
      pomodoroMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
    },
    dashboardWidgets: { ...DEFAULT_WIDGETS },
    updatedAt: new Date().toISOString(),
  };
}

interface AppContextValue {
  // Auth & Session
  authReady: boolean;
  firebaseUser: User | null;
  isDemoMode: boolean;
  isAuthenticated: boolean;
  isEmailUnverified: boolean;
  activeUserId: string | null;
  enterDemoMode: (withSampleData?: boolean) => Promise<void>;
  exitSession: () => Promise<void>;

  // Sync & Status
  syncStatus: SyncStatus;
  loadingData: boolean;
  toasts: ToastMessage[];
  pushToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  syncNow: () => Promise<void>;

  // Domain Data
  profile: UserProfile | null;
  habits: Habit[];
  habitRecords: HabitRecord[];
  tasks: Task[];
  taskRecords: TaskRecord[];
  goals: Goal[];
  milestones: Milestone[];
  resources: Resource[];
  journalEntries: JournalEntry[];
  reminders: Reminder[];
  focusSessions: FocusSession[];
  gardenProgress: GardenProgress;
  settings: UserSettings;

  // Profile & Settings
  updateUserProfile: (patch: Partial<Pick<UserProfile, 'displayName' | 'bio' | 'timezone'>>) => Promise<void>;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;

  // Habits
  saveHabit: (habit: Omit<Habit, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  logHabitProgress: (habit: Habit, dateKey: string, value: number, completed: boolean, note?: string) => Promise<void>;

  // Weekly Tasks
  saveTask: (task: Omit<Task, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  toggleTaskCompletion: (task: Task, dateKey: string, completed?: boolean) => Promise<void>;

  // Goals & Milestones
  saveGoal: (goal: Omit<Goal, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<string>;
  deleteGoal: (goalId: string) => Promise<void>;
  saveMilestone: (milestone: Omit<Milestone, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  toggleMilestone: (milestone: Milestone) => Promise<void>;
  deleteMilestone: (milestoneId: string) => Promise<void>;

  // Resources
  saveResource: (resource: Omit<Resource, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteResource: (resourceId: string) => Promise<void>;

  // Journal
  saveJournalEntry: (entry: Omit<JournalEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteJournalEntry: (entryId: string) => Promise<void>;

  // Reminders
  saveReminder: (reminder: Omit<Reminder, 'id' | 'userId' | 'notificationId' | 'createdAt' | 'updatedAt'> & { id?: string; notificationId?: number }) => Promise<void>;
  deleteReminder: (reminder: Reminder) => Promise<void>;
  snoozeReminder: (reminder: Reminder, minutes: number) => Promise<void>;

  // Focus Sessions
  recordFocusSession: (session: Omit<FocusSession, 'id' | 'userId'>) => Promise<void>;

  // Garden Interactions
  setActiveGardenArea: (areaId: string) => Promise<void>;
  toggleDecorationPlacement: (decorationId: string) => Promise<void>;

  // Backup & Sample Data
  getExportSnapshot: () => AppDataSnapshot;
  restoreFromBackup: (snapshot: AppDataSnapshot) => Promise<{ added: number; updated: number; skipped: number }>;
  loadSampleDataIntoWorkspace: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingQueue, setPendingQueue] = useState<PendingMutation[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Domain state
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitRecords, setHabitRecords] = useState<HabitRecord[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskRecords, setTaskRecords] = useState<TaskRecord[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [gardenProgress, setGardenProgress] = useState<GardenProgress>(() =>
    createInitialGardenProgress('local_demo')
  );
  const [settings, setSettings] = useState<UserSettings>(() =>
    createDefaultSettings('local_demo')
  );

  const activeUserId = isDemoMode ? 'local_demo' : firebaseUser?.uid ?? null;
  const isAuthenticated = Boolean(activeUserId);
  const isEmailUnverified = Boolean(
    !isDemoMode && firebaseUser && !firebaseUser.emailVerified
  );
  const canWriteCloud = Boolean(
    !isDemoMode && firebaseUser && firebaseUser.emailVerified && isOnline
  );

  const scopeKey = activeUserId || 'guest';

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'info') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Apply light-theme accent attribute on root
  useEffect(() => {
    document.documentElement.setAttribute('data-accent', settings.accentTheme || 'meadow');
  }, [settings.accentTheme]);

  // Monitor browser online/offline state
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setSyncError(null);
      pushToast('Back online', 'Synchronising any queued changes.', 'success');
    };
    const handleOffline = () => {
      setIsOnline(false);
      pushToast('Offline mode active', 'Changes will be saved locally and synced on reconnect.', 'warning');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [pushToast]);

  const applySnapshotToState = useCallback((snap: AppDataSnapshot, uid: string) => {
    setProfile(snap.profile);
    setHabits(snap.habits || []);
    setHabitRecords(snap.habitRecords || []);
    setTasks(snap.tasks || []);
    setTaskRecords(snap.taskRecords || []);
    setGoals(snap.goals || []);
    setMilestones(snap.milestones || []);
    setResources(snap.resources || []);
    setJournalEntries(snap.journalEntries || []);
    setReminders(snap.reminders || []);
    setFocusSessions(snap.focusSessions || []);
    setGardenProgress(snap.gardenProgress || createInitialGardenProgress(uid));
    setSettings(snap.settings || createDefaultSettings(uid));
  }, []);

  const enterDemoMode = useCallback(
    async (withSampleData = true) => {
      setIsDemoMode(true);
      setLoadingData(true);
      const cached = await loadLocalSnapshot('local_demo');
      if (cached) {
        applySnapshotToState(cached, 'local_demo');
      } else if (withSampleData) {
        const sample = buildSampleWorkspace('local_demo', 'Aman');
        applySnapshotToState(sample, 'local_demo');
        await saveLocalSnapshot('local_demo', sample);
      } else {
        const empty: AppDataSnapshot = {
          version: '1.0.0',
          exportedAt: new Date().toISOString(),
          profile: {
            uid: 'local_demo',
            displayName: 'Personal Workspace',
            email: 'local@verdant.app',
            bio: 'Offline-first local workspace',
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          habits: [],
          habitRecords: [],
          tasks: [],
          taskRecords: [],
          goals: [],
          milestones: [],
          resources: [],
          journalEntries: [],
          reminders: [],
          focusSessions: [],
          gardenProgress: createInitialGardenProgress('local_demo'),
          settings: createDefaultSettings('local_demo'),
        };
        applySnapshotToState(empty, 'local_demo');
        await saveLocalSnapshot('local_demo', empty);
      }
      setLoadingData(false);
    },
    [applySnapshotToState]
  );

  // Firebase Auth listener + ?autostart=1 support for direct demo/verification entry
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shouldAutostart = params.get('autostart') === '1';

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setIsDemoMode(false);
      } else if (shouldAutostart) {
        await enterDemoMode(true);
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, [enterDemoMode]);

  // Persist local snapshot whenever domain data changes (debounced)
  const snapshotRef = useRef<AppDataSnapshot | null>(null);
  const currentSnapshot = useMemo<AppDataSnapshot>(
    () => ({
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      profile,
      habits,
      habitRecords,
      tasks,
      taskRecords,
      goals,
      milestones,
      resources,
      journalEntries,
      reminders,
      focusSessions,
      gardenProgress,
      settings,
    }),
    [
      profile,
      habits,
      habitRecords,
      tasks,
      taskRecords,
      goals,
      milestones,
      resources,
      journalEntries,
      reminders,
      focusSessions,
      gardenProgress,
      settings,
    ]
  );
  snapshotRef.current = currentSnapshot;

  useEffect(() => {
    if (!activeUserId) return;
    const timer = window.setTimeout(() => {
      saveLocalSnapshot(activeUserId, currentSnapshot);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [activeUserId, currentSnapshot]);

  // Queue mutation for offline cloud accounts and replay when online
  const enqueueMutation = useCallback(
    async (mutation: PendingMutation) => {
      setPendingQueue((prev) => {
        // Coalesce multiple edits to the same document so queue stays compact
        const filtered = prev.filter(
          (m) => !(m.collection === mutation.collection && m.docId === mutation.docId)
        );
        const next = [...filtered, mutation];
        savePendingMutations(scopeKey, next);
        return next;
      });
    },
    [scopeKey]
  );

  const persistDoc = useCallback(
    async (subcollection: UserSubcollectionName, docId: string, payload: Record<string, unknown>) => {
      if (isDemoMode || !firebaseUser) return;

      if (!canWriteCloud) {
        await enqueueMutation({
          id: generateId('mut'),
          collection: subcollection,
          docId,
          action: 'set',
          payload,
          timestamp: new Date().toISOString(),
        });
        return;
      }

      try {
        await writeSubcollectionDoc(firebaseUser.uid, subcollection, docId, payload);
        setLastSyncedAt(new Date().toISOString());
        setSyncError(null);
      } catch (err) {
        const msg = getFriendlyErrorMessage(err);
        setSyncError(msg);
        await enqueueMutation({
          id: generateId('mut'),
          collection: subcollection,
          docId,
          action: 'set',
          payload,
          timestamp: new Date().toISOString(),
        });
        pushToast('Saved locally', msg, 'warning');
      }
    },
    [isDemoMode, firebaseUser, canWriteCloud, enqueueMutation, pushToast]
  );

  const removeDoc = useCallback(
    async (subcollection: UserSubcollectionName, docId: string) => {
      if (isDemoMode || !firebaseUser) return;

      if (!canWriteCloud) {
        await enqueueMutation({
          id: generateId('mut'),
          collection: subcollection,
          docId,
          action: 'delete',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      try {
        await deleteSubcollectionDoc(firebaseUser.uid, subcollection, docId);
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        const msg = getFriendlyErrorMessage(err);
        setSyncError(msg);
        await enqueueMutation({
          id: generateId('mut'),
          collection: subcollection,
          docId,
          action: 'delete',
          timestamp: new Date().toISOString(),
        });
        pushToast('Queued delete locally', msg, 'warning');
      }
    },
    [isDemoMode, firebaseUser, canWriteCloud, enqueueMutation, pushToast]
  );

  const syncNow = useCallback(async () => {
    if (isDemoMode || !firebaseUser || !firebaseUser.emailVerified || !isOnline) return;
    const queue = await loadPendingMutations(firebaseUser.uid);
    if (queue.length === 0) {
      setLastSyncedAt(new Date().toISOString());
      return;
    }

    const remaining: PendingMutation[] = [];
    for (const item of queue) {
      try {
        if (item.collection === 'users') {
          if (item.payload) await writeUserProfileDoc(firebaseUser.uid, item.payload);
        } else if (item.action === 'set' && item.payload) {
          await writeSubcollectionDoc(
            firebaseUser.uid,
            item.collection as UserSubcollectionName,
            item.docId,
            item.payload
          );
        } else if (item.action === 'delete') {
          await deleteSubcollectionDoc(
            firebaseUser.uid,
            item.collection as UserSubcollectionName,
            item.docId
          );
        }
      } catch {
        remaining.push(item);
      }
    }

    setPendingQueue(remaining);
    await savePendingMutations(firebaseUser.uid, remaining);
    if (remaining.length === 0) {
      setLastSyncedAt(new Date().toISOString());
      setSyncError(null);
    }
  }, [isDemoMode, firebaseUser, isOnline]);

  // Flush offline queue automatically upon reconnect
  useEffect(() => {
    if (canWriteCloud && pendingQueue.length > 0) {
      syncNow();
    }
  }, [canWriteCloud, pendingQueue.length, syncNow]);

  // Real-time Firestore subscriptions when authenticated with Firebase
  useEffect(() => {
    if (!authReady || isDemoMode || !firebaseUser) return;
    const uid = firebaseUser.uid;
    let active = true;

    setLoadingData(true);

    // 1. Hydrate immediately from local offline cache while Firestore connects
    Promise.all([loadLocalSnapshot(uid), loadPendingMutations(uid)]).then(
      ([cached, queued]) => {
        if (!active) return;
        if (cached) {
          applySnapshotToState(cached, uid);
        } else {
          setProfile({
            uid,
            displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Friend',
            email: firebaseUser.email || '',
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          setGardenProgress(createInitialGardenProgress(uid));
          setSettings(createDefaultSettings(uid));
        }
        setPendingQueue(queued);
        setLoadingData(false);
      }
    );

    const onSubError = (err: unknown) => {
      setSyncError(getFriendlyErrorMessage(err));
    };

    const unsubs = [
      subscribeUserDoc<UserProfile>(
        uid,
        (docData) => {
          if (docData) {
            setProfile(docData);
          } else if (firebaseUser.emailVerified) {
            const now = new Date().toISOString();
            const initialProfile: UserProfile = {
              uid,
              displayName:
                firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Friend',
              email: firebaseUser.email || '',
              bio: '',
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
              createdAt: now,
              updatedAt: now,
            };
            setProfile(initialProfile);
            writeUserProfileDoc(uid, initialProfile as unknown as Record<string, unknown>).catch(
              () => {}
            );
          }
          setLastSyncedAt(new Date().toISOString());
        },
        onSubError
      ),
      subscribeSubcollection<Habit>(uid, 'habits', 100, setHabits, onSubError),
      subscribeSubcollection<HabitRecord>(uid, 'habitRecords', 1000, setHabitRecords, onSubError),
      subscribeSubcollection<Task>(uid, 'tasks', 200, setTasks, onSubError),
      subscribeSubcollection<TaskRecord>(uid, 'taskRecords', 1000, setTaskRecords, onSubError),
      subscribeSubcollection<Goal>(uid, 'goals', 100, setGoals, onSubError),
      subscribeSubcollection<Milestone>(uid, 'milestones', 300, setMilestones, onSubError),
      subscribeSubcollection<Resource>(uid, 'resources', 300, setResources, onSubError),
      subscribeSubcollection<JournalEntry>(uid, 'journalEntries', 300, setJournalEntries, onSubError),
      subscribeSubcollection<Reminder>(uid, 'reminders', 100, setReminders, onSubError),
      subscribeSubcollection<FocusSession>(uid, 'focusSessions', 400, setFocusSessions, onSubError),
      subscribeSubcollection<GardenProgress>(
        uid,
        'gardenProgress',
        5,
        (docs) => {
          if (docs[0]) setGardenProgress(docs[0]);
        },
        onSubError
      ),
      subscribeSubcollection<UserSettings>(
        uid,
        'settings',
        5,
        (docs) => {
          if (docs[0]) setSettings(docs[0]);
        },
        onSubError
      ),
    ];

    return () => {
      active = false;
      unsubs.forEach((u) => u());
    };
  }, [authReady, isDemoMode, firebaseUser, applySnapshotToState]);

  // Schedule active reminders on load/change
  useEffect(() => {
    if (!settings.notificationsEnabled) return;
    reminders.forEach((r) => {
      if (r.enabled) {
        scheduleReminderNotification(r).catch(() => {});
      }
    });
  }, [reminders, settings.notificationsEnabled]);

  // Helper: award garden points cleanly when eligible work is completed
  const grantGardenPoints = useCallback(
    async (activityKey: string, points: number, dateKey: string = toDateKey()) => {
      if (!activeUserId) return;
      const result = awardGardenPoints(gardenProgress, activityKey, points, dateKey);
      if (result.pointsAwarded > 0) {
        setGardenProgress(result.garden);
        await persistDoc(
          'gardenProgress',
          result.garden.id,
          result.garden as unknown as Record<string, unknown>
        );
        if (result.newlyUnlocked.length > 0) {
          pushToast(
            'Garden Unlocked',
            `+${result.pointsAwarded} growth pts · Unlocked ${result.newlyUnlocked.join(', ')}`,
            'success'
          );
        }
      }
    },
    [activeUserId, gardenProgress, persistDoc, pushToast]
  );

  // ---------------- CRUD HANDLERS ----------------

  const updateUserProfile = useCallback(
    async (patch: Partial<Pick<UserProfile, 'displayName' | 'bio' | 'timezone'>>) => {
      if (!activeUserId) return;
      const now = new Date().toISOString();
      const next: UserProfile = {
        uid: activeUserId,
        displayName: patch.displayName ?? profile?.displayName ?? 'Friend',
        email: profile?.email ?? firebaseUser?.email ?? 'local@verdant.app',
        bio: patch.bio ?? profile?.bio ?? '',
        timezone:
          patch.timezone ??
          profile?.timezone ??
          Intl.DateTimeFormat().resolvedOptions().timeZone,
        createdAt: profile?.createdAt ?? now,
        updatedAt: now,
      };
      setProfile(next);
      if (!isDemoMode && firebaseUser) {
        if (canWriteCloud) {
          await writeUserProfileDoc(firebaseUser.uid, next as unknown as Record<string, unknown>);
        } else {
          await enqueueMutation({
            id: generateId('mut'),
            collection: 'users',
            docId: firebaseUser.uid,
            action: 'set',
            payload: next as unknown as Record<string, unknown>,
            timestamp: now,
          });
        }
      }
      pushToast('Profile saved', undefined, 'success');
    },
    [activeUserId, profile, firebaseUser, isDemoMode, canWriteCloud, enqueueMutation, pushToast]
  );

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      if (!activeUserId) return;
      const next: UserSettings = {
        ...settings,
        ...patch,
        id: 'preferences',
        userId: activeUserId,
        dashboardWidgets: patch.dashboardWidgets
          ? { ...settings.dashboardWidgets, ...patch.dashboardWidgets }
          : settings.dashboardWidgets,
        focusDefaults: patch.focusDefaults
          ? { ...settings.focusDefaults, ...patch.focusDefaults }
          : settings.focusDefaults,
        updatedAt: new Date().toISOString(),
      };
      setSettings(next);
      await persistDoc('settings', 'preferences', next as unknown as Record<string, unknown>);
    },
    [activeUserId, settings, persistDoc]
  );

  const saveHabit = useCallback(
    async (input: Omit<Habit, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      if (!activeUserId) return;
      const now = new Date().toISOString();
      const existing = input.id ? habits.find((h) => h.id === input.id) : undefined;
      const id = existing?.id || generateId('habit');
      const next: Habit = {
        ...input,
        id,
        userId: activeUserId,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setHabits((prev) =>
        existing ? prev.map((h) => (h.id === id ? next : h)) : [next, ...prev]
      );
      await persistDoc('habits', id, next as unknown as Record<string, unknown>);
      pushToast(existing ? 'Habit updated' : 'Habit created', next.name, 'success');
    },
    [activeUserId, habits, persistDoc, pushToast]
  );

  const deleteHabit = useCallback(
    async (habitId: string) => {
      setHabits((prev) => prev.filter((h) => h.id !== habitId));
      await removeDoc('habits', habitId);
      pushToast('Habit deleted', 'Historical records remain preserved in backup.', 'info');
    },
    [removeDoc, pushToast]
  );

  const logHabitProgress = useCallback(
    async (habit: Habit, dateKey: string, value: number, completed: boolean, note?: string) => {
      if (!activeUserId) return;
      const id = makeHabitRecordId(habit.id, dateKey);
      const record: HabitRecord = {
        id,
        userId: activeUserId,
        habitId: habit.id,
        date: dateKey,
        completed,
        value: Math.max(0, value),
        note: note ?? '',
        updatedAt: new Date().toISOString(),
      };
      setHabitRecords((prev) => {
        const exists = prev.some((r) => r.id === id);
        return exists ? prev.map((r) => (r.id === id ? record : r)) : [...prev, record];
      });
      await persistDoc('habitRecords', id, record as unknown as Record<string, unknown>);

      if (completed) {
        await grantGardenPoints(`habit:${habit.id}:${dateKey}`, POINTS_PER_HABIT, dateKey);
      }
    },
    [activeUserId, persistDoc, grantGardenPoints]
  );

  const saveTask = useCallback(
    async (input: Omit<Task, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      if (!activeUserId) return;
      const now = new Date().toISOString();
      const existing = input.id ? tasks.find((t) => t.id === input.id) : undefined;
      const id = existing?.id || generateId('task');
      const next: Task = {
        ...input,
        id,
        userId: activeUserId,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setTasks((prev) =>
        existing ? prev.map((t) => (t.id === id ? next : t)) : [next, ...prev]
      );
      await persistDoc('tasks', id, next as unknown as Record<string, unknown>);
      pushToast(existing ? 'Task updated' : 'Task added', next.title, 'success');
    },
    [activeUserId, tasks, persistDoc, pushToast]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      await removeDoc('tasks', taskId);
      pushToast('Task removed', undefined, 'info');
    },
    [removeDoc, pushToast]
  );

  const toggleTaskCompletion = useCallback(
    async (task: Task, dateKey: string, forcedState?: boolean) => {
      if (!activeUserId) return;
      const id = makeTaskRecordId(task.id, dateKey);
      const prevRec = taskRecords.find((r) => r.id === id);
      const completed = forcedState !== undefined ? forcedState : !(prevRec?.completed ?? false);
      const record: TaskRecord = {
        id,
        userId: activeUserId,
        taskId: task.id,
        date: dateKey,
        completed,
        note: prevRec?.note || '',
        updatedAt: new Date().toISOString(),
      };
      setTaskRecords((prev) => {
        const exists = prev.some((r) => r.id === id);
        return exists ? prev.map((r) => (r.id === id ? record : r)) : [...prev, record];
      });
      await persistDoc('taskRecords', id, record as unknown as Record<string, unknown>);

      if (completed) {
        await grantGardenPoints(`task:${task.id}:${dateKey}`, POINTS_PER_TASK, dateKey);
      }
    },
    [activeUserId, taskRecords, persistDoc, grantGardenPoints]
  );

  const saveGoal = useCallback(
    async (input: Omit<Goal, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      if (!activeUserId) return '';
      const now = new Date().toISOString();
      const existing = input.id ? goals.find((g) => g.id === input.id) : undefined;
      const id = existing?.id || generateId('goal');
      const next: Goal = {
        ...input,
        id,
        userId: activeUserId,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setGoals((prev) =>
        existing ? prev.map((g) => (g.id === id ? next : g)) : [next, ...prev]
      );
      await persistDoc('goals', id, next as unknown as Record<string, unknown>);
      pushToast(existing ? 'Goal updated' : 'Goal created', next.title, 'success');
      return id;
    },
    [activeUserId, goals, persistDoc, pushToast]
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      setGoals((prev) => prev.filter((g) => g.id !== goalId));
      const linkedMs = milestones.filter((m) => m.goalId === goalId);
      setMilestones((prev) => prev.filter((m) => m.goalId !== goalId));
      await removeDoc('goals', goalId);
      for (const ms of linkedMs) {
        await removeDoc('milestones', ms.id);
      }
      pushToast('Goal deleted', undefined, 'info');
    },
    [milestones, removeDoc, pushToast]
  );

  const saveMilestone = useCallback(
    async (
      input: Omit<Milestone, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }
    ) => {
      if (!activeUserId) return;
      const now = new Date().toISOString();
      const existing = input.id ? milestones.find((m) => m.id === input.id) : undefined;
      const id = existing?.id || generateId('ms');
      const next: Milestone = {
        ...input,
        id,
        userId: activeUserId,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setMilestones((prev) =>
        existing ? prev.map((m) => (m.id === id ? next : m)) : [...prev, next]
      );
      await persistDoc('milestones', id, next as unknown as Record<string, unknown>);
    },
    [activeUserId, milestones, persistDoc]
  );

  const toggleMilestone = useCallback(
    async (milestone: Milestone) => {
      const completed = !milestone.completed;
      const next: Milestone = {
        ...milestone,
        completed,
        completedAt: completed ? new Date().toISOString() : null,
        updatedAt: new Date().toISOString(),
      };
      setMilestones((prev) => prev.map((m) => (m.id === next.id ? next : m)));
      await persistDoc('milestones', next.id, next as unknown as Record<string, unknown>);
      if (completed) {
        await grantGardenPoints(`milestone:${next.id}`, POINTS_PER_MILESTONE, toDateKey());
      }
    },
    [persistDoc, grantGardenPoints]
  );

  const deleteMilestone = useCallback(
    async (milestoneId: string) => {
      setMilestones((prev) => prev.filter((m) => m.id !== milestoneId));
      await removeDoc('milestones', milestoneId);
    },
    [removeDoc]
  );

  const saveResource = useCallback(
    async (
      input: Omit<Resource, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }
    ) => {
      if (!activeUserId) return;
      const now = new Date().toISOString();
      const existing = input.id ? resources.find((r) => r.id === input.id) : undefined;
      const id = existing?.id || generateId('res');
      const next: Resource = {
        ...input,
        id,
        userId: activeUserId,
        tags: input.tags.slice(0, 15),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setResources((prev) =>
        existing ? prev.map((r) => (r.id === id ? next : r)) : [next, ...prev]
      );
      await persistDoc('resources', id, next as unknown as Record<string, unknown>);
      pushToast(existing ? 'Resource updated' : 'Resource saved', next.title, 'success');
    },
    [activeUserId, resources, persistDoc, pushToast]
  );

  const deleteResource = useCallback(
    async (resourceId: string) => {
      setResources((prev) => prev.filter((r) => r.id !== resourceId));
      await removeDoc('resources', resourceId);
      pushToast('Resource deleted', undefined, 'info');
    },
    [removeDoc, pushToast]
  );

  const saveJournalEntry = useCallback(
    async (
      input: Omit<JournalEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }
    ) => {
      if (!activeUserId) return;
      const now = new Date().toISOString();
      const existing = input.id ? journalEntries.find((j) => j.id === input.id) : undefined;
      const id = existing?.id || generateId('journal');
      const next: JournalEntry = {
        ...input,
        id,
        userId: activeUserId,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setJournalEntries((prev) =>
        existing ? prev.map((j) => (j.id === id ? next : j)) : [next, ...prev]
      );
      await persistDoc('journalEntries', id, next as unknown as Record<string, unknown>);
      pushToast(existing ? 'Journal entry updated' : 'Reflection saved', next.title, 'success');
    },
    [activeUserId, journalEntries, persistDoc, pushToast]
  );

  const deleteJournalEntry = useCallback(
    async (entryId: string) => {
      setJournalEntries((prev) => prev.filter((j) => j.id !== entryId));
      await removeDoc('journalEntries', entryId);
      pushToast('Journal entry deleted', undefined, 'info');
    },
    [removeDoc, pushToast]
  );

  const saveReminder = useCallback(
    async (
      input: Omit<Reminder, 'id' | 'userId' | 'notificationId' | 'createdAt' | 'updatedAt'> & {
        id?: string;
        notificationId?: number;
      }
    ) => {
      if (!activeUserId) return;
      const now = new Date().toISOString();
      const existing = input.id ? reminders.find((r) => r.id === input.id) : undefined;
      const id = existing?.id || generateId('rem');
      const next: Reminder = {
        ...input,
        id,
        userId: activeUserId,
        notificationId: existing?.notificationId || hashToNotificationId(id),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      setReminders((prev) =>
        existing ? prev.map((r) => (r.id === id ? next : r)) : [next, ...prev]
      );
      await persistDoc('reminders', id, next as unknown as Record<string, unknown>);

      if (next.enabled && settings.notificationsEnabled) {
        await scheduleReminderNotification(next);
      } else {
        await cancelScheduledReminder(next);
      }
      pushToast(existing ? 'Reminder updated' : 'Reminder scheduled', next.title, 'success');
    },
    [activeUserId, reminders, settings.notificationsEnabled, persistDoc, pushToast]
  );

  const deleteReminder = useCallback(
    async (reminder: Reminder) => {
      setReminders((prev) => prev.filter((r) => r.id !== reminder.id));
      await cancelScheduledReminder(reminder);
      await removeDoc('reminders', reminder.id);
      pushToast('Reminder deleted', 'Scheduled notification cancelled.', 'info');
    },
    [removeDoc, pushToast]
  );

  const snoozeReminder = useCallback(
    async (reminder: Reminder, minutes: number) => {
      const snoozedUntil = new Date(Date.now() + minutes * 60_000).toISOString();
      const next: Reminder = {
        ...reminder,
        enabled: true,
        snoozedUntil,
        updatedAt: new Date().toISOString(),
      };
      setReminders((prev) => prev.map((r) => (r.id === next.id ? next : r)));
      await persistDoc('reminders', next.id, next as unknown as Record<string, unknown>);
      await scheduleReminderNotification(next);
      pushToast('Reminder snoozed', `Rescheduled for +${minutes} minutes.`, 'info');
    },
    [persistDoc, pushToast]
  );

  const recordFocusSession = useCallback(
    async (input: Omit<FocusSession, 'id' | 'userId'>) => {
      if (!activeUserId) return;
      const id = generateId('focus');
      const next: FocusSession = {
        ...input,
        id,
        userId: activeUserId,
      };
      setFocusSessions((prev) => [next, ...prev]);
      await persistDoc('focusSessions', id, next as unknown as Record<string, unknown>);

      if (next.completed && (next.mode === 'pomodoro' || next.mode === 'custom')) {
        await grantGardenPoints(`focus:${id}`, POINTS_PER_FOCUS_SESSION, next.date);
      }
      pushToast(
        'Focus session recorded',
        `${next.actualMinutes} minutes logged.`,
        'success'
      );
    },
    [activeUserId, persistDoc, grantGardenPoints, pushToast]
  );

  const setActiveGardenArea = useCallback(
    async (areaId: string) => {
      if (!gardenProgress.unlockedAreaIds.includes(areaId)) return;
      const next: GardenProgress = {
        ...gardenProgress,
        activeAreaId: areaId,
        updatedAt: new Date().toISOString(),
      };
      setGardenProgress(next);
      await persistDoc('gardenProgress', next.id, next as unknown as Record<string, unknown>);
    },
    [gardenProgress, persistDoc]
  );

  const toggleDecorationPlacement = useCallback(
    async (decorationId: string) => {
      if (!gardenProgress.unlockedDecorationIds.includes(decorationId)) return;
      const exists = gardenProgress.placedDecorations.includes(decorationId);
      const placedDecorations = exists
        ? gardenProgress.placedDecorations.filter((d) => d !== decorationId)
        : [...gardenProgress.placedDecorations, decorationId];
      const next: GardenProgress = {
        ...gardenProgress,
        placedDecorations,
        updatedAt: new Date().toISOString(),
      };
      setGardenProgress(next);
      await persistDoc('gardenProgress', next.id, next as unknown as Record<string, unknown>);
    },
    [gardenProgress, persistDoc]
  );

  const getExportSnapshot = useCallback((): AppDataSnapshot => {
    return {
      ...snapshotRef.current!,
      exportedAt: new Date().toISOString(),
    };
  }, []);

  const restoreFromBackup = useCallback(
    async (backup: AppDataSnapshot) => {
      if (!activeUserId) return { added: 0, updated: 0, skipped: 0 };

      const mHabits = mergeByIdKeepingNewest(habits, backup.habits, activeUserId);
      const mHabitRecs = mergeByIdKeepingNewest(habitRecords, backup.habitRecords, activeUserId);
      const mTasks = mergeByIdKeepingNewest(tasks, backup.tasks, activeUserId);
      const mTaskRecs = mergeByIdKeepingNewest(taskRecords, backup.taskRecords, activeUserId);
      const mGoals = mergeByIdKeepingNewest(goals, backup.goals, activeUserId);
      const mMilestones = mergeByIdKeepingNewest(milestones, backup.milestones, activeUserId);
      const mResources = mergeByIdKeepingNewest(resources, backup.resources, activeUserId);
      const mJournals = mergeByIdKeepingNewest(journalEntries, backup.journalEntries, activeUserId);
      const mReminders = mergeByIdKeepingNewest(reminders, backup.reminders, activeUserId);
      const mFocus = mergeByIdKeepingNewest(
        focusSessions.map((f) => ({ ...f, updatedAt: f.endedAt })),
        backup.focusSessions.map((f) => ({ ...f, updatedAt: f.endedAt })),
        activeUserId
      );

      setHabits(mHabits.merged);
      setHabitRecords(mHabitRecs.merged);
      setTasks(mTasks.merged);
      setTaskRecords(mTaskRecs.merged);
      setGoals(mGoals.merged);
      setMilestones(mMilestones.merged);
      setResources(mResources.merged);
      setJournalEntries(mJournals.merged);
      setReminders(mReminders.merged);
      setFocusSessions(
        mFocus.merged.map(({ updatedAt: _u, ...rest }) => rest as FocusSession)
      );

      if (backup.gardenProgress && backup.gardenProgress.totalPoints > gardenProgress.totalPoints) {
        const mergedGarden: GardenProgress = {
          ...backup.gardenProgress,
          id: 'main',
          userId: activeUserId,
          updatedAt: new Date().toISOString(),
        };
        setGardenProgress(mergedGarden);
        await persistDoc('gardenProgress', 'main', mergedGarden as unknown as Record<string, unknown>);
      }

      // Persist restored records to cloud when authenticated
      const syncCollection = async (sub: UserSubcollectionName, list: { id: string }[]) => {
        for (const item of list) {
          await persistDoc(sub, item.id, item as unknown as Record<string, unknown>);
        }
      };

      await syncCollection('habits', mHabits.merged);
      await syncCollection('habitRecords', mHabitRecs.merged);
      await syncCollection('tasks', mTasks.merged);
      await syncCollection('taskRecords', mTaskRecs.merged);
      await syncCollection('goals', mGoals.merged);
      await syncCollection('milestones', mMilestones.merged);
      await syncCollection('resources', mResources.merged);
      await syncCollection('journalEntries', mJournals.merged);
      await syncCollection('reminders', mReminders.merged);

      const added =
        mHabits.addedCount +
        mHabitRecs.addedCount +
        mTasks.addedCount +
        mTaskRecs.addedCount +
        mGoals.addedCount +
        mMilestones.addedCount +
        mResources.addedCount +
        mJournals.addedCount +
        mReminders.addedCount +
        mFocus.addedCount;
      const updated =
        mHabits.updatedCount +
        mHabitRecs.updatedCount +
        mTasks.updatedCount +
        mTaskRecs.updatedCount +
        mGoals.updatedCount +
        mMilestones.updatedCount +
        mResources.updatedCount +
        mJournals.updatedCount +
        mReminders.updatedCount +
        mFocus.updatedCount;
      const skipped =
        mHabits.skippedCount +
        mHabitRecs.skippedCount +
        mTasks.skippedCount +
        mTaskRecs.skippedCount +
        mGoals.skippedCount +
        mMilestones.skippedCount +
        mResources.skippedCount +
        mJournals.skippedCount +
        mReminders.skippedCount +
        mFocus.skippedCount;

      pushToast(
        'Backup restored safely',
        `Added ${added} · Updated ${updated} · Skipped ${skipped} duplicate/older items`,
        'success'
      );
      return { added, updated, skipped };
    },
    [
      activeUserId,
      habits,
      habitRecords,
      tasks,
      taskRecords,
      goals,
      milestones,
      resources,
      journalEntries,
      reminders,
      focusSessions,
      gardenProgress,
      persistDoc,
      pushToast,
    ]
  );

  const loadSampleDataIntoWorkspace = useCallback(async () => {
    if (!activeUserId) return;
    const sample = buildSampleWorkspace(activeUserId, profile?.displayName || 'Aman');
    await restoreFromBackup(sample);
  }, [activeUserId, profile?.displayName, restoreFromBackup]);

  const exitSession = useCallback(async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
    } else {
      await logoutAccount();
    }
    setHabits([]);
    setHabitRecords([]);
    setTasks([]);
    setTaskRecords([]);
    setGoals([]);
    setMilestones([]);
    setResources([]);
    setJournalEntries([]);
    setReminders([]);
    setFocusSessions([]);
    setProfile(null);
  }, [isDemoMode]);

  const syncStatus = useMemo<SyncStatus>(
    () => ({
      isOnline,
      mode: isDemoMode ? 'local_demo' : 'cloud',
      pendingWrites: pendingQueue.length,
      lastSyncedAt,
      error: syncError,
    }),
    [isOnline, isDemoMode, pendingQueue.length, lastSyncedAt, syncError]
  );

  return (
    <AppContext.Provider
      value={{
        authReady,
        firebaseUser,
        isDemoMode,
        isAuthenticated,
        isEmailUnverified,
        activeUserId,
        enterDemoMode,
        exitSession,
        syncStatus,
        loadingData,
        toasts,
        pushToast,
        dismissToast,
        syncNow,
        profile,
        habits,
        habitRecords,
        tasks,
        taskRecords,
        goals,
        milestones,
        resources,
        journalEntries,
        reminders,
        focusSessions,
        gardenProgress,
        settings,
        updateUserProfile,
        updateSettings,
        saveHabit,
        deleteHabit,
        logHabitProgress,
        saveTask,
        deleteTask,
        toggleTaskCompletion,
        saveGoal,
        deleteGoal,
        saveMilestone,
        toggleMilestone,
        deleteMilestone,
        saveResource,
        deleteResource,
        saveJournalEntry,
        deleteJournalEntry,
        saveReminder,
        deleteReminder,
        snoozeReminder,
        recordFocusSession,
        setActiveGardenArea,
        toggleDecorationPlacement,
        getExportSnapshot,
        restoreFromBackup,
        loadSampleDataIntoWorkspace,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
