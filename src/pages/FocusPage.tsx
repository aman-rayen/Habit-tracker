import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatDisplayDate, toDateKey } from '../utils/dateUtils';
import type { FocusModeType } from '../types';
import { Button, Card, Input, Label, Select } from '../components/ui/primitives';

export function FocusPage() {
  const { focusSessions, habits, goals, settings, recordFocusSession, pushToast } = useApp();

  const today = toDateKey();
  const [mode, setMode] = useState<FocusModeType>('pomodoro');
  const [customMinutes, setCustomMinutes] = useState<number>(40);
  const [linkedHabitId, setLinkedHabitId] = useState<string>('');
  const [linkedGoalId, setLinkedGoalId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [imgError, setImgError] = useState(false);

  const getPlannedMinutes = useCallback(
    (m: FocusModeType, customVal: number) => {
      if (m === 'pomodoro') return settings.focusDefaults.pomodoroMinutes || 25;
      if (m === 'short_break') return settings.focusDefaults.shortBreakMinutes || 5;
      if (m === 'long_break') return settings.focusDefaults.longBreakMinutes || 15;
      return Math.max(1, Math.min(180, customVal || 40));
    },
    [settings.focusDefaults]
  );

  const plannedMinutes = getPlannedMinutes(mode, customMinutes);
  const totalMs = plannedMinutes * 60_000;

  // Wall-clock accurate timer state (remains exact when tab is backgrounded or screen locked)
  const [status, setStatus] = useState<'idle' | 'running' | 'paused'>('idle');
  const [remainingMs, setRemainingMs] = useState<number>(totalMs);
  const remainingMsRef = useRef<number>(totalMs);
  const targetEndMsRef = useRef<number | null>(null);
  const sessionStartIsoRef = useRef<string | null>(null);
  const completedFlagRef = useRef<boolean>(false);

  // Sync remainingMs when user switches mode while idle
  useEffect(() => {
    if (status === 'idle') {
      const nextMs = plannedMinutes * 60_000;
      remainingMsRef.current = nextMs;
      setRemainingMs(nextMs);
    }
  }, [plannedMinutes, status]);

  const finishSession = useCallback(
    async (wasFullCompletion: boolean) => {
      if (completedFlagRef.current) return;
      completedFlagRef.current = true;
      targetEndMsRef.current = null;
      setStatus('idle');

      const startedIso = sessionStartIsoRef.current || new Date().toISOString();
      const endedIso = new Date().toISOString();
      const elapsedMinutes = wasFullCompletion
        ? plannedMinutes
        : Math.max(1, Math.round((totalMs - remainingMsRef.current) / 60_000));

      const resetMs = plannedMinutes * 60_000;
      remainingMsRef.current = resetMs;
      setRemainingMs(resetMs);
      sessionStartIsoRef.current = null;

      await recordFocusSession({
        date: toDateKey(),
        mode,
        plannedMinutes,
        actualMinutes: elapsedMinutes,
        completed: wasFullCompletion || elapsedMinutes >= 1,
        startedAt: startedIso,
        endedAt: endedIso,
        linkedHabitId: linkedHabitId || null,
        linkedGoalId: linkedGoalId || null,
        note: note.trim() || undefined,
      });

      if (wasFullCompletion && typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          try {
            new Notification('Focus session complete', {
              body: `Finished ${plannedMinutes} minutes in Verdant.`,
              icon: '/icons/verdant-icon.svg',
            });
          } catch {
            // Safe ignore
          }
        }
      }
      setNote('');
    },
    [plannedMinutes, totalMs, recordFocusSession, mode, linkedHabitId, linkedGoalId, note]
  );

  // Recompute remaining time strictly from Date.now() delta (never relies solely on interval counts)
  useEffect(() => {
    if (status !== 'running' || targetEndMsRef.current === null) return;

    const reconcile = () => {
      if (targetEndMsRef.current === null) return;
      const diff = targetEndMsRef.current - Date.now();
      if (diff <= 0) {
        remainingMsRef.current = 0;
        setRemainingMs(0);
        finishSession(true);
      } else {
        remainingMsRef.current = diff;
        setRemainingMs(diff);
      }
    };

    reconcile();
    const id = window.setInterval(reconcile, 500);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') reconcile();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [status, finishSession]);

  const handleStart = () => {
    completedFlagRef.current = false;
    if (status === 'idle') {
      const startMs = plannedMinutes * 60_000;
      sessionStartIsoRef.current = new Date().toISOString();
      targetEndMsRef.current = Date.now() + startMs;
      remainingMsRef.current = startMs;
      setRemainingMs(startMs);
    } else if (status === 'paused') {
      targetEndMsRef.current = Date.now() + remainingMsRef.current;
    }
    setStatus('running');
  };

  const handlePause = () => {
    if (targetEndMsRef.current !== null) {
      const diff = Math.max(0, targetEndMsRef.current - Date.now());
      remainingMsRef.current = diff;
      setRemainingMs(diff);
      targetEndMsRef.current = null;
    }
    setStatus('paused');
  };

  const handleReset = () => {
    targetEndMsRef.current = null;
    sessionStartIsoRef.current = null;
    completedFlagRef.current = false;
    setStatus('idle');
    const resetMs = plannedMinutes * 60_000;
    remainingMsRef.current = resetMs;
    setRemainingMs(resetMs);
  };

  const handleCompleteNow = () => {
    if (status === 'idle') {
      pushToast('Start a session first', 'Press Start to track your focus duration.', 'info');
      return;
    }
    finishSession(false);
  };

  const selectMode = (nextMode: FocusModeType) => {
    handleReset();
    setMode(nextMode);
  };

  const totalSeconds = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const progressFraction = totalMs > 0 ? Math.max(0, Math.min(1, 1 - remainingMs / totalMs)) : 0;

  const todayFocusMinutes = useMemo(
    () =>
      focusSessions
        .filter((s) => s.date === today && (s.mode === 'pomodoro' || s.mode === 'custom'))
        .reduce((acc, s) => acc + s.actualMinutes, 0),
    [focusSessions, today]
  );

  const sortedHistory = useMemo(
    () => [...focusSessions].sort((a, b) => b.endedAt.localeCompare(a.endedAt)).slice(0, 20),
    [focusSessions]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#223027]">Focus Mode</h1>
          <p className="text-sm text-[#5C6B61] mt-1">
            Calm Pomodoro and custom sessions synchronized to wall-clock time so locking your screen never drifts the timer.
          </p>
        </div>
        <div className="text-sm text-[#34483C] font-medium tabular-nums">
          Today&apos;s focus: <strong>{todayFocusMinutes} min</strong>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Timer Card */}
        <Card className="xl:col-span-7 overflow-hidden">
          <div className="relative h-36 bg-[#EFECE0] overflow-hidden">
            {!imgError ? (
              <img
                src="/src/assets/images/focus_zen_botanical_1796611508303.jpg"
                alt="Minimalist sage leaves and smooth river pebbles botanical watercolor"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover opacity-90"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-[#E8F0E5] to-[#F9ECE4]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#FCFBF6] via-transparent to-transparent" />
          </div>

          <div className="px-6 pb-8 -mt-6 relative z-10 flex flex-col items-center text-center">
            {/* Mode Segmented Selector */}
            <div className="flex flex-wrap justify-center gap-1 p-1 rounded-xl bg-[#EFECE0] mb-6">
              {(
                [
                  ['pomodoro', 'Pomodoro'],
                  ['custom', 'Custom'],
                  ['short_break', 'Short Break'],
                  ['long_break', 'Long Break'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => selectMode(k)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    mode === k
                      ? 'bg-[#FCFBF6] text-[#223027] shadow-xs font-semibold'
                      : 'text-[#5C6B61] hover:text-[#223027]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === 'custom' && status === 'idle' && (
              <div className="flex items-center gap-2 mb-5">
                <Label htmlFor="custom-min" className="mb-0">
                  Duration (minutes):
                </Label>
                <Input
                  id="custom-min"
                  type="number"
                  min={1}
                  max={180}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Math.max(1, Number(e.target.value)))}
                  className="w-24 text-center tabular-nums"
                />
              </div>
            )}

            {/* SVG Progress Ring + Clock */}
            <div className="relative h-56 w-56 flex items-center justify-center my-2">
              <svg viewBox="0 0 220 220" className="h-56 w-56 -rotate-90">
                <circle cx="110" cy="110" r="96" fill="none" stroke="#EAE5D7" strokeWidth="8" />
                <circle
                  cx="110"
                  cy="110"
                  r="96"
                  fill="none"
                  stroke="#34483C"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${progressFraction * 603.19} 603.19`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  data-testid="focus-clock"
                  className="font-mono text-5xl font-semibold text-[#223027] tabular-nums tracking-tight"
                >
                  {formattedClock}
                </span>
                <span className="text-xs text-[#5C6B61] mt-2 capitalize">
                  {status === 'idle' ? 'Ready to begin' : status}
                </span>
              </div>
            </div>

            {/* Timer Controls */}
            <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
              {status !== 'running' ? (
                <Button size="lg" onClick={handleStart}>
                  <Play className="h-4 w-4" />
                  <span>{status === 'paused' ? 'Resume' : 'Start Focus'}</span>
                </Button>
              ) : (
                <Button size="lg" variant="peach" onClick={handlePause}>
                  <Pause className="h-4 w-4" />
                  <span>Pause</span>
                </Button>
              )}

              <Button size="lg" variant="outline" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </Button>

              {status !== 'idle' && (
                <Button size="lg" variant="secondary" onClick={handleCompleteNow}>
                  <Check className="h-4 w-4" />
                  <span>Finish & Log</span>
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Link Session & History */}
        <div className="xl:col-span-5 space-y-6">
          <Card className="p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#223027]">
              Session Context
            </h2>
            <div>
              <Label htmlFor="focus-habit">Link to habit (optional)</Label>
              <Select
                id="focus-habit"
                value={linkedHabitId}
                onChange={(e) => setLinkedHabitId(e.target.value)}
              >
                <option value="">None</option>
                {habits
                  .filter((h) => h.status === 'active')
                  .map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="focus-goal">Link to goal (optional)</Label>
              <Select
                id="focus-goal"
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
              <Label htmlFor="focus-note">Intention / note</Label>
              <Input
                id="focus-note"
                maxLength={500}
                placeholder="What are you focusing on?"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-semibold text-[#223027]">
                Recent Focus History
              </h2>
              <Timer className="h-4 w-4 text-[#6C8A63]" />
            </div>

            {sortedHistory.length === 0 ? (
              <p className="text-sm text-[#5C6B61] py-4">
                Completed Pomodoro and custom focus sessions will appear here.
              </p>
            ) : (
              <div className="divide-y divide-[#EFECE0] max-h-80 overflow-y-auto">
                {sortedHistory.map((s) => {
                  const habit = habits.find((h) => h.id === s.linkedHabitId);
                  const goal = goals.find((g) => g.id === s.linkedGoalId);
                  return (
                    <div key={s.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#223027] capitalize">
                          {s.mode.replace('_', ' ')} · {s.actualMinutes} min
                        </p>
                        <p className="text-xs text-[#6B7A70] truncate">
                          {formatDisplayDate(s.date)}
                          {habit ? ` · ${habit.name}` : ''}
                          {goal ? ` · ${goal.title}` : ''}
                          {s.note ? ` · ${s.note}` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
