import React, { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  CheckCircle2,
  Edit3,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  computeHabitStats,
  isHabitRecordComplete,
  isHabitScheduledOnDate,
} from '../services/analytics/analyticsEngine';
import {
  addDays,
  formatDisplayDate,
  getLastNDays,
  toDateKey,
  WEEKDAY_NAMES,
} from '../utils/dateUtils';
import type { Habit, HabitScheduleType, HabitStatus, HabitTrackingType } from '../types';
import {
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Modal,
  ProgressBar,
  Select,
  Textarea,
} from '../components/ui/primitives';

const CATEGORIES = ['Health', 'Career & Study', 'Mindfulness', 'Fitness', 'Creativity', 'Personal'];

interface HabitFormState {
  id?: string;
  name: string;
  description: string;
  category: string;
  trackingType: HabitTrackingType;
  targetValue: number;
  unit: string;
  scheduleType: HabitScheduleType;
  scheduledDays: number[];
  customIntervalDays: number;
  startDate: string;
  status: HabitStatus;
  goalId: string;
  reminderTime: string;
}

function defaultForm(): HabitFormState {
  return {
    name: '',
    description: '',
    category: 'Health',
    trackingType: 'boolean',
    targetValue: 1,
    unit: 'session',
    scheduleType: 'daily',
    scheduledDays: [1, 2, 3, 4, 5],
    customIntervalDays: 2,
    startDate: toDateKey(),
    status: 'active',
    goalId: '',
    reminderTime: '',
  };
}

