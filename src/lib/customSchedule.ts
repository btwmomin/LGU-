import type { Entry } from "@/data/schedule";
import { clearOffline, readOffline, saveOffline } from "@/lib/offline";

export type CustomSchedule = {
  year: string;
  degree: string;
  section: string;
  entries: Entry[];
  savedAt: number;
};

const KEY = "custom-schedule";

export function readCustomSchedule(): CustomSchedule | null {
  return readOffline<CustomSchedule>(KEY)?.value ?? null;
}

export function saveCustomSchedule(value: CustomSchedule) {
  saveOffline(KEY, value);
}

export function clearCustomSchedule() {
  clearOffline(KEY);
}
