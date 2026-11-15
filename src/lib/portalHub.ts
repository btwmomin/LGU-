/** Per-profile Student Portal data saved on this device only. */
export type Subject = { id: string; name: string; attended: number; total: number; marks: string };
export type PortalData = { roll: string; subjects: Subject[]; feePaid: boolean };

const key = (profileId: string) => `schedx.portal.v1.${profileId}`;

export function loadPortal(profileId: string): PortalData {
  try {
    const raw = localStorage.getItem(key(profileId));
    if (raw) return JSON.parse(raw) as PortalData;
  } catch {}
  return { roll: "", subjects: [], feePaid: false };
}

export function savePortal(profileId: string, data: PortalData) {
  try { localStorage.setItem(key(profileId), JSON.stringify(data)); } catch {}
}

export const REQUIRED = 0.75;

export function percent(a: number, t: number) {
  return t > 0 ? Math.round((a / t) * 100) : 0;
}

/** Classes that can be skipped while staying at or above 75%. */
export function canSkip(a: number, t: number) {
  return Math.max(0, Math.floor(a / REQUIRED - t));
}

/** Classes in a row needed to get back to 75%. */
export function needToAttend(a: number, t: number) {
  return Math.max(0, Math.ceil((REQUIRED * t - a) / (1 - REQUIRED)));
}
