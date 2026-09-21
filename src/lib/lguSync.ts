import type { Entry } from "@/data/schedule";

const CHECK_KEY = "lgu-lgu-check-v1";

/** Date string (YYYY-MM-DD) of the last successful LGU check, if today-known. */
export function readLastCheckDate(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(CHECK_KEY);
  } catch {
    return null;
  }
}

export function markCheckedToday(date: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CHECK_KEY, date);
  } catch {
    /* storage blocked */
  }
}

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Canonical fingerprint of the class entries only — break tiles, ids, sort
 * order, timestamps and the "Ground Floor" annotation are ignored so that
 * presentation-only differences don't count as a portal change.
 */
export function fingerprint(entries: Entry[]): string {
  return JSON.stringify(
    entries
      .filter((e) => e.kind === "class")
      .map((e) => ({
        day: e.day,
        subject: (e.subject ?? "").trim().toLowerCase(),
        teacher: (e.teacher ?? "").trim().toLowerCase(),
        room: (e.room ?? "").replace(/·\s*ground floor/i, "").trim().toLowerCase(),
        start: e.start_time,
        end: e.end_time,
      }))
      .sort((a, b) =>
        (a.day + a.start).localeCompare(b.day + b.start) ||
        a.subject.localeCompare(b.subject),
      ),
  );
}
