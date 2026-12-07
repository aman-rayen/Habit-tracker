import type {
  Goal,
  Habit,
  HabitRecord,
  Milestone,
  Task,
  TaskRecord,
} from '../../types';
import {
  addDays,
  diffDays,
  getDateRange,
  getLastNDays,
  getWeekDates,
  getWeekday,
  toDateKey,
  WEEKDAY_FULL_NAMES,
} from '../../utils/dateUtils';
import { isTaskScheduledOnDate } from '../../utils/taskSchedule';

/**
 * Checks if a habit is scheduled on a specific YYYY-MM-DD date.
 * Unscheduled days MUST NEVER count as missed days.
 */
export function isHabitScheduledOnDate(habit: Habit, dateKey: string): boolean {
  if (habit.status === 'archived' || habit.status === 'paused') return false;
  if (dateKey < habit.startDate) return false;

  switch (habit.scheduleType) {
    case 'daily':
      return true;
    case 'weekdays': {
      const wd = getWeekday(dateKey);
      return habit.scheduledDays.includes(wd);
    }
    case 'weekly_frequency':
      // Weekly frequency habits are flexible across all 7 days of the week;
      // missing a single day is not penalized unless the week target is missed.
      return true;
    case 'custom': {
      const interval = Math.max(1, habit.customIntervalDays || 2);
      const elapsed = diffDays(habit.startDate, dateKey);
      return elapsed >= 0 && elapsed % interval === 0;
    }
    default:
      return true;
  }
}

/** Evaluates if a habit record meets the habit's completion criteria */
export function isHabitRecordComplete(habit: Habit, record?: HabitRecord): boolean {
  if (!record) return false;
  if (habit.trackingType === 'boolean' || habit.trackingType === 'weekly_frequency') {
    return record.completed || record.value >= 1;
  }
  return record.completed || record.value >= Math.max(1, habit.targetValue);
}

export interface HabitStats {
  currentStreak: number;
  bestStreak: number;
  totalCompletions: number;
  completionRate: number; // 0..100 across scheduled days in window
  weeklyCompletions: number;
  weeklyTarget: number;
  weeklyRate: number;
  monthlyRate: number;
}

/**
 * Calculates accurate streak, best streak, total completions, and rates for a habit.
 * - Unscheduled days are skipped and NEVER break a streak or count as missed.
 * - Missing a day NEVER erases previous bestStreak or totalCompletions.
 * - Weekly frequency habits evaluate streaks by week targets met!
 */
