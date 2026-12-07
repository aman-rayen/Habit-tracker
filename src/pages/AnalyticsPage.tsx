import React, { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../contexts/AppContext';
import {
  computeAnalyticsReport,
  computeGoalProgress,
} from '../services/analytics/analyticsEngine';
import { formatShortMonthDay, toDateKey } from '../utils/dateUtils';
import { Card, EmptyState, ProgressBar, Select } from '../components/ui/primitives';

export function AnalyticsPage() {
  const { habits, habitRecords, tasks, taskRecords, goals, milestones } = useApp();

  const today = toDateKey();
  const [rangeDays, setRangeDays] = useState<number>(30);
  const [habitId, setHabitId] = useState<string>('all');
  const [category, setCategory] = useState<string>('all');
  const [goalId, setGoalId] = useState<string>('all');

  const categories = useMemo(() => {
    const set = new Set<string>();
    habits.forEach((h) => h.category && set.add(h.category));
    tasks.forEach((t) => t.category && set.add(t.category));
    return Array.from(set).sort();
  }, [habits, tasks]);

  const report = useMemo(
    () =>
      computeAnalyticsReport(
        habits,
        habitRecords,
        tasks,
        taskRecords,
        { rangeDays, habitId, category, goalId },
        today
      ),
    [habits, habitRecords, tasks, taskRecords, rangeDays, habitId, category, goalId, today]
  );

  const lineData = useMemo(() => {
    const activeDays = report.dailySeries.filter((d) => d.totalScheduled > 0);
    const source = activeDays.length > 0 ? activeDays : report.dailySeries;
    return source.map((d) => ({
      label: formatShortMonthDay(d.date),
      rate: d.completionPercentage,
      completed: d.totalCompleted,
      scheduled: d.totalScheduled,
    }));
  }, [report.dailySeries]);

  const goalRows = useMemo(
    () =>
      goals.map((g) => ({
        goal: g,
        progress: computeGoalProgress(
          g,
          milestones,
          habits,
          habitRecords,
          tasks,
          taskRecords,
          today
        ),
      })),
    [goals, milestones, habits, habitRecords, tasks, taskRecords, today]
  );

  const hasAnyEntities = habits.length > 0 || tasks.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#223027]">Progress Analytics</h1>
          <p className="text-sm text-[#5C6B61] mt-1">
            Calculated exclusively from recorded habit and task history. Unscheduled rest days are never counted as missed.
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="an-range" className="block text-[11px] font-medium text-[#5C6B61] mb-1">
              Date range
            </label>
            <Select
              id="an-range"
              value={rangeDays}
              onChange={(e) => setRangeDays(Number(e.target.value))}
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={365}>Last 365 days</option>
            </Select>
          </div>
          <div>
            <label htmlFor="an-habit" className="block text-[11px] font-medium text-[#5C6B61] mb-1">
              Habit
            </label>
            <Select
              id="an-habit"
              value={habitId}
              onChange={(e) => setHabitId(e.target.value)}
            >
              <option value="all">All habits & tasks</option>
              {habits.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="an-cat" className="block text-[11px] font-medium text-[#5C6B61] mb-1">
              Category
            </label>
            <Select
              id="an-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="an-goal" className="block text-[11px] font-medium text-[#5C6B61] mb-1">
              Goal
            </label>
            <Select
              id="an-goal"
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
            >
              <option value="all">All goals</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {!hasAnyEntities ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title="Analytics appear once you track habits or tasks"
          description="Verdant never displays simulated numbers. Start logging habits or tasks to view real completion charts, streaks, and heatmaps."
        />
      ) : (
        <>
          {/* Daily, Weekly, Monthly, Long-Term KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5">
              <p className="text-xs text-[#5C6B61]">Today&apos;s Completion</p>
              <p className="font-display text-3xl font-bold text-[#223027] tabular-nums mt-1">
                {report.today.completionPercentage}%
              </p>
              <p className="text-xs text-[#6B7A70] mt-1 tabular-nums">
                {report.today.completedHabits} habits · {report.today.completedTasks} tasks ·{' '}
                {report.today.totalMissed} remaining
              </p>
            </Card>

            <Card className="p-5">
              <p className="text-xs text-[#5C6B61]">This Week vs Prior</p>
              <p className="font-display text-3xl font-bold text-[#223027] tabular-nums mt-1">
                {report.thisWeekRate}%
              </p>
              <p className="text-xs text-[#6B7A70] mt-1 tabular-nums">
                Prior week {report.previousWeekRate}% ({report.weekDelta >= 0 ? '+' : ''}
                {report.weekDelta}%)
              </p>
            </Card>

            <Card className="p-5">
              <p className="text-xs text-[#5C6B61]">30-Day Consistency</p>
              <p className="font-display text-3xl font-bold text-[#223027] tabular-nums mt-1">
                {report.monthlyConsistency}%
              </p>
              <p className="text-xs text-[#6B7A70] mt-1 tabular-nums">
                Range avg: {report.overallConsistency}%
              </p>
            </Card>

            <Card className="p-5">
              <p className="text-xs text-[#5C6B61]">Lifetime Completions</p>
              <p className="font-display text-3xl font-bold text-[#223027] tabular-nums mt-1">
                {report.totalCompletedActivities}
              </p>
              <p className="text-xs text-[#6B7A70] mt-1 tabular-nums">
                Best habit streak: {report.bestStreakOverall}
              </p>
            </Card>
          </div>

          {/* Line Chart + Weekday Performance Bar Chart */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <Card className="p-6 xl:col-span-7">
              <div className="mb-4">
                <h2 className="font-display text-lg font-semibold text-[#223027]">
                  Completion Trend ({rangeDays} Days)
                </h2>
                <p className="text-xs text-[#5C6B61] mt-0.5">
                  Daily percentage of scheduled habits & tasks completed
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineData} margin={{ top: 8, right: 12, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DA" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#5C6B61' }}
                      axisLine={false}
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#5C6B61' }}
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
                      formatter={(val: unknown) => [`${val}%`, 'Completion']}
                    />
                    <Line
                      type="monotone"
                      dataKey="rate"
                      stroke="#34483C"
                      strokeWidth={2.5}
                      isAnimationActive={false}
                      dot={{ r: 3.5, fill: '#6C8A63', strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: '#34483C' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6 xl:col-span-5">
              <div className="mb-4">
                <h2 className="font-display text-lg font-semibold text-[#223027]">
                  Performance by Weekday
                </h2>
                <p className="text-xs text-[#5C6B61] mt-0.5">
                  {report.bestPerformingDay
                    ? `Strongest: ${report.bestPerformingDay.dayName} (${report.bestPerformingDay.rate}%) · Weakest: ${report.weakestPerformingDay?.dayName} (${report.weakestPerformingDay?.rate}%)`
                    : 'Not enough scheduled days in range yet'}
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={report.weekdayPerformance}
                    margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DA" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 11, fill: '#5C6B61' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#5C6B61' }}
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
                      formatter={(val: unknown) => [`${val}%`, 'Avg rate']}
                    />
                    <Bar
                      dataKey="rate"
                      fill="#A8BFA0"
                      radius={[8, 8, 2, 2]}
                      maxBarSize={32}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* 12-Week Calendar Heatmap + Monthly Trends */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <Card className="p-6 xl:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#223027]">
                    12-Week Consistency Heatmap
                  </h2>
                  <p className="text-xs text-[#5C6B61] mt-0.5">
                    Each square reflects actual completion rate over the past 84 days
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-[#5C6B61]">
                  <span>Less</span>
                  {['bg-[#EFECE0]', 'bg-[#D6E2D0]', 'bg-[#A8BFA0]', 'bg-[#6C8A63]', 'bg-[#34483C]'].map(
                    (cls, i) => (
                      <span key={i} className={`h-3 w-3 rounded-[3px] ${cls}`} />
                    )
                  )}
                  <span>More</span>
                </div>
              </div>

              <div className="overflow-x-auto pb-1">
                <div className="grid grid-cols-12 gap-1.5 min-w-[440px]">
                  {report.heatmapDays.map((cell) => {
                    const colorCls =
                      cell.level === 4
                        ? 'bg-[#34483C]'
                        : cell.level === 3
                        ? 'bg-[#6C8A63]'
                        : cell.level === 2
                        ? 'bg-[#A8BFA0]'
                        : cell.level === 1
                        ? 'bg-[#D6E2D0]'
                        : 'bg-[#EFECE0]';
                    return (
                      <div
                        key={cell.date}
                        title={`${cell.date}: ${cell.completed}/${cell.scheduled} completed (${cell.rate}%)`}
                        className={`aspect-square rounded-md ${colorCls} transition-colors`}
                      />
                    );
                  })}
                </div>
              </div>
            </Card>

            <Card className="p-6 xl:col-span-5">
              <div className="mb-4">
                <h2 className="font-display text-lg font-semibold text-[#223027]">
                  Monthly Trends (6 Months)
                </h2>
                <p className="text-xs text-[#5C6B61] mt-0.5">
                  Monthly completion percentage across recorded history
                </p>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={report.monthlyTrends}
                    margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DA" vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11, fill: '#5C6B61' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#5C6B61' }}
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
                      formatter={(val: unknown) => [`${val}%`, 'Monthly rate']}
                    />
                    <Bar
                      dataKey="rate"
                      fill="#E9BFA7"
                      radius={[8, 8, 2, 2]}
                      maxBarSize={36}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Goal Progress Breakdown */}
          {goalRows.length > 0 && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-semibold text-[#223027] mb-4">
                Goal Progress Overview
              </h2>
              <div className="space-y-4">
                {goalRows.map(({ goal, progress }) => (
                  <div key={goal.id}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="font-medium text-[#223027]">{goal.title}</span>
                      <span className="text-xs font-semibold text-[#34483C] tabular-nums">
                        {progress.percentage}% · {progress.completedMilestones}/{progress.totalMilestones} milestones
                      </span>
                    </div>
                    <ProgressBar value={progress.percentage} ariaLabel={`${goal.title} progress`} />
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
