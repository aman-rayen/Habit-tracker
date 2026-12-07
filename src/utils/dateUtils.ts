export const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const WEEKDAY_FULL_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/** Format a local Date as YYYY-MM-DD without UTC drift */
export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parse YYYY-MM-DD as local midnight Date */
export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

/** Add/subtract calendar days from a YYYY-MM-DD string */
export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

/** Difference in whole calendar days (b - a) */
export function diffDays(startKey: string, endKey: string): number {
  const a = parseDateKey(startKey);
  const b = parseDateKey(endKey);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

/** Returns 0 (Sun) .. 6 (Sat) for a YYYY-MM-DD key */
export function getWeekday(dateKey: string): number {
  return parseDateKey(dateKey).getDay();
}

/** Returns the 7 YYYY-MM-DD date keys (Sunday through Saturday) for the week containing anchorKey + weekOffset */
export function getWeekDates(anchorKey: string = toDateKey(), weekOffset = 0): string[] {
  const base = parseDateKey(anchorKey);
  const dayOfWeek = base.getDay(); // 0 = Sun
  const sunday = new Date(base);
  sunday.setDate(base.getDate() - dayOfWeek + weekOffset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(sunday);
    dt.setDate(sunday.getDate() + i);
    return toDateKey(dt);
  });
}

/** Returns the last N calendar date keys ending on endDateKey (inclusive) */
export function getLastNDays(n: number, endDateKey: string = toDateKey()): string[] {
  const result: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    result.push(addDays(endDateKey, -i));
  }
  return result;
}

/** Returns all date keys between startKey and endKey inclusive */
export function getDateRange(startKey: string, endKey: string): string[] {
  const total = diffDays(startKey, endKey);
  if (total < 0) return [];
  return Array.from({ length: total + 1 }, (_, i) => addDays(startKey, i));
}

/** Human-readable date formatting */
export function formatDisplayDate(dateKey: string, includeYear = false): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  });
}

export function formatLongDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortMonthDay(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getTimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function generateId(prefix = 'item'): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  const timePart = Date.now().toString(36);
  return `${prefix}_${timePart}_${randomPart}`;
}

export function hashToNotificationId(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 2000000000) + 1;
}
