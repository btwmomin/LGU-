const KEY = "lgu.localUser";
const STORE_KEY = "lgu.accounts";

export const MAX_ACCOUNTS = 5;

export type LocalUser = { id: string; name: string; since: string };

type Store = { accounts: LocalUser[]; activeId: string | null };

const EMPTY: Store = { accounts: [], activeId: null };

function newId() {
  return `acc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function readStore(): Store {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Store;
      if (Array.isArray(parsed?.accounts)) {
        return { accounts: parsed.accounts, activeId: parsed.activeId ?? null };
      }
    }
    // migrate legacy single profile
    const legacy = window.localStorage.getItem(KEY);
    if (legacy) {
      const old = JSON.parse(legacy) as { name?: string; since?: string };
      if (old?.name) {
        const user: LocalUser = {
          id: newId(),
          name: old.name,
          since: old.since ?? new Date().toISOString(),
        };
        const store: Store = { accounts: [user], activeId: user.id };
        writeStore(store);
        return store;
      }
    }
  } catch {
    /* ignore */
  }
  return EMPTY;
}

function writeStore(store: Store) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    /* storage unavailable */
  }
}

export function listAccounts(): LocalUser[] {
  return readStore().accounts;
}

export function readLocalUser(): LocalUser | null {
  const store = readStore();
  return store.accounts.find((a) => a.id === store.activeId) ?? store.accounts[0] ?? null;
}

/** Adds a new account (up to MAX_ACCOUNTS) and makes it active. */
export function addAccount(name: string): { ok: boolean; reason?: string; user?: LocalUser } {
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, reason: "Please enter a name." };
  const store = readStore();
  if (store.accounts.length >= MAX_ACCOUNTS) {
    return { ok: false, reason: `You can only keep ${MAX_ACCOUNTS} profiles on this device.` };
  }
  const user: LocalUser = { id: newId(), name: trimmed, since: new Date().toISOString() };
  writeStore({ accounts: [...store.accounts, user], activeId: user.id });
  return { ok: true, user };
}

export function switchAccount(id: string) {
  const store = readStore();
  if (!store.accounts.some((a) => a.id === id)) return;
  writeStore({ ...store, activeId: id });
}

export function removeAccount(id: string) {
  const store = readStore();
  const accounts = store.accounts.filter((a) => a.id !== id);
  const activeId = store.activeId === id ? (accounts[0]?.id ?? null) : store.activeId;
  writeStore({ accounts, activeId });
}

/** Renames the active account, or creates the first one. */
export function saveLocalUser(name: string): LocalUser | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const store = readStore();
  const active = store.accounts.find((a) => a.id === store.activeId) ?? store.accounts[0];
  if (!active) return addAccount(trimmed).user ?? null;
  const updated = { ...active, name: trimmed };
  writeStore({
    accounts: store.accounts.map((a) => (a.id === active.id ? updated : a)),
    activeId: updated.id,
  });
  return updated;
}

/** Signs out of (removes) the active account, keeping other profiles. */
export function logoutCurrent() {
  const active = readLocalUser();
  if (active) removeAccount(active.id);
  else writeStore(EMPTY);
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Signs out of the whole app: forgets every profile on this device. */
export function logoutAll() {
  writeStore(EMPTY);
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
