import test from 'node:test';
import assert from 'node:assert/strict';
import type { Habit, HabitRecord, Task, TaskRecord } from '../types';
import {
  computeAnalyticsReport,
  computeHabitStats,
  isHabitScheduledOnDate,
} from '../services/analytics/analyticsEngine';
import {
  awardGardenPoints,
  createInitialGardenProgress,
  DAILY_GROWTH_POINT_CAP,
  getPlantGrowthStage,
  GARDEN_PLANTS,
} from '../services/garden/gardenEngine';
import { isTaskScheduledOnDate } from './taskSchedule';
import {
  buildActivityHistoryCsv,
  mergeByIdKeepingNewest,
  validateBackupJson,
} from './backupValidator';

const makeHabit = (overrides: Partial<Habit> = {}): Habit => ({
  id: 'h1',
  userId: 'u1',
  name: 'Morning Reading',
  description: 'Read 20 pages',
  category: 'Learning',
  trackingType: 'boolean',
  targetValue: 1,
  unit: 'session',
  scheduleType: 'daily',
  scheduledDays: [0, 1, 2, 3, 4, 5, 6],
  startDate: '2026-12-01',
  status: 'active',
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  ...overrides,
});

test('unscheduled weekdays never count as missed days and never break streaks', () => {
  // Scheduled Mon(1), Wed(3), Fri(5)
  // 2026-12-01 = Tue, 2026-12-02 = Wed, 2026-12-04 = Fri, 2026-12-07 = Mon
  const habit = makeHabit({
    scheduleType: 'weekdays',
    scheduledDays: [1, 3, 5],
    startDate: '2026-12-01',
  });

  assert.equal(isHabitScheduledOnDate(habit, '2026-12-01'), false); // Tue
  assert.equal(isHabitScheduledOnDate(habit, '2026-12-02'), true); // Wed
  assert.equal(isHabitScheduledOnDate(habit, '2026-12-03'), false); // Thu
  assert.equal(isHabitScheduledOnDate(habit, '2026-12-04'), true); // Fri

  const records: HabitRecord[] = [
    { id: 'h1_2026-12-02', userId: 'u1', habitId: 'h1', date: '2026-12-02', completed: true, value: 1, updatedAt: '' },
    { id: 'h1_2026-12-04', userId: 'u1', habitId: 'h1', date: '2026-12-04', completed: true, value: 1, updatedAt: '' },
  ];

  const stats = computeHabitStats(habit, records, '2026-12-06'); // Sun
  assert.equal(stats.currentStreak, 2);
  assert.equal(stats.bestStreak, 2);
  assert.equal(stats.completionRate, 100);
});

test('quantity and duration habits require targetValue for completion, and missing a day preserves bestStreak', () => {
  const habit = makeHabit({
    id: 'h_water',
    trackingType: 'quantity',
    targetValue: 8,
    unit: 'glasses',
    startDate: '2026-12-01',
  });

  const records: HabitRecord[] = [
    { id: 'h_water_2026-12-01', userId: 'u1', habitId: 'h_water', date: '2026-12-01', completed: true, value: 8, updatedAt: '' },
    { id: 'h_water_2026-12-02', userId: 'u1', habitId: 'h_water', date: '2026-12-02', completed: true, value: 9, updatedAt: '' },
    { id: 'h_water_2026-12-03', userId: 'u1', habitId: 'h_water', date: '2026-12-03', completed: true, value: 8, updatedAt: '' },
    // 2026-12-04 missed (only 4 glasses)
    { id: 'h_water_2026-12-04', userId: 'u1', habitId: 'h_water', date: '2026-12-04', completed: false, value: 4, updatedAt: '' },
    { id: 'h_water_2026-12-05', userId: 'u1', habitId: 'h_water', date: '2026-12-05', completed: true, value: 8, updatedAt: '' },
  ];

  const stats = computeHabitStats(habit, records, '2026-12-06');
  assert.equal(stats.bestStreak, 3);
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.totalCompletions, 4);
});

test('one-time tasks do not repeat automatically while recurring tasks appear on scheduled days', () => {
  const oneTime: Task = {
    id: 't1',
    userId: 'u1',
    title: 'Submit assignment',
    description: '',
    category: 'Study',
    priority: 'high',
    recurrenceType: 'none',
    recurrenceDays: [],
    dueDate: '2026-12-06',
    subtasks: [],
    archived: false,
    createdAt: '',
    updatedAt: '',
  };

  assert.equal(isTaskScheduledOnDate(oneTime, '2026-12-06'), true);
  assert.equal(isTaskScheduledOnDate(oneTime, '2026-12-07'), false);
  assert.equal(isTaskScheduledOnDate(oneTime, '2026-12-13'), false);

  const recurring: Task = {
    ...oneTime,
    id: 't2',
    title: 'Weekly review',
    recurrenceType: 'weekdays',
    recurrenceDays: [0, 3], // Sun & Wed
    dueDate: '2026-12-06', // Sun
  };

  assert.equal(isTaskScheduledOnDate(recurring, '2026-12-05'), false); // before start
  assert.equal(isTaskScheduledOnDate(recurring, '2026-12-06'), true); // Sun
  assert.equal(isTaskScheduledOnDate(recurring, '2026-12-09'), true); // Wed
  assert.equal(isTaskScheduledOnDate(recurring, '2026-12-10'), false); // Thu
  assert.equal(isTaskScheduledOnDate(recurring, '2026-12-13'), true); // Next Sun
});

