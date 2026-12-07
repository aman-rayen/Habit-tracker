import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Reminder } from '../../types';

export type NotificationPlatform = 'android_native' | 'web_browser' | 'unsupported';

export function getNotificationPlatform(): NotificationPlatform {
  if (Capacitor.isNativePlatform()) return 'android_native';
  if (typeof window !== 'undefined' && 'Notification' in window) return 'web_browser';
  return 'unsupported';
}

export async function getNotificationPermissionStatus(): Promise<'granted' | 'denied' | 'prompt' | 'unsupported'> {
  const platform = getNotificationPlatform();
  if (platform === 'android_native') {
    try {
      const res = await LocalNotifications.checkPermissions();
      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'unsupported';
    }
  }
  if (platform === 'web_browser') {
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    return 'prompt';
  }
  return 'unsupported';
}

export async function requestNotificationPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  const platform = getNotificationPlatform();
  if (platform === 'android_native') {
    try {
      const res = await LocalNotifications.requestPermissions();
      return res.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'unsupported';
    }
  }
  if (platform === 'web_browser') {
    const res = await Notification.requestPermission();
    return res === 'granted' ? 'granted' : 'denied';
  }
  return 'unsupported';
}

// Track browser timeouts so edits/deletions cleanly cancel previous timers
const webTimers = new Map<string, number>();

function computeNextTriggerDate(reminder: Reminder): Date | null {
  if (!reminder.enabled) return null;

  if (reminder.snoozedUntil) {
    const snoozeDt = new Date(reminder.snoozedUntil);
    if (snoozeDt.getTime() > Date.now()) {
      return snoozeDt;
    }
  }

  const [hourStr, minStr] = reminder.time.split(':');
  const hour = Number(hourStr) || 9;
  const minute = Number(minStr) || 0;
  const now = new Date();

  if (reminder.recurrence === 'once' && reminder.date) {
    const [y, m, d] = reminder.date.split('-').map(Number);
    const target = new Date(y, (m || 1) - 1, d || 1, hour, minute, 0, 0);
    return target.getTime() > now.getTime() ? target : null;
  }

  if (reminder.recurrence === 'daily') {
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
    if (target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1);
    }
    return target;
  }

  if (reminder.recurrence === 'weekdays') {
    const days = reminder.weekdays.length > 0 ? reminder.weekdays : [1, 2, 3, 4, 5];
    for (let offset = 0; offset <= 7; offset++) {
      const candidate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + offset,
        hour,
        minute,
        0,
        0
      );
      if (candidate.getTime() > now.getTime() && days.includes(candidate.getDay())) {
        return candidate;
      }
    }
  }

  return null;
}

export async function cancelScheduledReminder(reminder: Pick<Reminder, 'id' | 'notificationId'>): Promise<void> {
  const existingTimer = webTimers.get(reminder.id);
  if (existingTimer !== undefined) {
    window.clearTimeout(existingTimer);
    webTimers.delete(reminder.id);
  }

  if (getNotificationPlatform() === 'android_native') {
    try {
      // Cancel primary ID and weekday slot IDs (notificationId * 10 + 0..6)
      const ids = [{ id: reminder.notificationId }];
      for (let d = 0; d < 7; d++) {
        ids.push({ id: (reminder.notificationId % 100000000) * 10 + d });
      }
      await LocalNotifications.cancel({ notifications: ids });
    } catch {
      // Safe fallback when plugin not bound
    }
  }
}

export async function scheduleReminderNotification(reminder: Reminder): Promise<void> {
  // Always cancel prior schedule first to avoid duplicate alerts
  await cancelScheduledReminder(reminder);

  if (!reminder.enabled) return;

  const platform = getNotificationPlatform();

  if (platform === 'android_native') {
    const perm = await getNotificationPermissionStatus();
    if (perm !== 'granted') return;

    const [hourStr, minStr] = reminder.time.split(':');
    const hour = Number(hourStr) || 9;
    const minute = Number(minStr) || 0;

    try {
      if (reminder.snoozedUntil && new Date(reminder.snoozedUntil).getTime() > Date.now()) {
        await LocalNotifications.schedule({
          notifications: [
            {
              id: reminder.notificationId,
              title: reminder.title,
              body: reminder.message || 'Reminder from Verdant',
              schedule: { at: new Date(reminder.snoozedUntil), allowWhileIdle: true },
            },
          ],
        });
        return;
      }

      if (reminder.recurrence === 'daily') {
        await LocalNotifications.schedule({
          notifications: [
            {
              id: reminder.notificationId,
              title: reminder.title,
              body: reminder.message || 'Daily reminder from Verdant',
              schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true },
            },
          ],
        });
      } else if (reminder.recurrence === 'weekdays') {
        const days = reminder.weekdays.length > 0 ? reminder.weekdays : [1, 2, 3, 4, 5];
        // Capacitor weekday uses 1=Sunday .. 7=Saturday
        await LocalNotifications.schedule({
          notifications: days.map((d) => ({
            id: (reminder.notificationId % 100000000) * 10 + d,
            title: reminder.title,
            body: reminder.message || 'Scheduled reminder from Verdant',
            schedule: { on: { weekday: d + 1, hour, minute }, repeats: true, allowWhileIdle: true },
          })),
        });
      } else {
        const nextAt = computeNextTriggerDate(reminder);
        if (nextAt) {
          await LocalNotifications.schedule({
            notifications: [
              {
                id: reminder.notificationId,
                title: reminder.title,
                body: reminder.message || 'One-time reminder from Verdant',
                schedule: { at: nextAt, allowWhileIdle: true },
              },
            ],
          });
        }
      }
    } catch {
      // Handled gracefully if Android alarms restricted
    }
    return;
  }

  if (platform === 'web_browser' && Notification.permission === 'granted') {
    const nextAt = computeNextTriggerDate(reminder);
    if (!nextAt) return;
    const delayMs = nextAt.getTime() - Date.now();
    // Browser setTimeout max safe 32-bit int (~24.8 days)
    if (delayMs > 0 && delayMs < 2147483000) {
      const timerId = window.setTimeout(() => {
        try {
          new Notification(reminder.title, {
            body: reminder.message || 'Scheduled Verdant reminder',
            icon: '/icons/verdant-icon.svg',
            tag: reminder.id,
          });
        } catch {
          // Ignore if browser tab background restriction blocks notification
        }
        webTimers.delete(reminder.id);
      }, delayMs);
      webTimers.set(reminder.id, timerId);
    }
  }
}

export async function sendTestNotification(): Promise<boolean> {
  const platform = getNotificationPlatform();
  if (platform === 'android_native') {
    const perm = await requestNotificationPermission();
    if (perm !== 'granted') return false;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 999999,
          title: 'Verdant Notifications Active',
          body: 'Your local reminders are ready on Android.',
          schedule: { at: new Date(Date.now() + 1500) },
        },
      ],
    });
    return true;
  }
  if (platform === 'web_browser') {
    const perm = await requestNotificationPermission();
    if (perm !== 'granted') return false;
    new Notification('Verdant Notifications Active', {
      body: 'Browser reminders will appear while Verdant is open.',
      icon: '/icons/verdant-icon.svg',
    });
    return true;
  }
  return false;
}
