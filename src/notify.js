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

export async function cancelDailyReminder() {
  if (!isNative()) return;
  try {
    const pending = await LocalNotifications.getPending();
    const ours = (pending.notifications || []).filter((n) => n.id === NOTIF_ID);
    if (ours.length) await LocalNotifications.cancel({ notifications: ours.map((n) => ({ id: n.id })) });
  } catch {
    /* ignore */
  }
}

export async function scheduleDailyReminder({ enabled, hour, minute, title, body }) {
  if (!isNative()) return { native: false, scheduled: false };
  try {
    await cancelDailyReminder();
    if (!enabled) return { native: true, scheduled: false };
    const h = Math.max(0, Math.min(23, Number(hour) || 0));
    const m = Math.max(0, Math.min(59, Number(minute) || 0));
    await LocalNotifications.schedule({
      notifications: [
        {
          id: NOTIF_ID,
          title: title || 'Bagha is ready',
          body: body || 'Today’s lesson is waiting. Just 3 minutes.',
          schedule: {
            on: { hour: h, minute: m },
            allowWhileIdle: true,
          },
        },
      ],
    });
    return { native: true, scheduled: true };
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