test('virtual garden prevents repeated toggle farming, respects daily cap, and never revokes unlocks', () => {
  let g = createInitialGardenProgress('u1');

  // First award succeeds
  const first = awardGardenPoints(g, 'habit:h1:2026-12-06', 12, '2026-12-06');
  assert.equal(first.reason, 'awarded');
  assert.equal(first.pointsAwarded, 12);
  g = first.garden;

  // Duplicate toggle for same activity key awards 0 points
  const dup = awardGardenPoints(g, 'habit:h1:2026-12-06', 12, '2026-12-06');
  assert.equal(dup.reason, 'already_awarded');
  assert.equal(dup.pointsAwarded, 0);

  // Spamming many tasks hits daily cap cleanly
  for (let i = 0; i < 20; i++) {
    const res = awardGardenPoints(g, `task:t${i}:2026-12-06`, 12, '2026-12-06');
    g = res.garden;
  }
  assert.equal(g.dailyPointsMap['2026-12-06'], DAILY_GROWTH_POINT_CAP);
  assert.equal(g.totalPoints, DAILY_GROWTH_POINT_CAP);

  const overCap = awardGardenPoints(g, 'task:extra:2026-12-06', 12, '2026-12-06');
  assert.equal(overCap.reason, 'daily_cap_reached');
  assert.equal(overCap.pointsAwarded, 0);

  // Woodland Fern unlocks at 40 points and grows to Sprout+
  assert.equal(g.unlockedPlantIds.includes('plant_fern'), true);
  const sageStage = getPlantGrowthStage(GARDEN_PLANTS[0], g.totalPoints);
  assert.equal(sageStage.stageIndex, 3); // Sapling (80 pts >= 60)
});

test('analytics calculates strictly from real records and handles empty databases', () => {
  const emptyReport = computeAnalyticsReport([], [], [], [], { rangeDays: 7 }, '2026-12-06');
  assert.equal(emptyReport.today.completionPercentage, 0);
  assert.equal(emptyReport.totalCompletedActivities, 0);
  assert.equal(emptyReport.bestPerformingDay, null);

  const habit = makeHabit({ startDate: '2026-12-01' });
  const records: HabitRecord[] = [
    { id: 'h1_2026-12-06', userId: 'u1', habitId: 'h1', date: '2026-12-06', completed: true, value: 1, updatedAt: '' },
  ];
  const taskRecords: TaskRecord[] = [];
  const populated = computeAnalyticsReport([habit], records, [], taskRecords, { rangeDays: 7 }, '2026-12-06');
  assert.equal(populated.today.completionPercentage, 100);
  assert.equal(populated.totalCompletedActivities, 1);
});

test('backup validation, duplicate prevention merge, and CSV export work cleanly', () => {
  const invalid = validateBackupJson('{bad json');
  assert.equal(invalid.valid, false);

  const validPayload = JSON.stringify({
    version: '1.0.0',
    exportedAt: '2026-12-06T00:00:00.000Z',
    profile: null,
    habits: [makeHabit()],
    habitRecords: [],
    tasks: [],
    taskRecords: [],
    goals: [],
    milestones: [],
    resources: [],
    journalEntries: [],
    reminders: [],
    focusSessions: [],
    gardenProgress: null,
    settings: null,
  });

  const valid = validateBackupJson(validPayload);
  assert.equal(valid.valid, true);
  assert.equal(valid.summary?.habits, 1);

  // Merge prevents duplicates & keeps newer updatedAt
  const existing = [{ id: 'a', val: 'newer', updatedAt: '2026-12-06T12:00:00.000Z' }];
  const incoming = [
    { id: 'a', val: 'stale', updatedAt: '2026-12-05T12:00:00.000Z' },
    { id: 'b', val: 'fresh', updatedAt: '2026-12-06T10:00:00.000Z' },
  ];
  const merged = mergeByIdKeepingNewest(existing, incoming, 'u1');
  assert.equal(merged.merged.length, 2);
  assert.equal(merged.addedCount, 1);
  assert.equal(merged.skippedCount, 1);
  assert.equal(merged.merged.find((x) => x.id === 'a')?.val, 'newer');

  const csv = buildActivityHistoryCsv(valid.data!);
  assert.equal(csv.startsWith('Date,Type,Name,Category,Completed,Value,Note'), true);
});
