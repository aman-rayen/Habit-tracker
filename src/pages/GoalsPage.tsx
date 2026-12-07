import React, { useMemo, useState } from 'react';
import { Check, Edit3, Plus, Target, Trash2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { computeGoalProgress, computeHabitStats } from '../services/analytics/analyticsEngine';
import { addDays, formatDisplayDate, toDateKey } from '../utils/dateUtils';
import type { Goal, GoalStatus } from '../types';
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

export function GoalsPage() {
  const {
    goals,
    milestones,
    habits,
    habitRecords,
    tasks,
    taskRecords,
    saveGoal,
    deleteGoal,
    saveMilestone,
    toggleMilestone,
    deleteMilestone,
  } = useApp();

  const today = toDateKey();
  const [statusFilter, setStatusFilter] = useState<'all' | GoalStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Career & Study');
  const [targetDate, setTargetDate] = useState(addDays(today, 90));
  const [status, setStatus] = useState<GoalStatus>('active');
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  const visibleGoals = useMemo(
    () => goals.filter((g) => (statusFilter === 'all' ? true : g.status === statusFilter)),
    [goals, statusFilter]
  );

  const openCreate = () => {
    setEditingGoal(null);
    setTitle('');
    setDescription('');
    setCategory('Career & Study');
    setTargetDate(addDays(today, 90));
    setStatus('active');
    setModalOpen(true);
  };

  const openEdit = (g: Goal) => {
    setEditingGoal(g);
    setTitle(g.title);
    setDescription(g.description);
    setCategory(g.category);
    setTargetDate(g.targetDate);
    setStatus(g.status);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await saveGoal({
      id: editingGoal?.id,
      title: title.trim(),
      description: description.trim(),
      category: category.trim() || 'Personal',
      targetDate,
      status,
      progressOverride: null,
    });
    setModalOpen(false);
  };

  const handleAddMilestone = async (goalId: string) => {
    const text = (milestoneInputs[goalId] || '').trim();
    if (!text) return;
    const existingCount = milestones.filter((m) => m.goalId === goalId).length;
    await saveMilestone({
      goalId,
      title: text,
      targetDate: null,
      completed: false,
      completedAt: null,
      order: existingCount + 1,
    });
    setMilestoneInputs((prev) => ({ ...prev, [goalId]: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#223027]">Long-Term Goals</h1>
          <p className="text-sm text-[#5C6B61] mt-1">
            Connect daily habits, weekly tasks, and clear milestones toward meaningful multi-month outcomes.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>New Goal</span>
        </Button>
      </div>

      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFECE0] w-fit">
        {(['all', 'active', 'completed', 'paused'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer whitespace-nowrap ${
              statusFilter === st
                ? 'bg-[#FCFBF6] text-[#223027] shadow-xs font-semibold'
                : 'text-[#5C6B61] hover:text-[#223027]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {visibleGoals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title="No long-term goals yet"
          description="Set a meaningful goal like 'Become a Data Scientist', add milestones, and link your study habits and tasks to track true progress."
          actionLabel="Create First Goal"
          onAction={openCreate}
        />
      ) : (
        <div className="space-y-6">
          {visibleGoals.map((goal) => {
            const prog = computeGoalProgress(
              goal,
              milestones,
              habits,
              habitRecords,
              tasks,
              taskRecords,
              today
            );
            const goalMilestones = milestones
              .filter((m) => m.goalId === goal.id)
              .sort((a, b) => a.order - b.order);
            const linkedHabits = habits.filter(
              (h) => h.goalId === goal.id && h.status !== 'archived'
            );
            const linkedTasks = tasks.filter((t) => t.goalId === goal.id && !t.archived);

            return (
              <Card key={goal.id} className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-[#5C6B61]">
                      <span>{goal.category}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>Target {formatDisplayDate(goal.targetDate, true)}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="capitalize font-medium text-[#34483C]">{goal.status}</span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#223027] mt-1">
                      {goal.title}
                    </h2>
                    {goal.description && (
                      <p className="text-sm text-[#5C6B61] mt-1.5 leading-relaxed max-w-3xl">
                        {goal.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-display text-2xl font-bold text-[#34483C] tabular-nums mr-2">
                      {prog.percentage}%
                    </span>
                    <button
                      type="button"
                      onClick={() => openEdit(goal)}
                      aria-label={`Edit goal ${goal.title}`}
                      className="p-2 rounded-xl text-[#5C6B61] hover:bg-[#EFECE0] cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteGoal(goal.id)}
                      aria-label={`Delete goal ${goal.title}`}
                      className="p-2 rounded-xl text-[#8A4D45] hover:bg-[#FDF2F0] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <ProgressBar
                  value={prog.percentage}
                  className="mt-4 h-2.5"
                  ariaLabel={`${goal.title} completion`}
                />

                {/* Milestones + Linked Habits/Tasks Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 pt-5 border-t border-[#EFECE0]">
                  {/* Milestones (7 cols) */}
                  <div className="lg:col-span-7 space-y-3">
                    <h3 className="text-xs font-semibold text-[#34483C] tracking-wide">
                      Milestones ({prog.completedMilestones}/{prog.totalMilestones})
                    </h3>

                    {goalMilestones.length === 0 ? (
                      <p className="text-xs text-[#6B7A70]">
                        Break this goal into concrete milestones below.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {goalMilestones.map((ms) => (
                          <div
                            key={ms.id}
                            className="flex items-center justify-between gap-3 py-2 border-b border-[#F2EFE3] last:border-0"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={() => toggleMilestone(ms)}
                                aria-label={`Toggle milestone ${ms.title}`}
                                className={`h-6 w-6 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                  ms.completed
                                    ? 'bg-[#34483C] border-[#34483C] text-[#F7F4EA]'
                                    : 'bg-white border-[#CFC7B4] hover:border-[#6C8A63]'
                                }`}
                              >
                                {ms.completed && <Check className="h-3.5 w-3.5" />}
                              </button>
                              <div className="min-w-0">
                                <p
                                  className={`text-sm ${
                                    ms.completed
                                      ? 'line-through text-[#7A897F]'
                                      : 'text-[#223027] font-medium'
                                  }`}
                                >
                                  {ms.title}
                                </p>
                                {ms.completed && ms.completedAt && (
                                  <p className="text-[11px] text-[#6C8A63]">
                                    Completed {ms.completedAt.slice(0, 10)}
                                  </p>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteMilestone(ms.id)}
                              aria-label={`Delete milestone ${ms.title}`}
                              className="p-1.5 rounded-lg text-[#8A4D45] hover:bg-[#FDF2F0] cursor-pointer shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2 pt-1">
                      <Input
                        placeholder="Add a milestone..."
                        aria-label={`Add milestone to ${goal.title}`}
                        value={milestoneInputs[goal.id] || ''}
                        onChange={(e) =>
                          setMilestoneInputs((prev) => ({
                            ...prev,
                            [goal.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddMilestone(goal.id);
                          }
                        }}
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleAddMilestone(goal.id)}
                      >
                        Add
                      </Button>
                    </div>
                  </div>

                  {/* Linked Habits & Tasks (5 cols) */}
                  <div className="lg:col-span-5 space-y-4">
                    <div>
                      <h3 className="text-xs font-semibold text-[#34483C] mb-2">
                        Linked Habits ({linkedHabits.length})
                      </h3>
                      {linkedHabits.length === 0 ? (
                        <p className="text-xs text-[#6B7A70]">
                          Link habits from the Habits page to feed live consistency into this goal.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {linkedHabits.map((h) => {
                            const hStats = computeHabitStats(h, habitRecords, today);
                            return (
                              <div
                                key={h.id}
                                className="flex items-center justify-between text-xs py-1.5 border-b border-[#F2EFE3] last:border-0"
                              >
                                <span className="font-medium text-[#223027] truncate">{h.name}</span>
                                <span className="text-[#5C6B61] tabular-nums whitespace-nowrap ml-2">
                                  {hStats.monthlyRate}% · {hStats.currentStreak}d streak
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold text-[#34483C] mb-2">
                        Linked Tasks ({linkedTasks.length})
                      </h3>
                      {linkedTasks.length === 0 ? (
                        <p className="text-xs text-[#6B7A70]">
                          Link tasks from Weekly Tasks to track concrete deliverables here.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {linkedTasks.map((t) => {
                            const doneCount = taskRecords.filter(
                              (r) => r.taskId === t.id && r.completed
                            ).length;
                            return (
                              <div
                                key={t.id}
                                className="flex items-center justify-between text-xs py-1.5 border-b border-[#F2EFE3] last:border-0"
                              >
                                <span className="text-[#223027] truncate">{t.title}</span>
                                <span className="text-[#5C6B61] tabular-nums whitespace-nowrap ml-2">
                                  {doneCount} done
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGoal ? 'Edit Goal' : 'Create Long-Term Goal'}
        description="Define your target outcome and timeline."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="goal-title">Goal title</Label>
            <Input
              id="goal-title"
              required
              maxLength={160}
              placeholder="e.g. Become a Data Scientist"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="goal-desc">Description</Label>
            <Textarea
              id="goal-desc"
              maxLength={1000}
              placeholder="What success looks like and why it matters"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="goal-cat">Category</Label>
              <Input
                id="goal-cat"
                maxLength={60}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="goal-date">Target date</Label>
              <Input
                id="goal-date"
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="goal-status">Status</Label>
              <Select
                id="goal-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as GoalStatus)}
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EFECE0]">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingGoal ? 'Save Goal' : 'Create Goal'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
