import type { Entry } from "@/data/schedule";
import { clearOffline, readOffline, saveOffline } from "@/lib/offline";
import { readLocalUser } from "@/lib/localUser";

export type CustomSchedule = {
  year: string;
  degree: string;
  section: string;
  entries: Entry[];
  savedAt: number;
};

const BASE_KEY = "custom-schedule";

function keyFor(accountId?: string | null) {
  const id = accountId ?? readLocalUser()?.id ?? null;
  return id ? `${BASE_KEY}:${id}` : BASE_KEY;
}

export function readCustomSchedule(accountId?: string | null): CustomSchedule | null {
  const value = readOffline<CustomSchedule>(keyFor(accountId))?.value ?? null;
  if (!value) return null;
  // Tag Friday Lab 78 OB lectures with their floor.
  const entries = value.entries.map((e) =>
    e.day === "Friday" && e.room === "Lab 78 OB"
      ? { ...e, room: "Lab 78 OB · Ground Floor" }
      : e,
  );
  return { ...value, entries };
}

export function saveCustomSchedule(value: CustomSchedule, accountId?: string | null) {
  saveOffline(keyFor(accountId), value);
}

export function clearCustomSchedule(accountId?: string | null) {
  clearOffline(keyFor(accountId));
}