export function HabitsPage() {
  const { habits, habitRecords, goals, saveHabit, deleteHabit, logHabitProgress } = useApp();

  const today = toDateKey();
  const [selectedDate, setSelectedDate] = useState(today);
  const [statusFilter, setStatusFilter] = useState<'active' | 'paused' | 'archived' | 'all'>('active');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<HabitFormState>(defaultForm);

  const last14Days = useMemo(() => getLastNDays(14, today), [today]);

  const categoriesPresent = useMemo(() => {
    const set = new Set([...CATEGORIES, ...habits.map((h) => h.category)]);
    return Array.from(set);
  }, [habits]);

  const visibleHabits = useMemo(() => {
    return habits.filter((h) => {
      if (statusFilter !== 'all' && h.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && h.category !== categoryFilter) return false;
      return true;
    });
  }, [habits, statusFilter, categoryFilter]);

  const openCreateModal = () => {
    setForm(defaultForm());
    setModalOpen(true);
  };

  const openEditModal = (h: Habit) => {
    setForm({
      id: h.id,
      name: h.name,
      description: h.description,
      category: h.category,
      trackingType: h.trackingType,
      targetValue: h.targetValue,
      unit: h.unit,
      scheduleType: h.scheduleType,
      scheduledDays: h.scheduledDays.length ? h.scheduledDays : [1, 3, 5],
      customIntervalDays: h.customIntervalDays || 2,
      startDate: h.startDate,
      status: h.status,
      goalId: h.goalId || '',
      reminderTime: h.reminderTime || '',
    });
    setModalOpen(true);
  };

  const handleTrackingTypeChange = (trackingType: HabitTrackingType) => {
    setForm((prev) => {
      if (trackingType === 'boolean') {
        return { ...prev, trackingType, targetValue: 1, unit: 'session' };
      }
      if (trackingType === 'quantity') {
        return { ...prev, trackingType, targetValue: Math.max(2, prev.targetValue), unit: 'glasses' };
      }
      if (trackingType === 'duration') {
        return { ...prev, trackingType, targetValue: Math.max(15, prev.targetValue), unit: 'min' };
      }
      return {
        ...prev,
        trackingType,
        scheduleType: 'weekly_frequency',
        targetValue: Math.min(7, Math.max(2, prev.targetValue)),
        unit: 'days/wk',
      };
    });
  };

  const toggleWeekday = (dayIdx: number) => {
    setForm((prev) => {
      const exists = prev.scheduledDays.includes(dayIdx);
      const next = exists
        ? prev.scheduledDays.filter((d) => d !== dayIdx)
        : [...prev.scheduledDays, dayIdx].sort();
      return { ...prev, scheduledDays: next.length > 0 ? next : [dayIdx] };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    await saveHabit({
      id: form.id,
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category.trim() || 'Personal',
      trackingType: form.trackingType,
      targetValue: Math.max(1, Number(form.targetValue) || 1),
      unit: form.unit.trim() || 'times',
      scheduleType:
        form.trackingType === 'weekly_frequency' ? 'weekly_frequency' : form.scheduleType,
      scheduledDays:
        form.scheduleType === 'weekdays' ? form.scheduledDays : [0, 1, 2, 3, 4, 5, 6],
      customIntervalDays: form.scheduleType === 'custom' ? Math.max(1, form.customIntervalDays) : 1,
      startDate: form.startDate || today,
      status: form.status,
      goalId: form.goalId || null,
      reminderTime: form.reminderTime || null,
    });
    setModalOpen(false);
  };

  const handleStatusChange = async (habit: Habit, status: HabitStatus) => {
    await saveHabit({ ...habit, status });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#223027]">Habits</h1>
          <p className="text-sm text-[#5C6B61] mt-1">
            Track yes/no, quantity, duration, and weekly-frequency habits. Unscheduled days never count as missed.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          <span>New Habit</span>
        </Button>
      </div>

      {/* Date Picker & Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Status Segmented Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFECE0] w-fit overflow-x-auto max-w-full">
          {(['active', 'paused', 'archived', 'all'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[#FCFBF6] text-[#223027] shadow-xs font-semibold'
                  : 'text-[#5C6B61] hover:text-[#223027]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Category + Logging Date Selector */}
        <div className="flex flex-wrap items-center gap-3">
          <Select
            aria-label="Filter habits by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-44 h-9 text-xs"
          >
            <option value="all">All categories</option>
            {categoriesPresent.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <div className="flex items-center gap-1.5 bg-[#FCFBF6] border border-[#E4DFCF] rounded-xl px-2 py-1">
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(selectedDate, -1))}
              className="px-2 py-1 text-xs text-[#5C6B61] hover:text-[#223027] cursor-pointer"
              aria-label="Previous day"
            >
              &larr;
            </button>
            <input
              type="date"
              aria-label="Log date"
              max={today}
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="text-xs font-medium text-[#223027] bg-transparent focus:outline-none tabular-nums"
            />
            <button
              type="button"
              disabled={selectedDate >= today}
              onClick={() => setSelectedDate(addDays(selectedDate, 1))}
              className="px-2 py-1 text-xs text-[#5C6B61] hover:text-[#223027] disabled:opacity-35 cursor-pointer"
              aria-label="Next day"
            >
              &rarr;
            </button>
            {selectedDate !== today && (
              <button
                type="button"
                onClick={() => setSelectedDate(today)}
                className="text-[11px] font-semibold text-[#34483C] px-2 cursor-pointer"
              >
                Today
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Habit Cards */}
      {visibleHabits.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" />}
          title="No habits in this view"
          description="Create your first habit with yes/no check-ins, quantities, timed durations, or flexible weekly frequency targets."
          actionLabel="Create First Habit"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleHabits.map((habit) => {
            const stats = computeHabitStats(habit, habitRecords, today);
            const record = habitRecords.find(
              (r) => r.habitId === habit.id && r.date === selectedDate
            );
            const scheduled = isHabitScheduledOnDate(habit, selectedDate);
            const completed = isHabitRecordComplete(habit, record);
            const currentVal = record?.value || 0;
            const linkedGoal = goals.find((g) => g.id === habit.goalId);

            const isQuantity = habit.trackingType === 'quantity';
            const isDuration = habit.trackingType === 'duration';
            const step = isDuration ? 10 : 1;

            return (
              <Card key={habit.id} className="p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-semibold text-[#223027] truncate">
                        {habit.name}
                      </h2>
                      <p className="text-xs text-[#5C6B61] mt-0.5">
                        {habit.category} ·{' '}
                        {habit.scheduleType === 'daily'
                          ? 'Daily'
                          : habit.scheduleType === 'weekdays'
                          ? habit.scheduledDays.map((d) => WEEKDAY_NAMES[d]).join(', ')
                          : habit.scheduleType === 'weekly_frequency'
                          ? `${habit.targetValue}x per week`
                          : `Every ${habit.customIntervalDays || 2} days`}
                        {linkedGoal ? ` · Goal: ${linkedGoal.title}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(habit)}
                        aria-label={`Edit ${habit.name}`}
                        className="p-2 rounded-lg text-[#5C6B61] hover:bg-[#EFECE0] hover:text-[#223027] cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {habit.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(habit, 'paused')}
                          aria-label={`Pause ${habit.name}`}
                          title="Pause habit"
                          className="p-2 rounded-lg text-[#5C6B61] hover:bg-[#EFECE0] cursor-pointer"
                        >
                          <Pause className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(habit, 'active')}
                          aria-label={`Resume ${habit.name}`}
                          title="Resume habit"
                          className="p-2 rounded-lg text-[#34483C] hover:bg-[#E8F0E5] cursor-pointer"
                        >
                          {habit.status === 'archived' ? (
                            <RotateCcw className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </button>
                      )}
                      {habit.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(habit, 'archived')}
                          aria-label={`Archive ${habit.name}`}
                          title="Archive habit"
                          className="p-2 rounded-lg text-[#5C6B61] hover:bg-[#EFECE0] cursor-pointer"
                        >
                          <Archive className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteHabit(habit.id)}
                        aria-label={`Delete ${habit.name}`}
                        title="Delete habit"
                        className="p-2 rounded-lg text-[#8A4D45] hover:bg-[#FDF2F0] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {habit.description && (
                    <p className="text-xs text-[#6B7A70] mt-2 leading-relaxed">
                      {habit.description}
                    </p>
                  )}

                  {/* Logging Control for Selected Date */}
                  <div className="mt-4 pt-3.5 border-t border-[#EFECE0]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-[#5C6B61]">
                        <span className="font-medium text-[#223027]">
                          {selectedDate === today ? 'Today' : formatDisplayDate(selectedDate)}
                        </span>
                        {!scheduled && habit.status === 'active' && (
                          <span className="ml-2 text-[#86938A]">· Unscheduled rest day</span>
                        )}
                      </div>

                      {habit.status === 'active' && (
                        <div className="flex items-center gap-2">
                          {(isQuantity || isDuration) ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = Math.max(0, currentVal - step);
                                  logHabitProgress(
                                    habit,
                                    selectedDate,
                                    next,
                                    next >= habit.targetValue
                                  );
                                }}
                                aria-label={`Decrease ${habit.name}`}
                                className="h-9 w-9 rounded-xl border border-[#DDD6C4] bg-white text-sm font-semibold hover:bg-[#F2EEE1] cursor-pointer"
                              >
                                -
                              </button>
                              <span className="text-xs font-semibold tabular-nums min-w-[78px] text-center text-[#223027]">
                                {currentVal} / {habit.targetValue} {habit.unit}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = currentVal + step;
                                  logHabitProgress(
                                    habit,
                                    selectedDate,
                                    next,
                                    next >= habit.targetValue
                                  );
                                }}
                                aria-label={`Increase ${habit.name}`}
                                className="h-9 px-3 rounded-xl bg-[#E8F0E5] text-[#223027] text-xs font-semibold hover:bg-[#DCE7D7] cursor-pointer"
                              >
                                +{step}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  logHabitProgress(
                                    habit,
                                    selectedDate,
                                    completed ? 0 : habit.targetValue,
                                    !completed
                                  )
                                }
                                aria-label={`Mark ${habit.name} complete`}
                                className={`h-9 px-3 rounded-xl text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors ${
                                  completed
                                    ? 'bg-[#34483C] text-[#F7F4EA]'
                                    : 'border border-[#DDD6C4] bg-white text-[#223027]'
                                }`}
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>{completed ? 'Done' : 'Complete'}</span>
                              </button>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              variant={completed ? 'primary' : 'outline'}
                              onClick={() =>
                                logHabitProgress(habit, selectedDate, completed ? 0 : 1, !completed)
                              }
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>{completed ? 'Completed' : 'Mark Complete'}</span>
                            </Button>
                          )}
                        </div>
                      )}
                    </div>

                    {(isQuantity || isDuration) && (
                      <ProgressBar
                        value={(currentVal / Math.max(1, habit.targetValue)) * 100}
                        className="mt-2.5"
                        ariaLabel={`${habit.name} daily target progress`}
                      />
                    )}
                  </div>
                </div>

                {/* 14-Day History Strip & Real Stats */}
                <div className="space-y-3 pt-2 border-t border-[#EFECE0]">
                  <div className="flex items-center justify-between gap-1">
                    {last14Days.map((dk) => {
                      const rec = habitRecords.find((r) => r.habitId === habit.id && r.date === dk);
                      const done = isHabitRecordComplete(habit, rec);
                      const isSched = isHabitScheduledOnDate({ ...habit, status: 'active' }, dk);
                      return (
                        <button
                          key={dk}
                          type="button"
                          onClick={() => setSelectedDate(dk)}
                          title={`${dk}: ${done ? 'Completed' : isSched ? 'Not completed' : 'Rest day'}`}
                          aria-label={`${habit.name} on ${dk}: ${done ? 'Completed' : isSched ? 'Not completed' : 'Rest day'}`}
                          className={`flex-1 h-5 rounded-md transition-all cursor-pointer ${
                            done
                              ? 'bg-[#6C8A63]'
                              : isSched
                              ? 'bg-[#EAE5D7]'
                              : 'bg-[#F3F0E5] opacity-55'
                          } ${dk === selectedDate ? 'ring-2 ring-[#34483C] ring-offset-1' : ''}`}
                        />
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center pt-1">
                    <div>
                      <p className="text-sm font-bold text-[#223027] tabular-nums">
                        {stats.currentStreak}
                      </p>
                      <p className="text-[11px] text-[#6B7A70]">
                        {habit.trackingType === 'weekly_frequency' ? 'Wk streak' : 'Streak'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#223027] tabular-nums">
                        {stats.bestStreak}
                      </p>
                      <p className="text-[11px] text-[#6B7A70]">Best</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#223027] tabular-nums">
                        {stats.weeklyCompletions}/{stats.weeklyTarget}
                      </p>
                      <p className="text-[11px] text-[#6B7A70]">This week</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#223027] tabular-nums">
                        {stats.monthlyRate}%
                      </p>
                      <p className="text-[11px] text-[#6B7A70]">30d rate</p>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Habit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Habit' : 'Create New Habit'}
        description="Configure tracking method, schedule, optional goal link, and reminder time."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="habit-name">Habit name</Label>
            <Input
              id="habit-name"
              required
              maxLength={120}
              placeholder="e.g. Study Python, Drink Water, Evening Walk"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="habit-desc">Description</Label>
            <Textarea
              id="habit-desc"
              maxLength={500}
              placeholder="Why this habit matters or what counts as complete"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="habit-cat">Category</Label>
              <Select
                id="habit-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="habit-type">Tracking type</Label>
              <Select
                id="habit-type"
                value={form.trackingType}
                onChange={(e) => handleTrackingTypeChange(e.target.value as HabitTrackingType)}
              >
                <option value="boolean">Yes / No check-in</option>
                <option value="quantity">Quantity (e.g. 8 glasses)</option>
                <option value="duration">Duration (minutes)</option>
                <option value="weekly_frequency">Weekly frequency (e.g. 4x/week)</option>
              </Select>
            </div>
          </div>

          {form.trackingType !== 'boolean' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="habit-target">
                  {form.trackingType === 'weekly_frequency' ? 'Days per week' : 'Daily target'}
                </Label>
                <Input
                  id="habit-target"
                  type="number"
                  min={1}
                  max={form.trackingType === 'weekly_frequency' ? 7 : 1000}
                  value={form.targetValue}
                  onChange={(e) => setForm({ ...form, targetValue: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label htmlFor="habit-unit">Unit</Label>
                <Input
                  id="habit-unit"
                  maxLength={32}
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                />
              </div>
            </div>
          )}

          {form.trackingType !== 'weekly_frequency' && (
            <div>
              <Label htmlFor="habit-sched">Schedule</Label>
              <Select
                id="habit-sched"
                value={form.scheduleType}
                onChange={(e) =>
                  setForm({ ...form, scheduleType: e.target.value as HabitScheduleType })
                }
              >
                <option value="daily">Daily</option>
                <option value="weekdays">Selected weekdays</option>
                <option value="custom">Custom interval (every N days)</option>
              </Select>
            </div>
          )}

          {form.scheduleType === 'weekdays' && form.trackingType !== 'weekly_frequency' && (
            <div>
              <Label>Active weekdays</Label>
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAY_NAMES.map((dayLabel, idx) => {
                  const selected = form.scheduledDays.includes(idx);
                  return (
                    <button
                      key={dayLabel}
                      type="button"
                      onClick={() => toggleWeekday(idx)}
                      className={`h-9 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#34483C] text-[#F7F4EA]'
                          : 'bg-[#EFECE0] text-[#5C6B61] hover:bg-[#E4DFCF]'
                      }`}
                    >
                      {dayLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {form.scheduleType === 'custom' && form.trackingType !== 'weekly_frequency' && (
            <div>
              <Label htmlFor="habit-interval">Repeat every N days</Label>
              <Input
                id="habit-interval"
                type="number"
                min={2}
                max={30}
                value={form.customIntervalDays}
                onChange={(e) => setForm({ ...form, customIntervalDays: Number(e.target.value) })}
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="habit-goal">Link to goal (optional)</Label>
              <Select
                id="habit-goal"
                value={form.goalId}
                onChange={(e) => setForm({ ...form, goalId: e.target.value })}
              >
                <option value="">None</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="habit-rem">Reminder time (optional)</Label>
              <Input
                id="habit-rem"
                type="time"
                value={form.reminderTime}
                onChange={(e) => setForm({ ...form, reminderTime: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EFECE0]">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{form.id ? 'Save Changes' : 'Create Habit'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
