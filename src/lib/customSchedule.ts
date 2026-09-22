import type { Entry } from "@/data/schedule";
import { clearOffline, readOffline, saveOffline } from "@/lib/offline";
import { readLocalUser } from "@/lib/localUser";

export type CustomSchedule = {
  year: string;
  degree: string;
  section: string;
  entries: Entry[];
  savedAt: number;
  /** Portal selection used to refresh this schedule (semester text, program id, section id). */
  source?: {
    semester: string;
    program: string;
    section: string;
  };
};

const BASE_KEY = "custom-schedule";

function keyFor(accountId?: string | null) {
  const id = accountId ?? readLocalUser()?.id ?? null;
  return id ? `${BASE_KEY}:${id}` : BASE_KEY;
}

export function readCustomSchedule(accountId?: string | null): CustomSchedule | null {
  const value = readOffline<CustomSchedule>(keyFor(accountId))?.value ?? null;
  if (!value || !isBscsSectionG(value)) return value;
  // Tag Friday Lab 78 lectures with their floor — only for BSCS 1st Semester Section G.
  const entries = value.entries.map((e) =>
    e.day === "Friday" && e.room && /lab\s*78/i.test(e.room) && !/ground floor/i.test(e.room)
      ? { ...e, room: `${e.room} · Ground Floor` }
      : e,
  );
  return { ...value, entries };
}

export function saveCustomSchedule(value: CustomSchedule, accountId?: string | null) {
  saveOffline(keyFor(accountId), value);
}

function isBscsSectionG(value: CustomSchedule) {
  return (
    /cs/i.test(value.degree) &&
    /^g$/i.test(value.section.trim()) &&
    /1/.test(value.year)
  );
}

export function clearCustomSchedule(accountId?: string | null) {
  clearOffline(keyFor(accountId));
}
