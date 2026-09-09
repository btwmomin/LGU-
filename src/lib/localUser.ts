const KEY = "lgu.localUser";

export type LocalUser = { name: string; since: string };

export function readLocalUser(): LocalUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalUser;
    return parsed?.name ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLocalUser(name: string): LocalUser {
  const user: LocalUser = { name: name.trim(), since: new Date().toISOString() };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(user));
  } catch {
    /* storage unavailable */
  }
  return user;
}

export function clearLocalUser() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
}
