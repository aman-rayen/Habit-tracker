import React, { useMemo, useState } from 'react';
import { BookOpen, Edit3, Lock, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatDisplayDate, toDateKey } from '../utils/dateUtils';
import type { JournalEntry, MoodType } from '../types';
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

const REFLECTION_PROMPTS = [
  'What went well today, even if it was small?',
  'What felt challenging, and how can I make tomorrow gentler?',
  'Which habit or goal felt most aligned with my energy today?',
  'One insight or gratitude worth remembering from today.',
];

const MOODS: { value: MoodType; label: string }[] = [
  { value: 'calm', label: 'Calm' },
  { value: 'focused', label: 'Focused' },
  { value: 'energized', label: 'Energized' },
  { value: 'reflective', label: 'Reflective' },
  { value: 'tired', label: 'Tired' },
];

export function JournalPage() {
  const { journalEntries, goals, habits, saveJournalEntry, deleteJournalEntry } = useApp();

  const today = toDateKey();
  const [searchText, setSearchText] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);

  const [entryDate, setEntryDate] = useState(today);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [prompt, setPrompt] = useState(REFLECTION_PROMPTS[0]);
  const [mood, setMood] = useState<MoodType>('calm');
  const [linkedGoalId, setLinkedGoalId] = useState('');
  const [linkedHabitId, setLinkedHabitId] = useState('');

  const filteredEntries = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return [...journalEntries]
      .filter((entry) => {
        if (dateFilter && entry.date !== dateFilter) return false;
        if (!q) return true;
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.content.toLowerCase().includes(q) ||
          entry.date.includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));
  }, [journalEntries, searchText, dateFilter]);

  const openCreate = () => {
    setEditing(null);
    setEntryDate(today);
    setTitle('');
    setContent('');
    setPrompt(REFLECTION_PROMPTS[Math.floor(Math.random() * REFLECTION_PROMPTS.length)]);
    setMood('calm');
    setLinkedGoalId('');
    setLinkedHabitId('');
    setModalOpen(true);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditing(entry);
    setEntryDate(entry.date);
    setTitle(entry.title);
    setContent(entry.content);
    setPrompt(entry.reflectionPrompt || '');
    setMood(entry.mood || 'calm');
    setLinkedGoalId(entry.linkedGoalId || '');
    setLinkedHabitId(entry.linkedHabitId || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    await saveJournalEntry({
      id: editing?.id,
      date: entryDate || today,
      title: title.trim(),
      content: content.trim(),
      reflectionPrompt: prompt || undefined,
      mood,
      linkedGoalId: linkedGoalId || null,
      linkedHabitId: linkedHabitId || null,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#223027]">Private Journal</h1>
          <p className="text-sm text-[#5C6B61] mt-1 flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-[#6C8A63] shrink-0" />
            <span>Strictly private reflections isolated to your account UID.</span>
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>New Entry</span>
        </Button>
      </div>

      {/* Search & Date Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#7D8C82] absolute left-3.5 top-3" />
          <Input
            aria-label="Search journal entries"
            placeholder="Search reflections and personal notes..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="date"
            aria-label="Filter journal by date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-44"
          />
          {dateFilter && (
            <Button variant="ghost" size="sm" onClick={() => setDateFilter('')}>
              Clear date
            </Button>
          )}
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Your private journal is quiet"
          description="Write a daily reflection, capture study insights, or link notes to your habits and long-term goals."
          actionLabel="Write First Entry"
          onAction={openCreate}
        />
      ) : (
        <div className="space-y-4">
          {filteredEntries.map((entry) => {
            const goal = goals.find((g) => g.id === entry.linkedGoalId);
            const habit = habits.find((h) => h.id === entry.linkedHabitId);
            return (
              <Card key={entry.id} className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-[#5C6B61]">
                      {formatDisplayDate(entry.date, true)}
                      {entry.mood ? ` · Mood: ${entry.mood}` : ''}
                      {goal ? ` · Goal: ${goal.title}` : ''}
                      {habit ? ` · Habit: ${habit.name}` : ''}
                    </p>
                    <h2 className="font-display text-lg font-semibold text-[#223027] mt-1">
                      {entry.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(entry)}
                      aria-label={`Edit journal entry ${entry.title}`}
                      className="p-2 rounded-xl text-[#5C6B61] hover:bg-[#EFECE0] cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteJournalEntry(entry.id)}
                      aria-label={`Delete journal entry ${entry.title}`}
                      className="p-2 rounded-xl text-[#8A4D45] hover:bg-[#FDF2F0] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {entry.reflectionPrompt && (
                  <p className="text-xs italic text-[#6B7A70] mt-2">{entry.reflectionPrompt}</p>
                )}

                <p className="text-sm text-[#2A3930] mt-3 whitespace-pre-wrap leading-relaxed">
                  {entry.content}
                </p>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Journal Entry' : 'New Private Journal Entry'}
        description="Entries remain completely private and sync securely across your signed-in devices."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="j-date">Date</Label>
              <Input
                id="j-date"
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="j-mood">Mood</Label>
              <Select
                id="j-mood"
                value={mood}
                onChange={(e) => setMood(e.target.value as MoodType)}
              >
                {MOODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="j-title">Entry title</Label>
            <Input
              id="j-title"
              required
              maxLength={160}
              placeholder="e.g. Evening reflection on deep work"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label htmlFor="j-content" className="mb-0">
                Reflection
              </Label>
              <button
                type="button"
                onClick={() =>
                  setPrompt(
                    REFLECTION_PROMPTS[
                      (REFLECTION_PROMPTS.indexOf(prompt) + 1) % REFLECTION_PROMPTS.length
                    ]
                  )
                }
                className="text-[11px] font-medium text-[#34483C] hover:underline cursor-pointer"
              >
                Shuffle prompt
              </button>
            </div>
            {prompt && <p className="text-xs italic text-[#6B7A70] mb-2">{prompt}</p>}
            <Textarea
              id="j-content"
              required
              maxLength={12000}
              className="min-h-[160px]"
              placeholder="Write freely..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="j-goal">Link to goal (optional)</Label>
              <Select
                id="j-goal"
                value={linkedGoalId}
                onChange={(e) => setLinkedGoalId(e.target.value)}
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
              <Label htmlFor="j-habit">Link to habit (optional)</Label>
              <Select
                id="j-habit"
                value={linkedHabitId}
                onChange={(e) => setLinkedHabitId(e.target.value)}
              >
                <option value="">None</option>
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EFECE0]">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Save Entry'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