export function computeHabitStats(
  habit: Habit,
  allRecords: HabitRecord[],
  todayKey: string = toDateKey()
): HabitStats {
  const recordsByDate = new Map<string, HabitRecord>();
  for (const r of allRecords) {
    if (r.habitId === habit.id) {
      recordsByDate.set(r.date, r);
    }
  }

  const allCompletedDates = Array.from(recordsByDate.values())
    .filter((r) => isHabitRecordComplete(habit, r))
    .map((r) => r.date)
    .sort();

  const totalCompletions = allCompletedDates.length;

  // Weekly performance (current Sunday..Saturday week)
  const currentWeek = getWeekDates(todayKey, 0);
  const weeklyCompletions = currentWeek.filter((d) =>
    isHabitRecordComplete(habit, recordsByDate.get(d))
  ).length;

  let weeklyTarget = 7;
  if (habit.trackingType === 'weekly_frequency' || habit.scheduleType === 'weekly_frequency') {
    weeklyTarget = Math.max(1, Math.min(7, habit.targetValue || 3));
  } else {
    weeklyTarget = Math.max(
      1,
      currentWeek.filter((d) => isHabitScheduledOnDate(habit, d)).length
    );
  }
  const weeklyRate = Math.min(100, Math.round((weeklyCompletions / weeklyTarget) * 100));

  // Monthly performance (last 30 days)
  const last30 = getLastNDays(30, todayKey);
  let monthlyScheduled = 0;
  let monthlyDone = 0;
  for (const d of last30) {
    if (d < habit.startDate) continue;
    const done = isHabitRecordComplete(habit, recordsByDate.get(d));
    if (habit.scheduleType === 'weekly_frequency' || habit.trackingType === 'weekly_frequency') {
      if (done) monthlyDone++;
    } else if (isHabitScheduledOnDate(habit, d)) {
      monthlyScheduled++;
      if (done) monthlyDone++;
    }
  }
  let monthlyRate = 0;
  if (habit.scheduleType === 'weekly_frequency' || habit.trackingType === 'weekly_frequency') {
    const activeDays = Math.max(1, last30.filter((d) => d >= habit.startDate).length);
    const expectedMonthly = Math.max(1, Math.round((activeDays / 7) * weeklyTarget));
    monthlyRate = Math.min(100, Math.round((monthlyDone / expectedMonthly) * 100));
  } else {
    monthlyRate = monthlyScheduled > 0 ? Math.round((monthlyDone / monthlyScheduled) * 100) : 0;
  }

  // Overall completion percentage since startDate (capped to last 365 days for performance)
  const earliestAllowed = addDays(todayKey, -364);
  const effectiveStart = habit.startDate > earliestAllowed ? habit.startDate : earliestAllowed;
  const fullWindow = getDateRange(effectiveStart, todayKey);

  // Streak calculation
  if (habit.scheduleType === 'weekly_frequency' || habit.trackingType === 'weekly_frequency') {
    // Evaluate week-by-week streak
    let bestWeekStreak = 0;
    let runningWeekStreak = 0;
    const totalWeeks = Math.max(1, Math.ceil(fullWindow.length / 7) + 1);
    const weekMetFlags: boolean[] = [];

    for (let offset = -(totalWeeks - 1); offset <= 0; offset++) {
      const wDates = getWeekDates(todayKey, offset);
      // Skip weeks entirely before habit startDate
      if (wDates[6] < habit.startDate) continue;
      const doneInWeek = wDates.filter((d) =>
        isHabitRecordComplete(habit, recordsByDate.get(d))
      ).length;
      const met = doneInWeek >= weeklyTarget;
      weekMetFlags.push(met);
      if (met) {
        runningWeekStreak++;
        if (runningWeekStreak > bestWeekStreak) bestWeekStreak = runningWeekStreak;
      } else if (offset < 0) {
        runningWeekStreak = 0;
      }
    }

    // Current streak: if current week already met target, include it; otherwise count consecutive completed prior weeks
    let currentStreak = 0;
    const lastIdx = weekMetFlags.length - 1;
    if (lastIdx >= 0) {
      let idx = weekMetFlags[lastIdx] ? lastIdx : lastIdx - 1;
      while (idx >= 0 && weekMetFlags[idx]) {
        currentStreak++;
        idx--;
      }
    }

    const expectedTotal = Math.max(1, Math.round((fullWindow.length / 7) * weeklyTarget));
    const completionRate = Math.min(100, Math.round((totalCompletions / expectedTotal) * 100));

    return {
      currentStreak,
      bestStreak: Math.max(bestWeekStreak, currentStreak),
      totalCompletions,
      completionRate,
      weeklyCompletions,
      weeklyTarget,
      weeklyRate,
      monthlyRate,
    };
  }

  // Day-based streak calculation (daily, weekdays, custom)
  let bestStreak = 0;
  let running = 0;
  let totalScheduled = 0;
  let totalScheduledDone = 0;

  // Use a temporary active-mode schedule check so historical streaks still reflect scheduled days
  const activeHabitView: Habit = { ...habit, status: 'active' };

  for (const d of fullWindow) {
    const scheduled = isHabitScheduledOnDate(activeHabitView, d);
    const done = isHabitRecordComplete(habit, recordsByDate.get(d));

    if (!scheduled) {
      // Unscheduled day: NEVER breaks streak, NEVER counts as missed
      continue;
    }

    totalScheduled++;
    if (done) {
      totalScheduledDone++;
      running++;
      if (running > bestStreak) bestStreak = running;
    } else if (d < todayKey) {
      running = 0;
    }
  }

  // Current streak walking backwards from today (if today is scheduled and not yet done, still check yesterday!)
  let currentStreak = 0;
  for (let i = fullWindow.length - 1; i >= 0; i--) {
    const d = fullWindow[i];
    if (!isHabitScheduledOnDate(activeHabitView, d)) continue;
    const done = isHabitRecordComplete(habit, recordsByDate.get(d));
    if (done) {
      currentStreak++;
    } else if (d === todayKey) {
      // Today still in progress; do not zero out streak earned through yesterday
      continue;
    } else {
      break;
    }
  }

  const completionRate =
    totalScheduled > 0 ? Math.round((totalScheduledDone / totalScheduled) * 100) : 0;

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    totalCompletions,
    completionRate,
    weeklyCompletions,
    weeklyTarget,
    weeklyRate,
    monthlyRate,
  };
}

