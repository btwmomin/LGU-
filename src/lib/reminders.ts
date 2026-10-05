import { readOffline, saveOffline } from "@/lib/offline";
import { readLocalUser } from "@/lib/localUser";
import type { Entry } from "@/data/schedule";

export type ReminderSettings = { enabled: boolean; minutesBefore: number };

export const REMINDER_OPTIONS = [5, 10, 15, 30, 60];
const DEFAULTS: ReminderSettings = { enabled: false, minutesBefore: 10 };

function keyFor(accountId?: string | null) {
  return `reminders:${accountId ?? readLocalUser()?.id ?? "default"}`;
}

export function readReminderSettings(accountId?: string | null): ReminderSettings {
  return { ...DEFAULTS, ...(readOffline<ReminderSettings>(keyFor(accountId))?.value ?? {}) };
}

export function saveReminderSettings(value: ReminderSettings, accountId?: string | null) {
  saveOffline(keyFor(accountId), value);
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
