import { readOffline, saveOffline, clearOffline } from "@/lib/offline";
import { readLocalUser } from "@/lib/localUser";

/**
 * Google Classroom integration (custom per-user OAuth — no Lovable connector
 * exists for Classroom). Tokens live per profile on this device only.
 *
 * Setup: a Google OAuth client ID (Web application) must be configured with
 * this app's origins as Authorized JavaScript origins, and the Google
 * Classroom API enabled on the same Google Cloud project.
 */
export const GOOGLE_CLIENT_ID = "";

export const CLASSROOM_SCOPE = "https://www.googleapis.com/auth/classroom.student.readonly";

export type ClassroomWork = {
  id: string;
  courseId: string;
  courseName: string;
  title: string;
  dueAt: number | null;
  postedAt: number | null;
  link: string;
};

export type ClassroomData = {
  savedAt: number;
  courseCount: number;
  works: ClassroomWork[];
};

type TokenState = { token: string; expiresAt: number };

const API = "https://classroom.googleapis.com/v1";

function suffix(accountId?: string | null) {
  return accountId ?? readLocalUser()?.id ?? "default";
}
function tokenKey(accountId?: string | null) {
  return `classroom-token:${suffix(accountId)}`;
}
function dataKey(accountId?: string | null) {
  return `classroom-data:${suffix(accountId)}`;
}

export function readClassroomToken(accountId?: string | null): TokenState | null {
  return readOffline<TokenState>(tokenKey(accountId))?.value ?? null;
}

export function clearClassroomToken(accountId?: string | null) {
  clearOffline(tokenKey(accountId));
}

export function readClassroomData(accountId?: string | null): ClassroomData | null {
  return readOffline<ClassroomData>(dataKey(accountId))?.value ?? null;
}

export function saveClassroomData(value: ClassroomData, accountId?: string | null) {
  saveOffline(dataKey(accountId), value);
}

/** True when a Google OAuth client ID has been configured. */
export function classroomConfigured() {
  return GOOGLE_CLIENT_ID.length > 0;
}

// --- Google Identity Services token client ---------------------------------

type TokenResponse = { access_token?: string; expires_in?: number; error?: string };

let gisPromise: Promise<void> | null = null;

function loadGis(): Promise<void> {
  if (typeof document === "undefined") return Promise.reject(new Error("Browser only"));
  const oauth2 = (window as unknown as { google?: { accounts?: { oauth2?: unknown } } }).google
    ?.accounts?.oauth2;
  if (oauth2) return Promise.resolve();
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onerror = () => {
        gisPromise = null;
        reject(new Error("Couldn't reach Google sign-in. Check your connection."));
      };
      script.onload = () => resolve();
      document.head.appendChild(script);
    });
  }
  return gisPromise;
}

/** Opens the Google consent/refresh popup and resolves with a fresh token. */
export async function requestClassroomToken(): Promise<TokenState> {
  await loadGis();
  const oauth2 = (
    window as unknown as {
      google?: { accounts?: { oauth2?: { initTokenClient: (opts: unknown) => { requestAccessToken: (o: unknown) => void } } } };
    }
  ).google?.accounts?.oauth2;
  if (!oauth2) throw new Error("Google sign-in is unavailable right now.");
  return new Promise<TokenState>((resolve, reject) => {
    try {
      const client = oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: CLASSROOM_SCOPE,
        callback: (resp: TokenResponse) => {
          if (resp.access_token && resp.expires_in) {
            resolve({ token: resp.access_token, expiresAt: Date.now() + resp.expires_in * 1000 });
          } else {
            reject(new Error("Google sign-in didn't complete. Try again."));
          }
        },
        error_callback: () => reject(new Error("Google sign-in was closed before finishing.")),
      });
      client.requestAccessToken({ prompt: "" });
    } catch {
      reject(new Error("Google sign-in failed to start. Try again."));
    }
  });
}

/** Returns a valid token, refreshing silently when possible. */
export async function ensureClassroomToken(accountId?: string | null): Promise<string | null> {
  const saved = readClassroomToken(accountId);
  if (saved && saved.expiresAt > Date.now() + 60_000) return saved.token;
  try {
    const fresh = await requestClassroomToken();
    saveOffline(tokenKey(accountId), fresh);
    return fresh.token;
  } catch {
    // A popup-less retry can be blocked; fall back to a still-warm token.
    if (saved && saved.expiresAt > Date.now()) return saved.token;
    return null;
  }
}

/** Full connect tap: always asks Google for a token and stores it. */
export async function connectClassroom(accountId?: string | null): Promise<string> {
  const fresh = await requestClassroomToken();
  saveOffline(tokenKey(accountId), fresh);
  return fresh.token;
}

/** Reconnect prompt (new popup), used when a stored token has expired. */
export async function reconnectClassroom(accountId?: string | null): Promise<string> {
  return connectClassroom(accountId);
}

export function disconnectClassroom(accountId?: string | null) {
  const saved = readClassroomToken(accountId);
  if (saved) {
    try {
      (
        window as unknown as {
          google?: { accounts?: { oauth2?: { revoke?: (t: string, cb?: () => void) => void } } };
        }
      ).google?.accounts?.oauth2?.revoke?.(saved.token, () => {});
    } catch {
      /* best effort */
    }
  }
  clearClassroomToken(accountId);
}

// --- Classroom API ----------------------------------------------------------

class Unauthorized extends Error {
  constructor() {
    super("Google session expired");
  }
}

async function apiGet(path: string, token: string): Promise<Record<string, unknown>> {
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) throw new Unauthorized();
  if (!res.ok) throw new Error(`Google Classroom error (${res.status}).`);
  return (await res.json()) as Record<string, unknown>;
}

type GDate = { year: number; month: number; day: number };
type GTime = { hours?: number; minutes?: number };

/** Classroom due dates are UTC; convert to a UTC instant for local display. */
function toInstant(date?: GDate, time?: GTime): number | null {
  if (!date) return null;
  return Date.UTC(date.year, date.month - 1, date.day, time?.hours ?? 23, time?.minutes ?? 59, 0);
}

type GCourse = { id: string; name?: string };
type GWork = {
  id: string;
  title?: string;
  creationTime?: string;
  dueDate?: GDate;
  dueTime?: GTime;
  alternateLink?: string;
};

export async function fetchClassroomData(token: string, accountId?: string | null): Promise<ClassroomData> {
  const coursesRes = await apiGet("/courses?courseStates=ACTIVE&pageSize=30", token);
  const courses = (coursesRes["courses"] as GCourse[] | undefined) ?? [];
  const worksRes = await Promise.allSettled(
    courses.map((c) => apiGet(`/courses/${c.id}/courseWork?pageSize=50`, token)),
  );
  const works: ClassroomWork[] = [];
  worksRes.forEach((result, index) => {
    if (result.status !== "fulfilled") return;
    const course = courses[index];
    if (!course) return;
    for (const work of (result.value["courseWork"] as GWork[] | undefined) ?? []) {
      works.push({
        id: `${course.id}:${work.id}`,
        courseId: course.id,
        courseName: course.name ?? "Class",
        title: work.title || "Untitled work",
        dueAt: toInstant(work.dueDate, work.dueTime),
        postedAt: work.creationTime ? Date.parse(work.creationTime) : null,
        link: work.alternateLink ?? "https://classroom.google.com/",
      });
    }
  });
  const data: ClassroomData = { savedAt: Date.now(), courseCount: courses.length, works };
  saveClassroomData(data, accountId);
  return data;
}