export interface DailySummary {
  date: string;
  scheduledHabits: number;
  completedHabits: number;
  missedHabits: number;
  scheduledTasks: number;
  completedTasks: number;
  missedTasks: number;
  totalScheduled: number;
  totalCompleted: number;
  totalMissed: number;
  completionPercentage: number;
}

export interface AnalyticsFilter {
  habitId?: string;
  category?: string;
  goalId?: string;
  rangeDays: number; // 7, 30, 90, 365
}

export function computeDailySummary(
  dateKey: string,
  habits: Habit[],
  habitRecords: HabitRecord[],
  tasks: Task[],
  taskRecords: TaskRecord[],
  todayKey: string = toDateKey()
): DailySummary {
  const scheduledHabitsList = habits.filter((h) => isHabitScheduledOnDate(h, dateKey));
  let completedHabits = 0;
  for (const h of scheduledHabitsList) {
    const rec = habitRecords.find((r) => r.habitId === h.id && r.date === dateKey);
    if (isHabitRecordComplete(h, rec)) completedHabits++;
  }

  const scheduledTasksList = tasks.filter((t) => isTaskScheduledOnDate(t, dateKey));
  let completedTasks = 0;
  for (const t of scheduledTasksList) {
    const rec = taskRecords.find((r) => r.taskId === t.id && r.date === dateKey);
    if (rec?.completed) completedTasks++;
  }

  const scheduledHabits = scheduledHabitsList.length;
  const scheduledTasks = scheduledTasksList.length;
  const totalScheduled = scheduledHabits + scheduledTasks;
  const totalCompleted = completedHabits + completedTasks;

  // Only count activities as missed if the day is today or in the past
  const isPastOrToday = dateKey <= todayKey;
  const missedHabits = isPastOrToday ? Math.max(0, scheduledHabits - completedHabits) : 0;
  const missedTasks = isPastOrToday ? Math.max(0, scheduledTasks - completedTasks) : 0;
  const totalMissed = missedHabits + missedTasks;

  const completionPercentage =
    totalScheduled > 0 ? Math.round((totalCompleted / totalScheduled) * 100) : 0;

  return {
    date: dateKey,
    scheduledHabits,
    completedHabits,
    missedHabits,
    scheduledTasks,
    completedTasks,
    missedTasks,
    totalScheduled,
    totalCompleted,
    totalMissed,
    completionPercentage,
  };
}

export interface GoalProgressSummary {
  goalId: string;
  percentage: number;
  completedMilestones: number;
  totalMilestones: number;
  linkedHabitsCount: number;
  linkedTasksCount: number;
  habitConsistency: number;
}

export function computeGoalProgress(
  goal: Goal,
  milestones: Milestone[],
  habits: Habit[],
  habitRecords: HabitRecord[],
  tasks: Task[],
  taskRecords: TaskRecord[],
  todayKey: string = toDateKey()
): GoalProgressSummary {
  const goalMilestones = milestones.filter((m) => m.goalId === goal.id);
  const completedMilestones = goalMilestones.filter((m) => m.completed).length;

  const linkedHabits = habits.filter((h) => h.goalId === goal.id && h.status !== 'archived');
  const linkedTasks = tasks.filter((t) => t.goalId === goal.id && !t.archived);

  let habitConsistency = 0;
  if (linkedHabits.length > 0) {
    const sum = linkedHabits.reduce(
      (acc, h) => acc + computeHabitStats(h, habitRecords, todayKey).monthlyRate,
      0
    );
    habitConsistency = Math.round(sum / linkedHabits.length);
  }

  let taskCompletionRate = 0;
  if (linkedTasks.length > 0) {
    const doneTasks = linkedTasks.filter((t) =>
      taskRecords.some((r) => r.taskId === t.id && r.completed)
    ).length;
    taskCompletionRate = Math.round((doneTasks / linkedTasks.length) * 100);
  }

  let percentage = 0;
  if (goal.status === 'completed') {
    percentage = 100;
  } else if (goalMilestones.length > 0) {
    const milestonePct = (completedMilestones / goalMilestones.length) * 100;
    if (linkedHabits.length > 0) {
      percentage = Math.round(milestonePct * 0.7 + habitConsistency * 0.3);
    } else {
      percentage = Math.round(milestonePct);
    }
  } else if (linkedHabits.length > 0 || linkedTasks.length > 0) {
    const parts: number[] = [];
    if (linkedHabits.length > 0) parts.push(habitConsistency);
    if (linkedTasks.length > 0) parts.push(taskCompletionRate);
    percentage = Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
  } else if (typeof goal.progressOverride === 'number') {
    percentage = Math.max(0, Math.min(100, goal.progressOverride));
  }

  return {
    goalId: goal.id,
    percentage,
    completedMilestones,
    totalMilestones: goalMilestones.length,
    linkedHabitsCount: linkedHabits.length,
    linkedTasksCount: linkedTasks.length,
    habitConsistency,
  };
}

