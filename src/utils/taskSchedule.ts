import type { Task, TaskRecord } from '../types';
import { getWeekday } from './dateUtils';

/**
 * Determines whether a task is scheduled to appear on a given YYYY-MM-DD date.
 * - One-time tasks ONLY appear on their exact `dueDate` (never repeat automatically).
 * - Recurring tasks appear on or after `dueDate` (and on/before `endDate` if set)
 *   matching their recurrence schedule.
 */
export function isTaskScheduledOnDate(task: Task, dateKey: string): boolean {
  if (task.archived) return false;

  if (task.recurrenceType === 'none') {
    return task.dueDate === dateKey;
  }

  // Recurring tasks only start from their dueDate (start anchor) onward
  if (dateKey < task.dueDate) return false;
  if (task.endDate && dateKey > task.endDate) return false;

  const weekday = getWeekday(dateKey);

  if (task.recurrenceType === 'daily') {
    return true;
  }

  if (task.recurrenceType === 'weekdays' || task.recurrenceType === 'weekly') {
    const days = task.recurrenceDays.length > 0 ? task.recurrenceDays : [getWeekday(task.dueDate)];
    return days.includes(weekday);
  }

  return false;
}

/**
 * Determines whether a task should be visible in a specific 7-day week (Sunday..Saturday).
 * Shows the task if it is scheduled on at least one day in that week OR if it has a
 * preserved historical completion record in that week.
 */
export function isTaskVisibleInWeek(
  task: Task,
  weekDates: string[],
  taskRecords: TaskRecord[]
): boolean {
  if (task.archived) {
    // Still show if there are historical records for this week so history is never hidden
    return taskRecords.some((r) => r.taskId === task.id && weekDates.includes(r.date) && r.completed);
  }
  const scheduledInWeek = weekDates.some((d) => isTaskScheduledOnDate(task, d));
  if (scheduledInWeek) return true;
  return taskRecords.some((r) => r.taskId === task.id && weekDates.includes(r.date) && r.completed);
}

/** Deterministic record ID preventing duplicate task records per task+date */
export function makeTaskRecordId(taskId: string, dateKey: string): string {
  return `${taskId}_${dateKey}`;
}

export function makeHabitRecordId(habitId: string, dateKey: string): string {
  return `${habitId}_${dateKey}`;
}
