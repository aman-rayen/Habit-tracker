import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Cloud,
  Download,
  Edit3,
  LogOut,
  Plus,
  RefreshCw,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  getNotificationPermissionStatus,
  getNotificationPlatform,
  requestNotificationPermission,
  sendTestNotification,
} from '../services/notifications/notificationService';
import {
  buildActivityHistoryCsv,
  validateBackupJson,
  type BackupValidationResult,
} from '../utils/backupValidator';
import { toDateKey, WEEKDAY_NAMES } from '../utils/dateUtils';
import type { Reminder, ReminderRecurrence } from '../types';
import {
  Button,
  Card,
  Input,
  Label,
  Modal,
  Select,
  Switch,
  Textarea,
} from '../components/ui/primitives';

export function SettingsPage() {
  const {
    profile,
    settings,
    reminders,
    habits,
    tasks,
    syncStatus,
    isDemoMode,
    updateUserProfile,
    updateSettings,
    saveReminder,
    deleteReminder,
    snoozeReminder,
    getExportSnapshot,
    restoreFromBackup,
    loadSampleDataIntoWorkspace,
    syncNow,
    exitSession,
    pushToast,
  } = useApp();

  // Profile fields
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [bio, setBio] = useState(profile?.bio || '');

  useEffect(() => {
    setDisplayName(profile?.displayName || '');
    setBio(profile?.bio || '');
  }, [profile]);

  // Notification permission status
  const [notifPerm, setNotifPerm] = useState<'granted' | 'denied' | 'prompt' | 'unsupported'>('prompt');
  const notifPlatform = getNotificationPlatform();

  useEffect(() => {
    getNotificationPermissionStatus().then(setNotifPerm);
  }, []);

  // Reminder modal state
  const [remModalOpen, setRemModalOpen] = useState(false);
  const [editingRem, setEditingRem] = useState<Reminder | null>(null);
  const [remTitle, setRemTitle] = useState('');
  const [remMessage, setRemMessage] = useState('');
  const [remTime, setRemTime] = useState('09:00');
  const [remRecurrence, setRemRecurrence] = useState<ReminderRecurrence>('daily');
  const [remDate, setRemDate] = useState(toDateKey());
  const [remWeekdays, setRemWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [remHabitId, setRemHabitId] = useState('');
  const [remTaskId, setRemTaskId] = useState('');

  // Backup import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importPreview, setImportPreview] = useState<BackupValidationResult | null>(null);
  const [restoring, setRestoring] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    await updateUserProfile({ displayName: displayName.trim(), bio: bio.trim() });
  };

  const handleRequestNotifications = async () => {
    const res = await requestNotificationPermission();
    setNotifPerm(res);
    pushToast(
      res === 'granted' ? 'Notifications enabled' : 'Permission not granted',
      res === 'granted'
        ? 'Reminders can now alert you on this device.'
        : 'Enable notifications in your browser or Android app settings.',
      res === 'granted' ? 'success' : 'warning'
    );
  };

  const handleTestNotification = async () => {
    const ok = await sendTestNotification();
    if (ok) {
      pushToast('Test notification sent', 'Check your system notification tray.', 'success');
    } else {
      pushToast('Notifications blocked or unsupported', 'Grant permission first to test.', 'warning');
    }
  };

  const openCreateReminder = () => {
    setEditingRem(null);
    setRemTitle('');
    setRemMessage('');
    setRemTime('09:00');
    setRemRecurrence('daily');
    setRemDate(toDateKey());
    setRemWeekdays([1, 2, 3, 4, 5]);
    setRemHabitId('');
    setRemTaskId('');
    setRemModalOpen(true);
  };

  const openEditReminder = (r: Reminder) => {
    setEditingRem(r);
    setRemTitle(r.title);
    setRemMessage(r.message);
    setRemTime(r.time);
    setRemRecurrence(r.recurrence);
    setRemDate(r.date || toDateKey());
    setRemWeekdays(r.weekdays.length ? r.weekdays : [1, 2, 3, 4, 5]);
    setRemHabitId(r.linkedHabitId || '');
    setRemTaskId(r.linkedTaskId || '');
    setRemModalOpen(true);
  };

  const handleSubmitReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    await saveReminder({
      id: editingRem?.id,
      notificationId: editingRem?.notificationId,
      title: remTitle.trim(),
      message: remMessage.trim(),
      time: remTime,
      date: remRecurrence === 'once' ? remDate : null,
      recurrence: remRecurrence,
      weekdays: remRecurrence === 'weekdays' ? remWeekdays : [0, 1, 2, 3, 4, 5, 6],
      enabled: editingRem?.enabled ?? true,
      snoozedUntil: null,
      linkedHabitId: remHabitId || null,
      linkedTaskId: remTaskId || null,
    });
    setRemModalOpen(false);
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const snap = getExportSnapshot();
    downloadFile(
      JSON.stringify(snap, null, 2),
      `verdant-backup-${toDateKey()}.json`,
      'application/json'
    );
    pushToast('JSON backup exported', 'Store this file safely for full restoration.', 'success');
  };

  const handleExportCsv = () => {
    const snap = getExportSnapshot();
    const csv = buildActivityHistoryCsv(snap);
    downloadFile(csv, `verdant-activity-history-${toDateKey()}.csv`, 'text/csv;charset=utf-8;');
    pushToast('CSV history exported', 'Includes dated habit, task, and focus logs.', 'success');
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const validation = validateBackupJson(text);
    setImportPreview(validation);
    e.target.value = '';
  };

  const handleConfirmRestore = async () => {
    if (!importPreview?.valid || !importPreview.data) return;
    setRestoring(true);
    try {
      await restoreFromBackup(importPreview.data);
      setImportPreview(null);
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#223027]">Settings & Reminders</h1>
        <p className="text-sm text-[#5C6B61] mt-1">
          Manage your personal profile, Android/web reminders, light-theme accent, dashboard widgets, and portable backups.
        </p>
      </div>

      {/* 1. Reminders & Notifications Manager */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#223027] flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#34483C]" />
              <span>Reminders & Notifications</span>
            </h2>
            <p className="text-xs text-[#5C6B61] mt-0.5">
              One-time, daily, or weekday reminders. Edits and deletions automatically cancel previous device alerts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={handleRequestNotifications}>
              Permission: {notifPerm}
            </Button>
            <Button size="sm" variant="secondary" onClick={handleTestNotification}>
              Test Alert
            </Button>
            <Button size="sm" onClick={openCreateReminder}>
              <Plus className="h-4 w-4" />
              <span>Add Reminder</span>
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between py-2.5 px-4 rounded-xl bg-[#F5F2E7]">
          <div>
            <p className="text-sm font-medium text-[#223027]">Enable local reminder scheduling</p>
            <p className="text-xs text-[#5C6B61]">
              Detected platform: {notifPlatform === 'android_native' ? 'Android Capacitor Native' : notifPlatform === 'web_browser' ? 'Web Browser Notifications' : 'Unsupported'}
            </p>
          </div>
          <Switch
            checked={settings.notificationsEnabled}
            onCheckedChange={(checked) => updateSettings({ notificationsEnabled: checked })}
            ariaLabel="Enable local reminder scheduling"
          />
        </div>

        {reminders.length === 0 ? (
          <p className="text-sm text-[#5C6B61] py-3">
            No reminders yet. Add a daily morning check-in or weekday study reminder.
          </p>
        ) : (
          <div className="divide-y divide-[#EFECE0]">
            {reminders.map((rem) => (
              <div
                key={rem.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#223027]">{rem.title}</p>
                  <p className="text-xs text-[#5C6B61] tabular-nums">
                    {rem.time} ·{' '}
                    {rem.recurrence === 'once'
                      ? `Once on ${rem.date}`
                      : rem.recurrence === 'daily'
                      ? 'Every day'
                      : rem.weekdays.map((d) => WEEKDAY_NAMES[d]).join(', ')}
                    {rem.message ? ` · ${rem.message}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => snoozeReminder(rem, 15)}
                  >
                    Snooze 15m
                  </Button>
                  <Switch
                    checked={rem.enabled}
                    onCheckedChange={(enabled) => saveReminder({ ...rem, enabled })}
                    ariaLabel={`Toggle reminder ${rem.title}`}
                  />
                  <button
                    type="button"
                    onClick={() => openEditReminder(rem)}
                    aria-label={`Edit reminder ${rem.title}`}
                    className="p-2 rounded-lg text-[#5C6B61] hover:bg-[#EFECE0] cursor-pointer"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteReminder(rem)}
                    aria-label={`Delete reminder ${rem.title}`}
                    className="p-2 rounded-lg text-[#8A4D45] hover:bg-[#FDF2F0] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Transparent Platform Limitations Guide */}
        <div className="rounded-xl bg-[#F7F4EA] border border-[#E6E1D3] p-4 text-xs text-[#44564B] space-y-1.5 leading-relaxed">
          <p className="font-semibold text-[#223027] flex items-center gap-1.5">
            <Smartphone className="h-3.5 w-3.5 text-[#34483C]" />
            <span>Notification Delivery Notes (Android & Web)</span>
          </p>
          <p>
            <strong>Android APK (Capacitor Local Notifications):</strong> Reminders are scheduled locally on your phone and can fire when the app is closed, subject to Android battery optimization and Doze restrictions. For most reliable timing, set Verdant to &ldquo;Unrestricted&rdquo; battery usage in Android Settings &rarr; Apps &rarr; Verdant &rarr; Battery.
          </p>
          <p>
            <strong>Web Browser (Laptop):</strong> Standard browser notifications require the Verdant tab or browser process to remain open; closed browsers cannot reliably execute local JavaScript timers without a paid push server.
          </p>
        </div>
      </Card>

      {/* 2. Profile & Account + Light-Theme Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="p-6 lg:col-span-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#223027]">Profile & Account</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <Label htmlFor="prof-name">Display name</Label>
              <Input
                id="prof-name"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="prof-email">Account email</Label>
              <Input
                id="prof-email"
                disabled
                value={profile?.email || 'local@verdant.app'}
              />
            </div>
            <div>
              <Label htmlFor="prof-bio">Personal motto / note</Label>
              <Textarea
                id="prof-bio"
                maxLength={500}
                placeholder="e.g. Small steady steps every morning"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <Button type="submit">Save Profile</Button>
              <Button type="button" variant="outline" onClick={exitSession}>
                <LogOut className="h-4 w-4" />
                <span>Log Out</span>
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-6 lg:col-span-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#223027]">
              Appearance & Focus Defaults
            </h2>
            <p className="text-xs text-[#5C6B61] mt-0.5">
              Choose a botanical light-theme accent palette and default Pomodoro durations.
            </p>
          </div>

          <div>
            <Label>Light-Theme Botanical Palette</Label>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  ['meadow', 'Meadow Sage', '#34483C', '#A8BFA0'],
                  ['terracotta', 'Warm Peach', '#593A2B', '#E9BFA7'],
                  ['eucalyptus', 'Eucalyptus', '#2D4A47', '#9BBAB4'],
                ] as const
              ).map(([key, label, swatch1, swatch2]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => updateSettings({ accentTheme: key })}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    settings.accentTheme === key
                      ? 'border-[#34483C] bg-[#E8F0E5]/50'
                      : 'border-[#E4DFCF] bg-white hover:bg-[#FAF8F0]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <span className="h-4 w-4 rounded-full" style={{ backgroundColor: swatch1 }} />
                    <span className="h-4 w-4 rounded-full" style={{ backgroundColor: swatch2 }} />
                  </div>
                  <p className="text-xs font-semibold text-[#223027]">{label}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div>
              <Label htmlFor="def-pomo">Pomodoro (m)</Label>
              <Input
                id="def-pomo"
                type="number"
                min={5}
                max={120}
                value={settings.focusDefaults.pomodoroMinutes}
                onChange={(e) =>
                  updateSettings({
                    focusDefaults: {
                      ...settings.focusDefaults,
                      pomodoroMinutes: Math.max(5, Number(e.target.value) || 25),
                    },
                  })
                }
              />
            </div>
            <div>
              <Label htmlFor="def-short">Short Break (m)</Label>
              <Input
                id="def-short"
                type="number"
                min={1}
                max={30}
                value={settings.focusDefaults.shortBreakMinutes}
                onChange={(e) =>
                  updateSettings({
                    focusDefaults: {
                      ...settings.focusDefaults,
                      shortBreakMinutes: Math.max(1, Number(e.target.value) || 5),
                    },
                  })
                }
              />
            </div>
            <div>
              <Label htmlFor="def-long">Long Break (m)</Label>
              <Input
                id="def-long"
                type="number"
                min={5}
                max={60}
                value={settings.focusDefaults.longBreakMinutes}
                onChange={(e) =>
                  updateSettings({
                    focusDefaults: {
                      ...settings.focusDefaults,
                      longBreakMinutes: Math.max(5, Number(e.target.value) || 15),
                    },
                  })
                }
              />
            </div>
          </div>

          {/* Sync Status Summary */}
          <div className="pt-3 border-t border-[#EFECE0] flex items-center justify-between text-xs text-[#5C6B61]">
            <div className="flex items-center gap-2">
              <Cloud className="h-4 w-4 text-[#6C8A63]" />
              <span>
                {isDemoMode
                  ? 'Local preview storage'
                  : syncStatus.isOnline
                  ? `Cloud sync active · ${syncStatus.pendingWrites} pending`
                  : `Offline · ${syncStatus.pendingWrites} changes queued`}
              </span>
            </div>
            {!isDemoMode && (
              <Button size="sm" variant="ghost" onClick={syncNow}>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Sync now</span>
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* 3. Data Export & Backup Restoration */}
      <Card className="p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#223027]">
            Data Export & Backup Restoration
          </h2>
          <p className="text-xs text-[#5C6B61] mt-0.5 max-w-3xl leading-relaxed">
            Your data belongs strictly to you. Export a complete JSON archive (habits, historical records, tasks, goals, milestones, resources, journal, focus sessions, reminders, and garden progress) or a spreadsheet-ready CSV log. Restoring validates schema integrity and merges by deterministic ID while keeping newer timestamps to prevent duplicates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={handleExportJson}>
            <Download className="h-4 w-4" />
            <span>Export Full JSON Backup</span>
          </Button>
          <Button variant="secondary" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            <span>Export History CSV</span>
          </Button>
          <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" />
            <span>Restore from JSON Backup</span>
          </Button>
          <Button variant="ghost" onClick={loadSampleDataIntoWorkspace}>
            Load Sample Dataset
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChosen}
            className="hidden"
          />
        </div>

        {importPreview && (
          <div className="rounded-xl border border-[#DDD6C4] bg-[#F7F4EA] p-4 space-y-3">
            {importPreview.valid && importPreview.summary ? (
              <>
                <p className="text-sm font-semibold text-[#223027]">
                  Backup file verified and ready to merge
                </p>
                <p className="text-xs text-[#5C6B61] tabular-nums">
                  {importPreview.summary.habits} habits · {importPreview.summary.habitRecords} habit logs ·{' '}
                  {importPreview.summary.tasks} tasks · {importPreview.summary.goals} goals ·{' '}
                  {importPreview.summary.resources} resources · {importPreview.summary.journalEntries} journal entries ·{' '}
                  {importPreview.summary.focusSessions} focus sessions
                </p>
                <div className="flex gap-2">
                  <Button size="sm" disabled={restoring} onClick={handleConfirmRestore}>
                    {restoring ? 'Restoring...' : 'Confirm Safe Merge Restore'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setImportPreview(null)}>
                    Cancel
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-[#8A4D45]">Invalid backup file</p>
                <ul className="list-disc pl-5 text-xs text-[#7D2F26] space-y-1">
                  {importPreview.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
                <Button size="sm" variant="outline" onClick={() => setImportPreview(null)}>
                  Dismiss
                </Button>
              </>
            )}
          </div>
        )}
      </Card>

      {/* 4. Application Info */}
      <Card className="p-6">
        <h2 className="font-display text-base font-semibold text-[#223027]">About Verdant</h2>
        <p className="text-xs text-[#5C6B61] mt-1 leading-relaxed">
          Verdant v1.0.0 · Personal Habit Tracker &amp; Botanical Productivity System · Built with React, TypeScript, Tailwind CSS, Firebase Authentication, Cloud Firestore offline persistence, Recharts, and Capacitor for Android APK packaging at ₹0 hosting cost.
        </p>
      </Card>

      {/* Create / Edit Reminder Modal */}
      <Modal
        open={remModalOpen}
        onClose={() => setRemModalOpen(false)}
        title={editingRem ? 'Edit Reminder' : 'Schedule New Reminder'}
        description="Configure custom time, recurrence, and optional habit or task link."
      >
        <form onSubmit={handleSubmitReminder} className="space-y-4">
          <div>
            <Label htmlFor="rem-title">Reminder title</Label>
            <Input
              id="rem-title"
              required
              maxLength={120}
              placeholder="e.g. Evening SQL Practice"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="rem-msg">Message</Label>
            <Input
              id="rem-msg"
              maxLength={300}
              placeholder="Gentle nudge shown in the notification"
              value={remMessage}
              onChange={(e) => setRemMessage(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="rem-time">Time</Label>
              <Input
                id="rem-time"
                type="time"
                required
                value={remTime}
                onChange={(e) => setRemTime(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="rem-rec">Frequency</Label>
              <Select
                id="rem-rec"
                value={remRecurrence}
                onChange={(e) => setRemRecurrence(e.target.value as ReminderRecurrence)}
              >
                <option value="daily">Daily recurring</option>
                <option value="weekdays">Selected weekdays</option>
                <option value="once">One-time reminder</option>
              </Select>
            </div>
          </div>

          {remRecurrence === 'once' && (
            <div>
              <Label htmlFor="rem-date">Date</Label>
              <Input
                id="rem-date"
                type="date"
                required
                value={remDate}
                onChange={(e) => setRemDate(e.target.value)}
              />
            </div>
          )}

          {remRecurrence === 'weekdays' && (
            <div>
              <Label>Active weekdays</Label>
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAY_NAMES.map((day, idx) => {
                  const active = remWeekdays.includes(idx);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setRemWeekdays((prev) => {
                          const exists = prev.includes(idx);
                          const next = exists
                            ? prev.filter((d) => d !== idx)
                            : [...prev, idx].sort();
                          return next.length ? next : [idx];
                        })
                      }
                      className={`h-9 rounded-lg text-xs font-medium cursor-pointer ${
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
              <Label htmlFor="rem-habit">Link habit (optional)</Label>
              <Select
                id="rem-habit"
                value={remHabitId}
                onChange={(e) => setRemHabitId(e.target.value)}
              >
                <option value="">None</option>
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="rem-task">Link task (optional)</Label>
              <Select
                id="rem-task"
                value={remTaskId}
                onChange={(e) => setRemTaskId(e.target.value)}
              >
                <option value="">None</option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EFECE0]">
            <Button variant="outline" onClick={() => setRemModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingRem ? 'Update Reminder' : 'Schedule Reminder'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
