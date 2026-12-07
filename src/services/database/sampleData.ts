import type { AppDataSnapshot } from '../../types';
import { addDays, hashToNotificationId, toDateKey } from '../../utils/dateUtils';
import { awardGardenPoints, createInitialGardenProgress } from '../garden/gardenEngine';

/**
 * Clearly-labeled sample workspace generator.
 * ONLY used when the user explicitly selects "Try Sample Workspace",
 * clicks "Load Sample Data", or launches with ?autostart=1 for previewing.
 * Authenticated cloud accounts always start completely clean with zero fake data.
 */
export function buildSampleWorkspace(userId: string, displayName = 'Aman'): AppDataSnapshot {
  const today = toDateKey();
  const start = addDays(today, -14);
  const nowIso = new Date().toISOString();

  const goal1Id = 'sample_goal_ds';
  const goal2Id = 'sample_goal_wellness';

  const goals = [
    {
      id: goal1Id,
      userId,
      title: 'Become a Data Scientist',
      description: 'Build strong foundations in Python, probability, SQL, and applied machine learning through daily deliberate study.',
      category: 'Career & Study',
      targetDate: addDays(today, 120),
      status: 'active' as const,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: goal2Id,
      userId,
      title: 'Build Calm Daily Energy',
      description: 'Sustain consistent hydration, outdoor walking, and screen-free evening reading.',
      category: 'Health',
      targetDate: addDays(today, 60),
      status: 'active' as const,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const milestones = [
    {
      id: 'sample_ms_1',
      userId,
      goalId: goal1Id,
      title: 'Complete Python Data Structures & NumPy track',
      targetDate: addDays(today, 20),
      completed: true,
      completedAt: addDays(today, -3),
      order: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_ms_2',
      userId,
      goalId: goal1Id,
      title: 'Finish Descriptive & Inferential Statistics notes',
      targetDate: addDays(today, 45),
      completed: false,
      completedAt: null,
      order: 2,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_ms_3',
      userId,
      goalId: goal1Id,
      title: 'Publish 2 end-to-end SQL + scikit-learn portfolio notebooks',
      targetDate: addDays(today, 95),
      completed: false,
      completedAt: null,
      order: 3,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_ms_4',
      userId,
      goalId: goal2Id,
      title: 'Maintain 14 consecutive days of morning hydration',
      targetDate: addDays(today, 15),
      completed: true,
      completedAt: addDays(today, -1),
      order: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const habits = [
    {
      id: 'sample_habit_python',
      userId,
      name: 'Study Python & ML',
      description: 'Focused hands-on coding exercises and notebooks',
      category: 'Career & Study',
      trackingType: 'duration' as const,
      targetValue: 45,
      unit: 'min',
      scheduleType: 'daily' as const,
      scheduledDays: [0, 1, 2, 3, 4, 5, 6],
      startDate: start,
      status: 'active' as const,
      goalId: goal1Id,
      reminderTime: '08:30',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_habit_sql',
      userId,
      name: 'Practise SQL Queries',
      description: 'Solve window function and join problems',
      category: 'Career & Study',
      trackingType: 'boolean' as const,
      targetValue: 1,
      unit: 'session',
      scheduleType: 'weekdays' as const,
      scheduledDays: [1, 3, 5],
      startDate: start,
      status: 'active' as const,
      goalId: goal1Id,
      reminderTime: '18:00',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_habit_water',
      userId,
      name: 'Hydration',
      description: 'Drink 8 glasses of clean water across the day',
      category: 'Health',
      trackingType: 'quantity' as const,
      targetValue: 8,
      unit: 'glasses',
      scheduleType: 'daily' as const,
      scheduledDays: [0, 1, 2, 3, 4, 5, 6],
      startDate: start,
      status: 'active' as const,
      goalId: goal2Id,
      reminderTime: '11:00',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_habit_walk',
      userId,
      name: 'Outdoor Botanical Walk',
      description: 'Walk 4 times per week without screens',
      category: 'Health',
      trackingType: 'weekly_frequency' as const,
      targetValue: 4,
      unit: 'days/wk',
      scheduleType: 'weekly_frequency' as const,
      scheduledDays: [0, 1, 2, 3, 4, 5, 6],
      startDate: start,
      status: 'active' as const,
      goalId: goal2Id,
      reminderTime: '17:30',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  // Realistic 10-day sample history
  const habitRecords = [];
  for (let offset = -9; offset <= 0; offset++) {
    const dk = addDays(today, offset);
    if (offset !== -4) {
      habitRecords.push({
        id: `sample_habit_python_${dk}`,
        userId,
        habitId: 'sample_habit_python',
        date: dk,
        completed: offset !== 0,
        value: offset === 0 ? 25 : 45,
        updatedAt: nowIso,
      });
    }
    if (offset !== -6) {
      habitRecords.push({
        id: `sample_habit_water_${dk}`,
        userId,
        habitId: 'sample_habit_water',
        date: dk,
        completed: offset !== 0,
        value: offset === 0 ? 5 : 8,
        updatedAt: nowIso,
      });
    }
    if (offset % 2 === 0 && offset < 0) {
      habitRecords.push({
        id: `sample_habit_walk_${dk}`,
        userId,
        habitId: 'sample_habit_walk',
        date: dk,
        completed: true,
        value: 1,
        updatedAt: nowIso,
      });
    }
    const wd = new Date(dk + 'T00:00:00').getDay();
    if ([1, 3, 5].includes(wd) && offset < 0) {
      habitRecords.push({
        id: `sample_habit_sql_${dk}`,
        userId,
        habitId: 'sample_habit_sql',
        date: dk,
        completed: true,
        value: 1,
        updatedAt: nowIso,
      });
    }
  }

  const tasks = [
    {
      id: 'sample_task_1',
      userId,
      title: 'Finish Statistics Chapter 4 Exercises',
      description: 'Work through conditional probability and Bayes theorem problems',
      category: 'Career & Study',
      priority: 'high' as const,
      recurrenceType: 'none' as const,
      recurrenceDays: [],
      dueDate: today,
      goalId: goal1Id,
      subtasks: [
        { id: 'st1', title: 'Read chapter summary', completed: true },
        { id: 'st2', title: 'Complete problems 1–10', completed: false },
      ],
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_task_2',
      userId,
      title: 'Weekly Study Plan Review',
      description: 'Audit progress across Python, SQL, and weekly milestones',
      category: 'Planning',
      priority: 'medium' as const,
      recurrenceType: 'weekly' as const,
      recurrenceDays: [0], // Sundays
      dueDate: addDays(today, -7),
      goalId: goal1Id,
      subtasks: [],
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_task_3',
      userId,
      title: 'Morning Desk Reset & Top 3 Priorities',
      description: 'Clear workspace and pick three high-leverage tasks',
      category: 'Routine',
      priority: 'low' as const,
      recurrenceType: 'weekdays' as const,
      recurrenceDays: [1, 2, 3, 4, 5],
      dueDate: addDays(today, -10),
      goalId: null,
      subtasks: [],
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const taskRecords = [
    {
      id: `sample_task_3_${addDays(today, -2)}`,
      userId,
      taskId: 'sample_task_3',
      date: addDays(today, -2),
      completed: true,
      updatedAt: nowIso,
    },
    {
      id: `sample_task_3_${addDays(today, -1)}`,
      userId,
      taskId: 'sample_task_3',
      date: addDays(today, -1),
      completed: true,
      updatedAt: nowIso,
    },
  ];

  const resources = [
    {
      id: 'sample_res_1',
      userId,
      title: 'Python Data Science Handbook (Online Edition)',
      url: 'https://jakevdp.github.io/PythonDataScienceHandbook/',
      type: 'article' as const,
      description: 'Free comprehensive reference covering NumPy, Pandas, Matplotlib, and scikit-learn.',
      category: 'Career & Study',
      collection: 'Data Science Core',
      tags: ['python', 'numpy', 'pandas'],
      isFavorite: true,
      linkedGoalId: goal1Id,
      linkedHabitId: 'sample_habit_python',
      linkedTaskId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_res_2',
      userId,
      title: 'StatQuest: Probability & Statistics Playlist',
      url: 'https://www.youtube.com/@statquest',
      type: 'youtube' as const,
      description: 'Visual explanations of statistical distributions, p-values, and regression.',
      category: 'Career & Study',
      collection: 'Statistics & Math',
      tags: ['statistics', 'video', 'ml'],
      isFavorite: true,
      linkedGoalId: goal1Id,
      linkedHabitId: null,
      linkedTaskId: 'sample_task_1',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_res_3',
      userId,
      title: 'SQLBolt Interactive SQL Lessons',
      url: 'https://sqlbolt.com/',
      type: 'course' as const,
      description: 'Interactive browser exercises for SELECT, JOINs, and aggregations.',
      category: 'Career & Study',
      collection: 'Data Science Core',
      tags: ['sql', 'practice'],
      isFavorite: false,
      linkedGoalId: goal1Id,
      linkedHabitId: 'sample_habit_sql',
      linkedTaskId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const journalEntries = [
    {
      id: 'sample_journal_1',
      userId,
      date: addDays(today, -1),
      title: 'Steady momentum with Python notebooks',
      content:
        'Practised vectorised NumPy indexing for 45 minutes without checking my phone. Taking a quiet walk afterward made the ideas click much more clearly than cramming late at night.',
      reflectionPrompt: 'What worked well today?',
      mood: 'focused' as const,
      linkedGoalId: goal1Id,
      linkedHabitId: 'sample_habit_python',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const reminders = [
    {
      id: 'sample_rem_1',
      userId,
      title: 'Morning Python Study Block',
      message: 'Open your notebook for 45 minutes of calm, focused coding.',
      time: '08:30',
      date: null,
      recurrence: 'daily' as const,
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
      snoozedUntil: null,
      linkedHabitId: 'sample_habit_python',
      linkedTaskId: null,
      notificationId: hashToNotificationId('sample_rem_1'),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_rem_2',
      userId,
      title: 'Afternoon SQL Practice',
      message: 'Complete 3 SQL window function exercises.',
      time: '18:00',
      date: null,
      recurrence: 'weekdays' as const,
      weekdays: [1, 3, 5],
      enabled: true,
      snoozedUntil: null,
      linkedHabitId: 'sample_habit_sql',
      linkedTaskId: null,
      notificationId: hashToNotificationId('sample_rem_2'),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const focusSessions = [
    {
      id: 'sample_focus_1',
      userId,
      date: addDays(today, -1),
      mode: 'pomodoro' as const,
      plannedMinutes: 25,
      actualMinutes: 25,
      completed: true,
      startedAt: new Date(Date.now() - 86400000).toISOString(),
      endedAt: new Date(Date.now() - 84900000).toISOString(),
      linkedHabitId: 'sample_habit_python',
      linkedGoalId: goal1Id,
      note: 'NumPy broadcasting drills',
    },
    {
      id: 'sample_focus_2',
      userId,
      date: today,
      mode: 'pomodoro' as const,
      plannedMinutes: 25,
      actualMinutes: 25,
      completed: true,
      startedAt: new Date(Date.now() - 3600000).toISOString(),
      endedAt: new Date(Date.now() - 2100000).toISOString(),
      linkedHabitId: 'sample_habit_python',
      linkedGoalId: goal1Id,
      note: 'Reviewed Bayes theorem proofs',
    },
  ];

  // Derive realistic garden points cleanly from the sample records using the real engine
  let garden = createInitialGardenProgress(userId);
  for (const hr of habitRecords) {
    if (hr.completed) {
      garden = awardGardenPoints(garden, `habit:${hr.habitId}:${hr.date}`, 12, hr.date).garden;
    }
  }
  for (const fs of focusSessions) {
    garden = awardGardenPoints(garden, `focus:${fs.id}`, 15, fs.date).garden;
  }
  garden.placedDecorations = garden.unlockedDecorationIds.slice(0, 2);

  return {
    version: '1.0.0',
    exportedAt: nowIso,
    profile: {
      uid: userId,
      displayName,
      email: 'demo@verdant.local',
      bio: 'Sample workspace — local preview mode',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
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
    gardenProgress: garden,
    settings: {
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
      dashboardWidgets: {
        showHabits: true,
        showTasks: true,
        showReminders: true,
        showWeeklyChart: true,
        showStreaks: true,
        showGoals: true,
        showGarden: true,
        showReflection: true,
      },
      updatedAt: nowIso,
    },
  };
}
