import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Flame,
  Flower2,
  Plus,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { motion } from 'motion/react';
import { useApp } from '../contexts/AppContext';
import {
  computeAnalyticsReport,
  computeGoalProgress,
  computeHabitStats,
  isHabitRecordComplete,
  isHabitScheduledOnDate,
} from '../services/analytics/analyticsEngine';
import { isTaskScheduledOnDate } from '../utils/taskSchedule';
import {
  GARDEN_AREAS,
  GARDEN_PLANTS,
  getPlantGrowthStage,
} from '../services/garden/gardenEngine';
import { PlantIllustration } from '../components/garden/BotanicalIllustrations';
import {
  formatLongDate,
  formatShortMonthDay,
  getTimeGreeting,
  toDateKey,
} from '../utils/dateUtils';
import type { DashboardWidgetsConfig, RouteKey } from '../types';
import {
  Button,
  Card,
  Input,
  Modal,
  ProgressBar,
  Switch,
  Textarea,
} from '../components/ui/primitives';

export function DashboardPage({ onNavigate }: { onNavigate: (route: RouteKey) => void }) {
  const {
    profile,
    habits,
    habitRecords,
    tasks,
    taskRecords,
    goals,
    milestones,
    reminders,
    journalEntries,
    gardenProgress,
    settings,
    logHabitProgress,
    toggleTaskCompletion,
    saveHabit,
    saveTask,
    saveJournalEntry,
    snoozeReminder,
    updateSettings,
    loadSampleDataIntoWorkspace,
  } = useApp();

  const today = toDateKey();
  const widgets = settings.dashboardWidgets;

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [quickHabitOpen, setQuickHabitOpen] = useState(false);
  const [quickTaskOpen, setQuickTaskOpen] = useState(false);

  // Quick-add form states
  const [qhName, setQhName] = useState('');
  const [qhCategory, setQhCategory] = useState('Health');
  const [qtTitle, setQtTitle] = useState('');
  const [qtPriority, setQtPriority] = useState<'low' | 'medium' | 'high'>('medium');

  // Daily reflection state
  const existingTodayReflection = useMemo(
    () => journalEntries.find((j) => j.date === today),
    [journalEntries, today]
  );
  const [reflectionText, setReflectionText] = useState(existingTodayReflection?.content || '');
  const [reflectionSavedNote, setReflectionSavedNote] = useState(false);

  const report = useMemo(
    () => computeAnalyticsReport(habits, habitRecords, tasks, taskRecords, { rangeDays: 7 }, today),
    [habits, habitRecords, tasks, taskRecords, today]
  );

  const todaysHabits = useMemo(
    () => habits.filter((h) => h.status === 'active' && isHabitScheduledOnDate(h, today)),
    [habits, today]
  );

  const todaysTasks = useMemo(
    () => tasks.filter((t) => isTaskScheduledOnDate(t, today)),
    [tasks, today]
  );

  const upcomingReminders = useMemo(
    () =>
      reminders
        .filter((r) => r.enabled)
        .sort((a, b) => a.time.localeCompare(b.time))
        .slice(0, 4),
    [reminders]
  );

  const topStreaks = useMemo(() => {
    return habits
      .filter((h) => h.status === 'active')
      .map((h) => ({ habit: h, stats: computeHabitStats(h, habitRecords, today) }))
      .sort((a, b) => b.stats.currentStreak - a.stats.currentStreak)
      .slice(0, 4);
  }, [habits, habitRecords, today]);

  const activeGoals = useMemo(
    () =>
      goals
        .filter((g) => g.status === 'active')
        .slice(0, 3)
        .map((g) => ({
          goal: g,
          progress: computeGoalProgress(g, milestones, habits, habitRecords, tasks, taskRecords, today),
        })),
    [goals, milestones, habits, habitRecords, tasks, taskRecords, today]
  );

  const weeklyChartData = useMemo(
    () =>
      report.dailySeries.map((d) => ({
        label: formatShortMonthDay(d.date),
        rate: d.completionPercentage,
        completed: d.totalCompleted,
        scheduled: d.totalScheduled,
      })),
    [report.dailySeries]
  );

  const activeArea =
    GARDEN_AREAS.find((a) => a.id === gardenProgress.activeAreaId) || GARDEN_AREAS[0];
  const featuredPlant =
    GARDEN_PLANTS.filter((p) => gardenProgress.unlockedPlantIds.includes(p.id)).slice(-1)[0] ||
    GARDEN_PLANTS[0];
  const featuredStage = getPlantGrowthStage(featuredPlant, gardenProgress.totalPoints);

  const isBrandNewWorkspace =
    habits.length === 0 && tasks.length === 0 && goals.length === 0 && journalEntries.length === 0;

  const handleQuickHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qhName.trim()) return;
    await saveHabit({
      name: qhName.trim(),
      description: '',
      category: qhCategory,
      trackingType: 'boolean',
      targetValue: 1,
      unit: 'session',
      scheduleType: 'daily',
      scheduledDays: [0, 1, 2, 3, 4, 5, 6],
      startDate: today,
      status: 'active',
      goalId: null,
      reminderTime: null,
    });
    setQhName('');
    setQuickHabitOpen(false);
  };

  const handleQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qtTitle.trim()) return;
    await saveTask({
      title: qtTitle.trim(),
      description: '',
      category: 'General',
      priority: qtPriority,
      recurrenceType: 'none',
      recurrenceDays: [],
      dueDate: today,
      endDate: null,
      goalId: null,
      reminderTime: null,
      subtasks: [],
      archived: false,
    });
    setQtTitle('');
    setQuickTaskOpen(false);
  };

  const handleSaveReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reflectionText.trim()) return;
    await saveJournalEntry({
      id: existingTodayReflection?.id,
      date: today,
      title: existingTodayReflection?.title || `Daily Reflection — ${formatShortMonthDay(today)}`,
      content: reflectionText.trim(),
      reflectionPrompt: 'What felt meaningful or worth refining today?',
      mood: existingTodayReflection?.mood || 'calm',
      linkedGoalId: existingTodayReflection?.linkedGoalId || null,
      linkedHabitId: existingTodayReflection?.linkedHabitId || null,
    });
    setReflectionSavedNote(true);
    window.setTimeout(() => setReflectionSavedNote(false), 2500);
  };

  const toggleWidget = (key: keyof DashboardWidgetsConfig) => {
    updateSettings({
      dashboardWidgets: {
        ...widgets,
        [key]: !widgets[key],
      },
    });
  };

  const firstName = (profile?.displayName || 'Friend').split(' ')[0];

  return (
    <div className="space-y-8">
      {/* Header Row: Personal Greeting, Date, Primary Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#5C6B61]">{formatLongDate()}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#223027] mt-1 text-balance">
            {getTimeGreeting()}, {firstName}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="primary" onClick={() => setQuickHabitOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Quick Habit</span>
          </Button>
          <Button variant="secondary" onClick={() => setQuickTaskOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Quick Task</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => setCustomizeOpen(true)}
            aria-label="Customize dashboard sections"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Customize</span>
          </Button>
        </div>
      </div>

      {/* Empty Workspace Onboarding Banner for Fresh Cloud Accounts */}
      {isBrandNewWorkspace && (
        <Card className="p-6 bg-[#E8F0E5]/60 border-[#C8DAC1]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#223027]">
                Your sanctuary is ready to grow
              </h2>
              <p className="text-sm text-[#4A5E51] mt-1 max-w-2xl">
                Start fresh by creating your first habit or weekly task above, or load a clearly-labeled sample dataset to explore analytics, goals, and your botanical garden right away.
              </p>
            </div>
            <Button variant="primary" onClick={loadSampleDataIntoWorkspace} className="shrink-0">
              Load Sample Data
            </Button>
          </div>
        </Card>
      )}

      {/* Top Focal Summary Strip (Daily Completion + Key Live Counters) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#5C6B61]">Daily Completion</p>
            <p className="font-display text-3xl font-bold text-[#223027] tabular-nums mt-1">
              {report.today.completionPercentage}%
            </p>
            <p className="text-xs text-[#6B7A70] mt-1 tabular-nums">
              {report.today.totalCompleted} of {report.today.totalScheduled} scheduled today
            </p>
          </div>
          <div className="relative h-16 w-16 shrink-0">
            <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
              <circle cx="32" cy="32" r="26" fill="none" stroke="#EAE5D7" strokeWidth="6" />
              {report.today.completionPercentage > 0 && (
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="#34483C"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${(report.today.completionPercentage / 100) * 163.36} 163.36`}
                />
              )}
            </svg>
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-[#5C6B61]">Weekly Consistency</p>
          <p className="font-display text-3xl font-bold text-[#223027] tabular-nums mt-1">
            {report.thisWeekRate}%
          </p>
          <p className="text-xs text-[#6B7A70] mt-1 tabular-nums">
            {report.weekDelta >= 0 ? `+${report.weekDelta}%` : `${report.weekDelta}%`} vs last week
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-[#5C6B61]">Best Active Streak</p>
          <p className="font-display text-3xl font-bold text-[#223027] tabular-nums mt-1">
            {topStreaks[0]?.stats.currentStreak || 0}
            <span className="text-sm font-normal text-[#5C6B61] ml-1">days</span>
          </p>
          <p className="text-xs text-[#6B7A70] mt-1 truncate">
            {topStreaks[0]?.habit.name || 'No active streaks yet'}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-[#5C6B61]">Garden Growth Points</p>
          <p className="font-display text-3xl font-bold text-[#223027] tabular-nums mt-1">
            {gardenProgress.totalPoints}
          </p>
          <p className="text-xs text-[#6B7A70] mt-1 truncate">
            {gardenProgress.unlockedPlantIds.length} plants · {activeArea.name}
          </p>
        </Card>
      </div>

      {/* Main Two-Column Responsive Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Today's Habits, Today's Tasks, Weekly Chart */}
        <div className="xl:col-span-7 space-y-6">
          {widgets.showHabits && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#223027]">
                    Today&apos;s Habits
                  </h2>
                  <p className="text-xs text-[#5C6B61] mt-0.5 tabular-nums">
                    {report.today.completedHabits} of {report.today.scheduledHabits} completed
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('habits')}
                  className="text-xs font-medium text-[#34483C] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <span>Manage habits</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {todaysHabits.length === 0 ? (
                <p className="text-sm text-[#5C6B61] py-6 text-center">
                  No habits scheduled for today. Create one to start building daily momentum.
                </p>
              ) : (
                <div className="divide-y divide-[#EFECE0]">
                  {todaysHabits.map((habit) => {
                    const rec = habitRecords.find(
                      (r) => r.habitId === habit.id && r.date === today
                    );
                    const done = isHabitRecordComplete(habit, rec);
                    const val = rec?.value || 0;
                    const isIncremental =
                      habit.trackingType === 'quantity' || habit.trackingType === 'duration';
                    const step = habit.trackingType === 'duration' ? 15 : 1;

                    return (
                      <motion.div
                        key={habit.id}
                        layout
                        className="py-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              logHabitProgress(
                                habit,
                                today,
                                done ? 0 : habit.targetValue,
                                !done
                              )
                            }
                            aria-label={`Toggle habit ${habit.name}`}
                            className={`h-7 w-7 min-h-[40px] min-w-[40px] -m-1.5 flex items-center justify-center rounded-xl transition-colors cursor-pointer`}
                          >
                            <span
                              className={`h-6 w-6 rounded-lg border flex items-center justify-center transition-colors ${
                                done
                                  ? 'bg-[#34483C] border-[#34483C] text-[#F7F4EA]'
                                  : 'bg-white border-[#CFC7B4] hover:border-[#6C8A63]'
                              }`}
                            >
                              {done && <Check className="h-4 w-4" />}
                            </span>
                          </button>
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium truncate ${
                                done ? 'line-through text-[#7A897F]' : 'text-[#223027]'
                              }`}
                            >
                              {habit.name}
                            </p>
                            <p className="text-xs text-[#6B7A70] tabular-nums">
                              {habit.category} ·{' '}
                              {isIncremental
                                ? `${val}/${habit.targetValue} ${habit.unit}`
                                : habit.trackingType === 'weekly_frequency'
                                ? `${habit.targetValue} days/wk goal`
                                : 'Daily check-in'}
                            </p>
                          </div>
                        </div>

                        {isIncremental && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                const nextVal = val + step;
                                logHabitProgress(
                                  habit,
                                  today,
                                  nextVal,
                                  nextVal >= habit.targetValue
                                );
                              }}
                            >
                              +{step} {habit.unit}
                            </Button>
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </Card>
          )}

          {widgets.showTasks && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#223027]">
                    Today&apos;s Tasks
                  </h2>
                  <p className="text-xs text-[#5C6B61] mt-0.5 tabular-nums">
                    {report.today.completedTasks} of {report.today.scheduledTasks} completed
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('tasks')}
                  className="text-xs font-medium text-[#34483C] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <span>Weekly board</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {todaysTasks.length === 0 ? (
                <p className="text-sm text-[#5C6B61] py-6 text-center">
                  Nothing due today. Add a task above or schedule your week on the Weekly Tasks board.
                </p>
              ) : (
                <div className="divide-y divide-[#EFECE0]">
                  {todaysTasks.map((task) => {
                    const rec = taskRecords.find(
                      (r) => r.taskId === task.id && r.date === today
                    );
                    const done = Boolean(rec?.completed);
                    return (
                      <div key={task.id} className="py-3.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleTaskCompletion(task, today)}
                            aria-label={`Toggle task ${task.title}`}
                            className="min-h-[40px] min-w-[40px] -m-1.5 flex items-center justify-center rounded-xl cursor-pointer"
                          >
                            <span
                              className={`h-6 w-6 rounded-full border flex items-center justify-center transition-colors ${
                                done
                                  ? 'bg-[#6C8A63] border-[#6C8A63] text-[#F7F4EA]'
                                  : 'bg-white border-[#CFC7B4] hover:border-[#6C8A63]'
                              }`}
                            >
                              {done && <Check className="h-3.5 w-3.5" />}
                            </span>
                          </button>
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium truncate ${
                                done ? 'line-through text-[#7A897F]' : 'text-[#223027]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="text-xs text-[#6B7A70]">
                              {task.category} · {task.priority} priority
                              {task.recurrenceType !== 'none' ? ` · ${task.recurrenceType}` : ' · one-time'}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          )}

          {widgets.showWeeklyChart && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#223027]">
                    7-Day Completion Rhythm
                  </h2>
                  <p className="text-xs text-[#5C6B61] mt-0.5">
                    Percentage of scheduled habits & tasks completed each day
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="text-xs font-medium text-[#34483C] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <span>Full analytics</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DA" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: '#5C6B61' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 12, fill: '#5C6B61' }}
                      axisLine={false}
                      tickLine={false}
                      unit="%"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FCFBF6',
                        borderColor: '#E4DFCF',
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                      formatter={(value: unknown) => [`${value}%`, 'Completion']}
                    />
                    <Bar
                      dataKey="rate"
                      fill="#6C8A63"
                      radius={[8, 8, 2, 2]}
                      maxBarSize={36}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </div>

        {/* Right Column (5 cols): Garden, Streaks, Goals, Reminders, Daily Reflection */}
        <div className="xl:col-span-5 space-y-6">
          {widgets.showGarden && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-lg font-semibold text-[#223027]">
                  Virtual Garden
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('garden')}
                  className="text-xs font-medium text-[#34483C] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Visit garden</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-5">
                <div className="h-24 w-24 rounded-2xl bg-[#F2EFE3] flex items-center justify-center shrink-0">
                  <PlantIllustration
                    kind={featuredPlant.kind}
                    stageIndex={featuredStage.stageIndex}
                    accentColor={featuredPlant.accentColor}
                    unlocked
                    size={84}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#223027]">{featuredPlant.name}</p>
                  <p className="text-xs text-[#5C6B61] mt-0.5">
                    Stage {featuredStage.stageIndex}: {featuredStage.label} · {activeArea.name}
                  </p>
                  <ProgressBar
                    value={featuredStage.progressPercent}
                    className="mt-3"
                    ariaLabel="Next growth stage progress"
                  />
                  <p className="text-[11px] text-[#6B7A70] mt-1.5 tabular-nums">
                    {gardenProgress.totalPoints} lifetime growth points · Plants never wither
                  </p>
                </div>
              </div>
            </Card>
          )}

          {widgets.showStreaks && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-lg font-semibold text-[#223027]">
                  Current Streaks
                </h2>
                <Flame className="h-4 w-4 text-[#B57352]" />
              </div>
              {topStreaks.length === 0 ? (
                <p className="text-sm text-[#5C6B61]">
                  Complete habits consistently to build streaks here.
                </p>
              ) : (
                <div className="space-y-3">
                  {topStreaks.map(({ habit, stats }) => (
                    <div key={habit.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-[#223027] font-medium truncate">{habit.name}</span>
                      <span className="text-xs text-[#5C6B61] tabular-nums whitespace-nowrap">
                        <strong className="text-[#34483C]">{stats.currentStreak}</strong> current ·{' '}
                        {stats.bestStreak} best
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {widgets.showGoals && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-semibold text-[#223027]">
                  Long-Term Goals
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('goals')}
                  className="text-xs font-medium text-[#34483C] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>All goals</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              {activeGoals.length === 0 ? (
                <p className="text-sm text-[#5C6B61]">
                  Define a long-term goal and link habits to track steady progress.
                </p>
              ) : (
                <div className="space-y-4">
                  {activeGoals.map(({ goal, progress }) => (
                    <div key={goal.id}>
                      <div className="flex items-center justify-between gap-2 text-sm mb-1.5">
                        <span className="font-medium text-[#223027] truncate">{goal.title}</span>
                        <span className="text-xs font-semibold text-[#34483C] tabular-nums">
                          {progress.percentage}%
                        </span>
                      </div>
                      <ProgressBar value={progress.percentage} ariaLabel={`${goal.title} progress`} />
                      <p className="text-[11px] text-[#6B7A70] mt-1 tabular-nums">
                        {progress.completedMilestones}/{progress.totalMilestones} milestones ·{' '}
                        {progress.linkedHabitsCount} linked habits
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {widgets.showReminders && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-lg font-semibold text-[#223027]">
                  Upcoming Reminders
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="text-xs font-medium text-[#34483C] hover:underline cursor-pointer"
                >
                  Manage
                </button>
              </div>
              {upcomingReminders.length === 0 ? (
                <p className="text-sm text-[#5C6B61]">No active reminders scheduled.</p>
              ) : (
                <div className="divide-y divide-[#EFECE0]">
                  {upcomingReminders.map((r) => (
                    <div key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#223027] truncate">{r.title}</p>
                        <p className="text-xs text-[#6B7A70] tabular-nums">
                          {r.time} · {r.recurrence}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => snoozeReminder(r, 15)}
                      >
                        Snooze 15m
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {widgets.showReflection && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-lg font-semibold text-[#223027]">
                  Daily Reflection
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('journal')}
                  className="text-xs font-medium text-[#34483C] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Open journal</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <form onSubmit={handleSaveReflection} className="space-y-3">
                <Textarea
                  aria-label="Daily reflection note"
                  placeholder="Capture a quiet thought, small win, or lesson from today..."
                  value={reflectionText}
                  onChange={(e) => setReflectionText(e.target.value)}
                  className="min-h-[84px]"
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#6C8A63]">
                    {reflectionSavedNote ? 'Saved privately to Journal' : 'Private to your account'}
                  </span>
                  <Button type="submit" size="sm" variant="secondary">
                    Save Reflection
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      </div>

      {/* Quick-Add Habit Modal */}
      <Modal
        open={quickHabitOpen}
        onClose={() => setQuickHabitOpen(false)}
        title="Quick-Add Daily Habit"
        description="Creates a daily check-in habit. Use the Habits page for quantity, duration, or custom schedules."
      >
        <form onSubmit={handleQuickHabit} className="space-y-4">
          <div>
            <label htmlFor="qh-name" className="block text-xs font-medium text-[#44564B] mb-1.5">
              Habit name
            </label>
            <Input
              id="qh-name"
              required
              placeholder="e.g. Read 15 pages"
              value={qhName}
              onChange={(e) => setQhName(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="qh-cat" className="block text-xs font-medium text-[#44564B] mb-1.5">
              Category
            </label>
            <Input
              id="qh-cat"
              value={qhCategory}
              onChange={(e) => setQhCategory(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setQuickHabitOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Habit</Button>
          </div>
        </form>
      </Modal>

      {/* Quick-Add Task Modal */}
      <Modal
        open={quickTaskOpen}
        onClose={() => setQuickTaskOpen(false)}
        title="Quick-Add Task for Today"
        description="Creates a one-time task due today."
      >
        <form onSubmit={handleQuickTask} className="space-y-4">
          <div>
            <label htmlFor="qt-title" className="block text-xs font-medium text-[#44564B] mb-1.5">
              Task title
            </label>
            <Input
              id="qt-title"
              required
              placeholder="e.g. Finish Python assignment"
              value={qtTitle}
              onChange={(e) => setQtTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="qt-priority" className="block text-xs font-medium text-[#44564B] mb-1.5">
              Priority
            </label>
            <select
              id="qt-priority"
              value={qtPriority}
              onChange={(e) => setQtPriority(e.target.value as 'low' | 'medium' | 'high')}
              className="flex h-10 w-full rounded-xl border border-[#DDD6C4] bg-white px-3 text-sm"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setQuickTaskOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Task</Button>
          </div>
        </form>
      </Modal>

      {/* Dashboard Customization Modal */}
      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Dashboard Sections"
        description="Choose which panels stay visible on your home dashboard."
      >
        <div className="space-y-3">
          {(
            [
              ['showHabits', "Today's Habits", CheckCircle2],
              ['showTasks', "Today's Tasks", CalendarDays],
              ['showWeeklyChart', '7-Day Progress Chart', SlidersHorizontal],
              ['showGarden', 'Virtual Garden Preview', Flower2],
              ['showStreaks', 'Current Streaks', Flame],
              ['showGoals', 'Long-Term Goals', Target],
              ['showReminders', 'Upcoming Reminders', Bell],
              ['showReflection', 'Daily Reflection', BookOpen],
            ] as const
          ).map(([key, label]) => (
            <div
              key={key}
              className="flex items-center justify-between py-2 border-b border-[#EFECE0] last:border-0"
            >
              <span className="text-sm font-medium text-[#223027]">{label}</span>
              <Switch
                checked={widgets[key]}
                onCheckedChange={() => toggleWidget(key)}
                ariaLabel={`Toggle ${label}`}
              />
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
