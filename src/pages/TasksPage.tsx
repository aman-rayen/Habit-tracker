import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  formatShortMonthDay,
  generateId,
  getWeekDates,
  toDateKey,
  WEEKDAY_FULL_NAMES,
  WEEKDAY_NAMES,
} from '../utils/dateUtils';
import { isTaskScheduledOnDate, isTaskVisibleInWeek } from '../utils/taskSchedule';
import type { Subtask, Task, TaskPriority, TaskRecurrenceType } from '../types';
import {
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Modal,
  Select,
  Textarea,
} from '../components/ui/primitives';

interface TaskFormState {
  id?: string;
  title: string;
  description: string;
  category: string;
  priority: TaskPriority;
  recurrenceType: TaskRecurrenceType;
  recurrenceDays: number[];
  dueDate: string;
  goalId: string;
  reminderTime: string;
  subtasks: Subtask[];
}

function defaultTaskForm(anchorDate: string): TaskFormState {
  return {
    title: '',
    description: '',
    category: 'Study',
    priority: 'medium',
    recurrenceType: 'none',
    recurrenceDays: [1, 2, 3, 4, 5],
    dueDate: anchorDate,
    goalId: '',
    reminderTime: '',
    subtasks: [],
  };
}

export function TasksPage() {
  const { tasks, taskRecords, goals, saveTask, deleteTask, toggleTaskCompletion } = useApp();

  const today = toDateKey();
  const [weekOffset, setWeekOffset] = useState(0);
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TaskFormState>(() => defaultTaskForm(today));
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const weekDates = useMemo(() => getWeekDates(today, weekOffset), [today, weekOffset]);

  const visibleTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      return isTaskVisibleInWeek(t, weekDates, taskRecords);
    });
  }, [tasks, weekDates, taskRecords, priorityFilter]);

  const openCreateModal = () => {
    setForm(defaultTaskForm(weekOffset === 0 ? today : weekDates[0]));
    setNewSubtaskTitle('');
    setModalOpen(true);
  };

  const openEditModal = (t: Task) => {
    setForm({
      id: t.id,
      title: t.title,
      description: t.description,
      category: t.category,
      priority: t.priority,
      recurrenceType: t.recurrenceType,
      recurrenceDays: t.recurrenceDays.length ? t.recurrenceDays : [1, 3, 5],
      dueDate: t.dueDate,
      goalId: t.goalId || '',
      reminderTime: t.reminderTime || '',
      subtasks: t.subtasks || [],
    });
    setNewSubtaskTitle('');
    setModalOpen(true);
  };

  const toggleRecurrenceDay = (idx: number) => {
    setForm((prev) => {
      const exists = prev.recurrenceDays.includes(idx);
      const next = exists
        ? prev.recurrenceDays.filter((d) => d !== idx)
        : [...prev.recurrenceDays, idx].sort();
      return { ...prev, recurrenceDays: next.length ? next : [idx] };
    });
  };

  const addSubtaskToForm = () => {
    if (!newSubtaskTitle.trim()) return;
    setForm((prev) => ({
      ...prev,
      subtasks: [
        ...prev.subtasks,
        { id: generateId('sub'), title: newSubtaskTitle.trim(), completed: false },
      ],
    }));
    setNewSubtaskTitle('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await saveTask({
      id: form.id,
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category.trim() || 'General',
      priority: form.priority,
      recurrenceType: form.recurrenceType,
      recurrenceDays:
        form.recurrenceType === 'weekdays' || form.recurrenceType === 'weekly'
          ? form.recurrenceDays
          : [],
      dueDate: form.dueDate || today,
      endDate: null,
      goalId: form.goalId || null,
      reminderTime: form.reminderTime || null,
      subtasks: form.subtasks,
      archived: false,
    });
    setModalOpen(false);
  };

  const handleToggleSubtaskDirect = async (task: Task, subId: string) => {
    const nextSubs = task.subtasks.map((s) =>
      s.id === subId ? { ...s, completed: !s.completed } : s
    );
    await saveTask({ ...task, subtasks: nextSubs });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#223027]">Weekly Tasks</h1>
          <p className="text-sm text-[#5C6B61] mt-1">
            Plan Sunday through Saturday. Recurring tasks repeat on schedule; one-time tasks stay on their due date while preserving history.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          <span>New Task</span>
        </Button>
      </div>

      {/* Week Navigation & Priority Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setWeekOffset((w) => w - 1)}
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Prev</span>
          </Button>
          <div className="px-3.5 py-1.5 rounded-xl bg-[#FCFBF6] border border-[#E4DFCF] text-xs font-semibold text-[#223027] tabular-nums whitespace-nowrap">
            {formatShortMonthDay(weekDates[0])} &ndash; {formatShortMonthDay(weekDates[6])}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setWeekOffset((w) => w + 1)}
            aria-label="Next week"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </Button>
          {weekOffset !== 0 && (
            <Button variant="ghost" size="sm" onClick={() => setWeekOffset(0)}>
              This Week
            </Button>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFECE0] w-fit">
          {(['all', 'high', 'medium', 'low'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer whitespace-nowrap ${
                priorityFilter === p
                  ? 'bg-[#FCFBF6] text-[#223027] shadow-xs font-semibold'
                  : 'text-[#5C6B61] hover:text-[#223027]'
              }`}
            >
              {p === 'all' ? 'All priorities' : p}
            </button>
          ))}
        </div>
      </div>

      {/* 7-Day Weekly Matrix Table */}
      {visibleTasks.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" />}
          title="No tasks scheduled for this week"
          description="Add a one-time assignment or a recurring weekday routine to populate your Sunday–Saturday matrix."
          actionLabel="Add Weekly Task"
          onAction={openCreateModal}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] border-collapse">
              <thead>
                <tr className="border-b border-[#E6E1D3] bg-[#F5F2E7]">
                  <th className="text-left py-3.5 px-3 sm:px-4 text-xs font-semibold text-[#34483C] w-[170px] sm:w-[260px] sticky left-0 bg-[#F5F2E7] z-10 border-r border-[#EAE5D7]">
                    Task name
                  </th>
                  {weekDates.map((dk, i) => {
                    const isToday = dk === today;
                    return (
                      <th
                        key={dk}
                        className={`py-3 px-2 text-center text-xs font-semibold ${
                          isToday ? 'bg-[#E8F0E5]/70 text-[#223027]' : 'text-[#54655B]'
                        }`}
                      >
                        <div>{WEEKDAY_FULL_NAMES[i]}</div>
                        <div className="text-[11px] font-normal text-[#6B7A70] tabular-nums mt-0.5">
                          {formatShortMonthDay(dk)}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE0]">
                {visibleTasks.map((task) => {
                  const linkedGoal = goals.find((g) => g.id === task.goalId);
                  return (
                    <tr key={task.id} className="hover:bg-[#FAF8F0] transition-colors align-top">
                      <td className="py-3.5 px-4 sticky left-0 bg-[#FCFBF6] z-10 border-r border-[#EFECE0]">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#223027] leading-snug">
                              {task.title}
                            </p>
                            <p className="text-[11px] text-[#6B7A70] mt-0.5">
                              {task.category} ·{' '}
                              <span
                                className={
                                  task.priority === 'high'
                                    ? 'text-[#A04538] font-medium'
                                    : task.priority === 'medium'
                                    ? 'text-[#9A633C] font-medium'
                                    : 'text-[#5C6B61]'
                                }
                              >
                                {task.priority}
                              </span>{' '}
                              · {task.recurrenceType === 'none' ? 'One-time' : task.recurrenceType}
                              {linkedGoal ? ` · ${linkedGoal.title}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditModal(task)}
                              aria-label={`Edit task ${task.title}`}
                              className="p-1.5 rounded-lg text-[#6B7A70] hover:bg-[#EFECE0] hover:text-[#223027] cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTask(task.id)}
                              aria-label={`Delete task ${task.title}`}
                              className="p-1.5 rounded-lg text-[#8A4D45] hover:bg-[#FDF2F0] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {task.subtasks.length > 0 && (
                          <ul className="mt-2 space-y-1">
                            {task.subtasks.map((sub) => (
                              <li key={sub.id} className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleToggleSubtaskDirect(task, sub.id)}
                                  aria-label={`Toggle subtask ${sub.title}`}
                                  className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                                    sub.completed
                                      ? 'bg-[#6C8A63] border-[#6C8A63] text-white'
                                      : 'border-[#CFC7B4] bg-white'
                                  }`}
                                >
                                  {sub.completed && <Check className="h-3 w-3" />}
                                </button>
                                <span
                                  className={`text-[11px] truncate ${
                                    sub.completed
                                      ? 'line-through text-[#86938A]'
                                      : 'text-[#44564B]'
                                  }`}
                                >
                                  {sub.title}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>

                      {weekDates.map((dk, dayIdx) => {
                        const scheduled = isTaskScheduledOnDate(task, dk);
                        const rec = taskRecords.find(
                          (r) => r.taskId === task.id && r.date === dk
                        );
                        const completed = Boolean(rec?.completed);
                        const isToday = dk === today;

                        return (
                          <td
                            key={dk}
                            className={`py-3 px-2 text-center align-middle ${
                              isToday ? 'bg-[#E8F0E5]/30' : ''
                            }`}
                          >
                            {scheduled || completed ? (
                              <button
                                type="button"
                                onClick={() => toggleTaskCompletion(task, dk)}
                                aria-label={`${task.title} on ${WEEKDAY_FULL_NAMES[dayIdx]} ${dk}: ${
                                  completed ? 'Completed' : 'Incomplete'
                                }`}
                                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl hover:bg-[#EFECE0]/80 transition-colors cursor-pointer"
                              >
                                <span
                                  className={`h-7 w-7 rounded-lg border flex items-center justify-center transition-all ${
                                    completed
                                      ? 'bg-[#34483C] border-[#34483C] text-[#F7F4EA] scale-100'
                                      : 'bg-white border-[#C9C1AD] hover:border-[#6C8A63]'
                                  }`}
                                >
                                  {completed && <Check className="h-4 w-4" />}
                                </span>
                              </button>
                            ) : (
                              <span
                                className="inline-block h-1.5 w-1.5 rounded-full bg-[#E4DFCF]"
                                aria-hidden="true"
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create / Edit Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Task' : 'Create Weekly Task'}
        description="Set a one-time due date or recurring weekly schedule, priority, goal link, and subtasks."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="task-title">Task title</Label>
            <Input
              id="task-title"
              required
              maxLength={160}
              placeholder="e.g. Complete Python assignments"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="task-desc">Description</Label>
            <Textarea
              id="task-desc"
              maxLength={800}
              placeholder="Notes or deliverables"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="task-cat">Category</Label>
              <Input
                id="task-cat"
                maxLength={60}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="task-priority">Priority</Label>
              <Select
                id="task-priority"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="task-rec">Recurrence</Label>
              <Select
                id="task-rec"
                value={form.recurrenceType}
                onChange={(e) =>
                  setForm({ ...form, recurrenceType: e.target.value as TaskRecurrenceType })
                }
              >
                <option value="none">One-time (does not repeat)</option>
                <option value="daily">Daily</option>
                <option value="weekdays">Selected weekdays</option>
                <option value="weekly">Weekly on chosen day(s)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="task-due">
                {form.recurrenceType === 'none' ? 'Due date' : 'Start date'}
              </Label>
              <Input
                id="task-due"
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </div>
          </div>

          {(form.recurrenceType === 'weekdays' || form.recurrenceType === 'weekly') && (
            <div>
              <Label>Scheduled days</Label>
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAY_NAMES.map((day, idx) => {
                  const active = form.recurrenceDays.includes(idx);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleRecurrenceDay(idx)}
                      className={`h-9 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                        active ? 'bg-[#34483C] text-[#F7F4EA]' : 'bg-[#EFECE0] text-[#5C6B61]'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="task-goal">Link to goal (optional)</Label>
              <Select
                id="task-goal"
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
              <Label htmlFor="task-rem">Reminder time (optional)</Label>
              <Input
                id="task-rem"
                type="time"
                value={form.reminderTime}
                onChange={(e) => setForm({ ...form, reminderTime: e.target.value })}
              />
            </div>
          </div>

          {/* Subtasks Editor */}
          <div>
            <Label htmlFor="new-subtask">Subtasks</Label>
            <div className="flex gap-2">
              <Input
                id="new-subtask"
                placeholder="Add a subtask step..."
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSubtaskToForm();
                  }
                }}
              />
              <Button type="button" variant="secondary" onClick={addSubtaskToForm}>
                Add
              </Button>
            </div>
            {form.subtasks.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {form.subtasks.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between text-xs bg-[#F7F4EA] rounded-lg px-3 py-2"
                  >
                    <span>{s.title}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          subtasks: prev.subtasks.filter((x) => x.id !== s.id),
                        }))
                      }
                      aria-label={`Remove subtask ${s.title}`}
                      className="text-[#8A4D45] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EFECE0]">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{form.id ? 'Save Task' : 'Create Task'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
