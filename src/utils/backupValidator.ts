import type { AppDataSnapshot } from '../types';

export interface BackupValidationResult {
  valid: boolean;
  errors: string[];
  summary?: {
    habits: number;
    habitRecords: number;
    tasks: number;
    taskRecords: number;
    goals: number;
    milestones: number;
    resources: number;
    journalEntries: number;
    reminders: number;
    focusSessions: number;
  };
  data?: AppDataSnapshot;
}

/** Validates an uploaded JSON backup payload before restoration */
export function validateBackupJson(rawText: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, errors: ['The selected file is not valid JSON.'] };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, errors: ['Backup root must be a JSON object.'] };
  }

  const obj = parsed as Record<string, unknown>;
  const errors: string[] = [];

  if (typeof obj.version !== 'string') {
    errors.push('Missing backup schema version.');
  }

  const requiredArrays = [
    'habits',
    'habitRecords',
    'tasks',
    'taskRecords',
    'goals',
    'milestones',
    'resources',
    'journalEntries',
    'reminders',
    'focusSessions',
  ] as const;

  for (const key of requiredArrays) {
    if (!Array.isArray(obj[key])) {
      errors.push(`Expected "${key}" to be an array.`);
    } else {
      const arr = obj[key] as unknown[];
      for (let i = 0; i < arr.length; i++) {
        const item = arr[i];
        if (!item || typeof item !== 'object' || typeof (item as { id?: unknown }).id !== 'string') {
          errors.push(`Invalid item in "${key}" at index ${i}: missing string id.`);
          break;
        }
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const snapshot = obj as unknown as AppDataSnapshot;

  return {
    valid: true,
    errors: [],
    data: snapshot,
    summary: {
      habits: snapshot.habits.length,
      habitRecords: snapshot.habitRecords.length,
      tasks: snapshot.tasks.length,
      taskRecords: snapshot.taskRecords.length,
      goals: snapshot.goals.length,
      milestones: snapshot.milestones.length,
      resources: snapshot.resources.length,
      journalEntries: snapshot.journalEntries.length,
      reminders: snapshot.reminders.length,
      focusSessions: snapshot.focusSessions.length,
    },
  };
}

/**
 * Merges incoming records into existing records by deterministic ID,
 * keeping the newer `updatedAt` timestamp so accidental duplicate imports
 * never create duplicates or overwrite fresher data with stale backups.
 */
export function mergeByIdKeepingNewest<T extends { id: string; updatedAt?: string }>(
  existing: T[],
  incoming: T[],
  userId: string
): { merged: T[]; addedCount: number; updatedCount: number; skippedCount: number } {
  const map = new Map<string, T>();
  for (const item of existing) {
    map.set(item.id, item);
  }

  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  for (const raw of incoming) {
    const normalized = { ...raw, userId } as T;
    const prev = map.get(normalized.id);
    if (!prev) {
      map.set(normalized.id, normalized);
      addedCount++;
    } else {
      const prevTime = prev.updatedAt ? Date.parse(prev.updatedAt) : 0;
      const nextTime = normalized.updatedAt ? Date.parse(normalized.updatedAt) : 0;
      if (nextTime > prevTime) {
        map.set(normalized.id, normalized);
        updatedCount++;
      } else {
        skippedCount++;
      }
    }
  }

  return {
    merged: Array.from(map.values()),
    addedCount,
    updatedCount,
    skippedCount,
  };
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvString(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return lines.join('\n');
}

export function buildActivityHistoryCsv(snapshot: AppDataSnapshot): string {
  const habitNameById = new Map(snapshot.habits.map((h) => [h.id, h.name]));
  const habitCatById = new Map(snapshot.habits.map((h) => [h.id, h.category]));
  const taskTitleById = new Map(snapshot.tasks.map((t) => [t.id, t.title]));
  const taskCatById = new Map(snapshot.tasks.map((t) => [t.id, t.category]));

  const headers = ['Date', 'Type', 'Name', 'Category', 'Completed', 'Value', 'Note'];
  const rows: unknown[][] = [];

  for (const hr of snapshot.habitRecords) {
    rows.push([
      hr.date,
      'Habit',
      habitNameById.get(hr.habitId) || hr.habitId,
      habitCatById.get(hr.habitId) || '',
      hr.completed ? 'Yes' : 'No',
      hr.value,
      hr.note || '',
    ]);
  }

  for (const tr of snapshot.taskRecords) {
    rows.push([
      tr.date,
      'Task',
      taskTitleById.get(tr.taskId) || tr.taskId,
      taskCatById.get(tr.taskId) || '',
      tr.completed ? 'Yes' : 'No',
      tr.completed ? 1 : 0,
      tr.note || '',
    ]);
  }

  for (const fs of snapshot.focusSessions) {
    rows.push([
      fs.date,
      'Focus Session',
      fs.mode,
      'Focus',
      fs.completed ? 'Yes' : 'No',
      `${fs.actualMinutes} min`,
      fs.note || '',
    ]);
  }

  rows.sort((a, b) => String(b[0]).localeCompare(String(a[0])));
  return buildCsvString(headers, rows);
}
