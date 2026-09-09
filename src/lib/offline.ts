const PREFIX = "lgu-sched:";

export function saveOffline<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      PREFIX + key,
      JSON.stringify({ savedAt: Date.now(), value }),
    );
  } catch {
    /* storage full or blocked */
  }
}

export function readOffline<T>(key: string): { savedAt: number; value: T } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw) as { savedAt: number; value: T };
  } catch {
    return null;
  }
}

export function clearOffline(key: string) {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PREFIX + key);
}
