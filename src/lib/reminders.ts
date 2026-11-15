import { readOffline, saveOffline } from "@/lib/offline";
import { readLocalUser } from "@/lib/localUser";
import type { Entry } from "@/data/schedule";

export type ReminderSettings = { enabled: boolean; minutesBefore: number };

/** Reminders always fire this many minutes before class. */
export const REMINDER_MINUTES = 5;
const DEFAULTS: ReminderSettings = { enabled: false, minutesBefore: REMINDER_MINUTES };

function keyFor(accountId?: string | null) {
  return `reminders:${accountId ?? readLocalUser()?.id ?? "default"}`;
}

export function readReminderSettings(accountId?: string | null): ReminderSettings {
  const saved = readOffline<ReminderSettings>(keyFor(accountId))?.value ?? {};
  return { ...DEFAULTS, ...saved, minutesBefore: REMINDER_MINUTES };
}

export function saveReminderSettings(value: ReminderSettings, accountId?: string | null) {
  saveOffline(keyFor(accountId), { ...value, minutesBefore: REMINDER_MINUTES });
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Classes today whose reminder time falls within the next lookahead window. */
export function upcomingReminders(entries: Entry[], minutesBefore: number, now = new Date()) {
  const today = DAY_NAMES[now.getDay()];
  return entries
    .filter((e) => e.day === today && e.kind !== "break" && e.subject)
    .map((e) => {
      const [h, m] = e.start_time.split(":").map((n) => parseInt(n, 10) || 0);
      const start = new Date(now);
      start.setHours(h ?? 0, m ?? 0, 0, 0);
      return { entry: e, start, fireAt: start.getTime() - minutesBefore * 60_000 };
    })
    .filter((r) => r.start.getTime() > now.getTime());
}

let swReady: Promise<ServiceWorkerRegistration | null> | null = null;

/** Register the service worker so reminders can notify even when the tab is in the background. */
export function ensureReminderWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!swReady) {
    swReady =
      typeof navigator !== "undefined" && "serviceWorker" in navigator
        ? navigator.serviceWorker.register("/reminder-sw.js", { scope: "/__reminders/" }).catch(() => null)
        : Promise.resolve(null);
  }
  return swReady;
}

/** Show a system notification via the service worker (works on mobile when the app is minimised). */
export async function notifyClassReminder(title: string, body: string, tag: string) {
  try {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const reg = await ensureReminderWorker();
    if (reg) {
      reg.active?.postMessage({ type: "CLASS_REMINDER", title, body, tag });
      return;
    }
    new Notification(title, { body, icon: "/icon.png", tag });
  } catch {
    /* unsupported */
  }
}
