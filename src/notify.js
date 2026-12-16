import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const NOTIF_ID = 1001;

function isNative() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function notificationsNative() {
  return isNative();
}

export async function reminderPermission() {
  if (!isNative()) return { native: false, granted: false };
  try {
    const perm = await LocalNotifications.checkPermissions();
    return { native: true, granted: perm.display === 'granted' };
  } catch {
    return { native: true, granted: false };
  }
}

export async function requestReminderPermission() {
  if (!isNative()) return { native: false, granted: false };
  try {
    const perm = await LocalNotifications.requestPermissions();
    return { native: true, granted: perm.display === 'granted' };
  } catch {
    return { native: true, granted: false };
  }
}

// Bagha owns ids NOTIF_ID .. NOTIF_ID + 98. 1001 was the old repeating reminder.
const isOurs = (id) => id >= NOTIF_ID && id < NOTIF_ID + 99;

export async function cancelDailyReminder() {
  if (!isNative()) return;
  try {
    const pending = await LocalNotifications.getPending();
    const ours = (pending.notifications || []).filter((n) => isOurs(n.id));
    if (ours.length) await LocalNotifications.cancel({ notifications: ours.map((n) => ({ id: n.id })) });
  } catch {
    /* ignore */
  }
}

/**
 * Replace Bagha's pending reminders with `list` (from planReminders).
 * Each item: { id, at: Date, title, body }.
 */
export async function scheduleReminders(list) {
  if (!isNative()) return { native: false, scheduled: false };
  try {
    await cancelDailyReminder();
    if (!list || !list.length) return { native: true, scheduled: false };
    await LocalNotifications.schedule({
      notifications: list.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        schedule: { at: n.at, allowWhileIdle: true },
      })),
    });
    return { native: true, scheduled: true, count: list.length };
  } catch {
    return { native: true, scheduled: false };
  }
}

export function onNotificationTap(handler) {
  if (!isNative()) return () => {};
  let sub;
  LocalNotifications.addListener('localNotificationActionPerformed', handler)
    .then((s) => {
      sub = s;
    })
    .catch(() => {});
  return () => {
    if (sub && sub.remove) sub.remove();
  };
}
