export type RouteKey =
  | 'dashboard'
  | 'habits'
  | 'tasks'
  | 'goals'
  | 'resources'
  | 'analytics'
  | 'focus'
  | 'journal'
  | 'garden'
  | 'settings';

export type HabitTrackingType = 'boolean' | 'quantity' | 'duration' | 'weekly_frequency';
export type HabitScheduleType = 'daily' | 'weekdays' | 'weekly_frequency' | 'custom';
export type HabitStatus = 'active' | 'paused' | 'archived';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  bio?: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  description: string;
  category: string;
  trackingType: HabitTrackingType;
  targetValue: number; // 1 for boolean, count for quantity, minutes for duration, times/week for weekly_frequency
  unit: string; // e.g., 'times', 'glasses', 'min', 'days/wk'
  scheduleType: HabitScheduleType;
  scheduledDays: number[]; // 0 = Sun ... 6 = Sat
  customIntervalDays?: number; // For 'custom' schedule: every N days from startDate
  startDate: string; // YYYY-MM-DD
  status: HabitStatus;
  goalId?: string | null;
  reminderTime?: string | null; // HH:mm
  color?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HabitRecord {
  id: string; // deterministic: `${habitId}_${date}`
  userId: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  value: number; // 1 for boolean, actual quantity or minutes
  note?: string;
  updatedAt: string;
}

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskRecurrenceType = 'none' | 'daily' | 'weekdays' | 'weekly';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: string;
  priority: TaskPriority;
  recurrenceType: TaskRecurrenceType;
  recurrenceDays: number[]; // 0 = Sun ... 6 = Sat (used when weekdays/weekly)
  dueDate: string; // YYYY-MM-DD (used for one-time tasks or start date of recurring)
  endDate?: string | null;
  goalId?: string | null;
  reminderTime?: string | null;
  subtasks: Subtask[];
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskRecord {
  id: string; // deterministic: `${taskId}_${date}`
  userId: string;
  taskId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  note?: string;
  updatedAt: string;
}

export type GoalStatus = 'active' | 'completed' | 'paused';

export interface Goal {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: string;
  targetDate: string; // YYYY-MM-DD
  status: GoalStatus;
  progressOverride?: number | null; // Optional manual progress if no milestones/habits yet
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  userId: string;
  goalId: string;
  title: string;
  targetDate?: string | null;
  completed: boolean;
  completedAt?: string | null;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export type ResourceType = 'website' | 'youtube' | 'article' | 'course' | 'pdf_reference';

export interface Resource {
  id: string;
  userId: string;
  title: string;
  url: string;
  type: ResourceType;
  description: string;
  category: string;
  collection: string;
  tags: string[];
  isFavorite: boolean;
  linkedGoalId?: string | null;
  linkedHabitId?: string | null;
  linkedTaskId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type MoodType = 'calm' | 'focused' | 'energized' | 'reflective' | 'tired';

export interface JournalEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  title: string;
  content: string;
  reflectionPrompt?: string;
  mood?: MoodType;
  linkedGoalId?: string | null;
  linkedHabitId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ReminderRecurrence = 'once' | 'daily' | 'weekdays';

export interface Reminder {
  id: string;
  userId: string;
  title: string;
  message: string;
  time: string; // HH:mm
  date?: string | null; // YYYY-MM-DD for 'once'
  recurrence: ReminderRecurrence;
  weekdays: number[]; // 0-6
  enabled: boolean;
  snoozedUntil?: string | null; // ISO timestamp
  linkedHabitId?: string | null;
  linkedTaskId?: string | null;
  notificationId: number; // deterministic positive int for Capacitor Local Notifications
  createdAt: string;
  updatedAt: string;
}

export type FocusModeType = 'pomodoro' | 'custom' | 'short_break' | 'long_break';

export interface FocusSession {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  mode: FocusModeType;
  plannedMinutes: number;
  actualMinutes: number;
  completed: boolean;
  startedAt: string;
  endedAt: string;
  linkedHabitId?: string | null;
  linkedGoalId?: string | null;
  note?: string;
}

export interface GardenProgress {
  id: string; // 'main'
  userId: string;
  totalPoints: number;
  unlockedPlantIds: string[];
  unlockedDecorationIds: string[];
  unlockedAreaIds: string[];
  unlockedAchievementIds: string[];
  placedDecorations: string[];
  activeAreaId: string;
  /** Tracks which deterministic activity keys already awarded points so repeated toggles can't farm points */
  awardedKeys: string[];
  /** Daily points earned map YYYY-MM-DD -> points (enforces daily fair-play cap) */
  dailyPointsMap: Record<string, number>;
  updatedAt: string;
}

export interface DashboardWidgetsConfig {
  showHabits: boolean;
  showTasks: boolean;
  showReminders: boolean;
  showWeeklyChart: boolean;
  showStreaks: boolean;
  showGoals: boolean;
  showGarden: boolean;
  showReflection: boolean;
}

export interface UserSettings {
  id: string; // 'preferences'
  userId: string;
  accentTheme: 'meadow' | 'terracotta' | 'eucalyptus';
  weekStartsOn: 0 | 1; // 0 = Sunday (default for weekly grid)
  notificationsEnabled: boolean;
  focusDefaults: {
    pomodoroMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
  };
  dashboardWidgets: DashboardWidgetsConfig;
  updatedAt: string;
}

export interface AppDataSnapshot {
  version: string;
  exportedAt: string;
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
  gardenProgress: GardenProgress | null;
  settings: UserSettings | null;
}

export interface SyncStatus {
  isOnline: boolean;
  mode: 'cloud' | 'local_demo';
  pendingWrites: number;
  lastSyncedAt: string | null;
  error: string | null;
}

export interface PendingMutation {
  id: string;
  collection: string;
  docId: string;
  action: 'set' | 'delete';
  payload?: Record<string, unknown>;
  timestamp: string;
}