export interface AnalyticsReport {
  today: DailySummary;
  thisWeekRate: number;
  previousWeekRate: number;
  weekDelta: number;
  monthlyConsistency: number;
  overallConsistency: number;
  totalCompletedActivities: number;
  bestStreakOverall: number;
  bestPerformingDay: { dayName: string; rate: number } | null;
  weakestPerformingDay: { dayName: string; rate: number } | null;
  dailySeries: DailySummary[];
  weekdayPerformance: { day: string; fullDay: string; rate: number; completed: number; scheduled: number }[];
  heatmapDays: { date: string; completed: number; scheduled: number; rate: number; level: 0 | 1 | 2 | 3 | 4 }[];
  monthlyTrends: { month: string; rate: number; completed: number }[];
}

export function computeAnalyticsReport(
  habits: Habit[],
  habitRecords: HabitRecord[],
  tasks: Task[],
  taskRecords: TaskRecord[],
  filter: AnalyticsFilter,
  todayKey: string = toDateKey()
): AnalyticsReport {
  // Apply filters
  let filteredHabits = habits.filter((h) => h.status !== 'archived');
  let filteredTasks = tasks.filter((t) => !t.archived);

  if (filter.habitId && filter.habitId !== 'all') {
    filteredHabits = filteredHabits.filter((h) => h.id === filter.habitId);
    filteredTasks = [];
  }
  if (filter.category && filter.category !== 'all') {
    filteredHabits = filteredHabits.filter((h) => h.category === filter.category);
    filteredTasks = filteredTasks.filter((t) => t.category === filter.category);
  }
  if (filter.goalId && filter.goalId !== 'all') {
    filteredHabits = filteredHabits.filter((h) => h.goalId === filter.goalId);
    filteredTasks = filteredTasks.filter((t) => t.goalId === filter.goalId);
  }

  const today = computeDailySummary(
    todayKey,
    filteredHabits,
    habitRecords,
    filteredTasks,
    taskRecords,
    todayKey
  );

  // Selected date range series
  const rangeDates = getLastNDays(filter.rangeDays, todayKey);
  const dailySeries = rangeDates.map((d) =>
    computeDailySummary(d, filteredHabits, habitRecords, filteredTasks, taskRecords, todayKey)
  );

  // This week vs previous week comparison
  const thisWeekDates = getWeekDates(todayKey, 0).filter((d) => d <= todayKey);
  const prevWeekDates = getWeekDates(todayKey, -1);

  const summarizePeriod = (dates: string[]) => {
    let sched = 0;
    let done = 0;
    for (const d of dates) {
      const s = computeDailySummary(
        d,
        filteredHabits,
        habitRecords,
        filteredTasks,
        taskRecords,
        todayKey
      );
      sched += s.totalScheduled;
      done += s.totalCompleted;
    }
    return sched > 0 ? Math.round((done / sched) * 100) : 0;
  };

  const thisWeekRate = summarizePeriod(thisWeekDates);
  const previousWeekRate = summarizePeriod(prevWeekDates);
  const weekDelta = thisWeekRate - previousWeekRate;

  // Monthly consistency (last 30 days)
  const monthlyConsistency = summarizePeriod(getLastNDays(30, todayKey));

  // Overall consistency across selected range
  const totalScheduledRange = dailySeries.reduce((acc, d) => acc + d.totalScheduled, 0);
  const totalCompletedRange = dailySeries.reduce((acc, d) => acc + d.totalCompleted, 0);
  const overallConsistency =
    totalScheduledRange > 0 ? Math.round((totalCompletedRange / totalScheduledRange) * 100) : 0;

  // Total completed activities (all-time for filtered items)
  const habitIds = new Set(filteredHabits.map((h) => h.id));
  const taskIds = new Set(filteredTasks.map((t) => t.id));
  const totalHabitCompletions = habitRecords.filter((r) => {
    if (!habitIds.has(r.habitId)) return false;
    const h = filteredHabits.find((x) => x.id === r.habitId);
    return h ? isHabitRecordComplete(h, r) : false;
  }).length;
  const totalTaskCompletions = taskRecords.filter(
    (r) => taskIds.has(r.taskId) && r.completed
  ).length;
  const totalCompletedActivities = totalHabitCompletions + totalTaskCompletions;

  // Best streak across filtered habits
  const bestStreakOverall = filteredHabits.reduce((max, h) => {
    const s = computeHabitStats(h, habitRecords, todayKey);
    return Math.max(max, s.bestStreak);
  }, 0);

  // Weekday breakdown (Sunday..Saturday)
  const wdBuckets = Array.from({ length: 7 }, (_, i) => ({
    day: WEEKDAY_FULL_NAMES[i].slice(0, 3),
    fullDay: WEEKDAY_FULL_NAMES[i],
    completed: 0,
    scheduled: 0,
    rate: 0,
  }));

  for (const s of dailySeries) {
    const wd = getWeekday(s.date);
    wdBuckets[wd].completed += s.totalCompleted;
    wdBuckets[wd].scheduled += s.totalScheduled;
  }
  for (const b of wdBuckets) {
    b.rate = b.scheduled > 0 ? Math.round((b.completed / b.scheduled) * 100) : 0;
  }

  const activeWeekdays = wdBuckets.filter((b) => b.scheduled > 0);
  const bestPerformingDay =
    activeWeekdays.length > 0
      ? activeWeekdays.reduce((best, cur) => (cur.rate > best.rate ? cur : best))
      : null;
  const weakestPerformingDay =
    activeWeekdays.length > 0
      ? activeWeekdays.reduce((worst, cur) => (cur.rate < worst.rate ? cur : worst))
      : null;

  // 84-day (12 week) calendar heatmap
  const heatmapDates = getLastNDays(84, todayKey);
  const heatmapDays = heatmapDates.map((d) => {
    const s = computeDailySummary(
      d,
      filteredHabits,
      habitRecords,
      filteredTasks,
      taskRecords,
      todayKey
    );
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (s.totalCompleted > 0) {
      if (s.completionPercentage >= 90) level = 4;
      else if (s.completionPercentage >= 65) level = 3;
      else if (s.completionPercentage >= 35) level = 2;
      else level = 1;
    }
    return {
      date: d,
      completed: s.totalCompleted,
      scheduled: s.totalScheduled,
      rate: s.completionPercentage,
      level,
    };
  });

  // Monthly trend (last 6 calendar months from actual records)
  const monthlyMap = new Map<string, { label: string; completed: number; scheduled: number }>();
  const last180 = getLastNDays(180, todayKey);
  for (const d of last180) {
    const monthKey = d.slice(0, 7); // YYYY-MM
    if (!monthlyMap.has(monthKey)) {
      const [yr, mo] = monthKey.split('-').map(Number);
      const label = new Date(yr, mo - 1, 1).toLocaleDateString('en-US', { month: 'short' });
      monthlyMap.set(monthKey, { label, completed: 0, scheduled: 0 });
    }
    const bucket = monthlyMap.get(monthKey)!;
    const s = computeDailySummary(
      d,
      filteredHabits,
      habitRecords,
      filteredTasks,
      taskRecords,
      todayKey
    );
    bucket.completed += s.totalCompleted;
    bucket.scheduled += s.totalScheduled;
  }

  const monthlyTrends = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([, v]) => ({
      month: v.label,
      completed: v.completed,
      rate: v.scheduled > 0 ? Math.round((v.completed / v.scheduled) * 100) : 0,
    }));

  return {
    today,
    thisWeekRate,
    previousWeekRate,
    weekDelta,
    monthlyConsistency,
    overallConsistency,
    totalCompletedActivities,
    bestStreakOverall,
    bestPerformingDay: bestPerformingDay
      ? { dayName: bestPerformingDay.fullDay, rate: bestPerformingDay.rate }
      : null,
    weakestPerformingDay: weakestPerformingDay
      ? { dayName: weakestPerformingDay.fullDay, rate: weakestPerformingDay.rate }
      : null,
    dailySeries,
    weekdayPerformance: wdBuckets,
    heatmapDays,
    monthlyTrends,
  };
}
