import { readOffline, saveOffline, clearOffline } from "@/lib/offline";
import { readLocalUser } from "@/lib/localUser";

/**
 * Google Classroom integration (custom per-user OAuth — no Lovable connector
 * exists for Classroom). Tokens live per profile on this device only.
 *
 * The client ID is a publishable OAuth identifier (safe in code) and must be
 * configured in Google Cloud Console with this app's origins as Authorized
 * JavaScript origins, and the Google Classroom API enabled on the same
 * Google Cloud project.
 */
export const GOOGLE_CLIENT_ID = "937454991916-tb083vk466b59jht7gdupmt6kc4pptua.apps.googleusercontent.com";

/** Read everything a student needs + write access to their own submissions. */
export const CLASSROOM_SCOPE = [
  "https://www.googleapis.com/auth/classroom.courses.readonly",
  "https://www.googleapis.com/auth/classroom.coursework.me",
  "https://www.googleapis.com/auth/classroom.announcements.readonly",
  "https://www.googleapis.com/auth/classroom.courseworkmaterials.readonly",
].join(" ");

export type ClassroomWork = {
  id: string;
  courseId: string;
  courseName: string;
  title: string;
  dueAt: number | null;
  postedAt: number | null;
  link: string;
  /** Same as Classroom API submission states, null when never submitted. */
  submissionState: string | null;
  submissionId: string | null;
};

export type ClassroomMaterialLink = { label: string; url: string };

export type ClassroomMaterial = {
  id: string;
  courseId: string;
  courseName: string;
  title: string;
  postedAt: number | null;
  links: ClassroomMaterialLink[];
};

export type ClassroomData = {
  savedAt: number;
  courseCount: number;
  works: ClassroomWork[];
  materials: ClassroomMaterial[];
};

type TokenState = { token: string; expiresAt: number };

const API = "https://classroom.googleapis.com/v1";

function suffix(accountId?: string | null) {
  return accountId ?? readLocalUser()?.id ?? "default";
}
/** v3: student.readonly scope was invalid and replaced with courses.readonly, so old tokens must reconnect. */
function tokenKey(accountId?: string | null) {
  return `classroom-token:v3:${suffix(accountId)}`;
}
function dataKey(accountId?: string | null) {
  return `classroom-data:${suffix(accountId)}`;
}

export function readClassroomToken(accountId?: string | null): TokenState | null {
  return readOffline<TokenState>(tokenKey(accountId))?.value ?? null;
}

export function clearClassroomToken(accountId?: string | null) {
  clearOffline(tokenKey(accountId));
  // drop earlier token-cache versions too
  clearOffline(`classroom-token:v2:${suffix(accountId)}`);
  clearOffline(`classroom-token:${suffix(accountId)}`);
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
export async function requestClassroomToken(prompt = ""): Promise<TokenState> {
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
      client.requestAccessToken({ prompt });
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

/** Full connect tap: always asks Google for a token and stores it, with account choice. */
export async function connectClassroom(accountId?: string | null): Promise<string> {
  const fresh = await requestClassroomToken("consent select_account");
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
type GSubmission = { id: string; courseWorkId?: string; state?: string };
type GMaterialEntry = {
  driveFile?: { driveFile?: { id?: string; title?: string; alternateLink?: string } };
  link?: { url?: string; title?: string };
  youTubeVideo?: { alternateLink?: string; title?: string };
};
type GWorkMaterial = {
  id: string;
  title?: string;
  description?: string;
  createTime?: string;
  materials?: GMaterialEntry[];
};

function materialLinks(entry: GMaterialEntry): ClassroomMaterialLink[] {
  const links: ClassroomMaterialLink[] = [];
  const drive = entry.driveFile?.driveFile;
  if (drive) {
    const url = drive.alternateLink ?? (drive.id ? `https://drive.google.com/file/d/${drive.id}/view` : null);
    if (url) links.push({ label: drive.title || "Open file", url });
  }
  if (entry.link?.url) links.push({ label: entry.link.title || "Open link", url: entry.link.url });
  if (entry.youTubeVideo?.alternateLink)
    links.push({ label: entry.youTubeVideo.title || "Watch video", url: entry.youTubeVideo.alternateLink });
  return links;
}

export async function fetchClassroomData(token: string, accountId?: string | null): Promise<ClassroomData> {
  const coursesRes = await apiGet("/courses?courseStates=ACTIVE&pageSize=30", token);
  const courses = (coursesRes["courses"] as GCourse[] | undefined) ?? [];

  const [worksRes, subsRes, matsRes] = await Promise.allSettled([
    Promise.allSettled(courses.map((c) => apiGet(`/courses/${c.id}/courseWork?pageSize=50`, token))),
    Promise.allSettled(courses.map((c) => apiGet(`/courses/${c.id}/studentSubmissions?userId=me&pageSize=100`, token))),
    Promise.allSettled(courses.map((c) => apiGet(`/courses/${c.id}/courseWorkMaterials?pageSize=50`, token))),
  ]);

  const works: ClassroomWork[] = [];
  const materials: ClassroomMaterial[] = [];

  const submissions = new Map<string, GSubmission>();
  if (subsRes.status === "fulfilled") {
    subsRes.value.forEach((result, index) => {
      const course = courses[index];
      if (result.status !== "fulfilled" || !course) return;
      for (const sub of (result.value["studentSubmissions"] as GSubmission[] | undefined) ?? []) {
        if (sub.courseWorkId) submissions.set(`${course.id}:${sub.courseWorkId}`, sub);
      }
    });
  }

  if (worksRes.status === "fulfilled") {
    worksRes.value.forEach((result, index) => {
      if (result.status !== "fulfilled") return;
      const course = courses[index];
      if (!course) return;
      for (const work of (result.value["courseWork"] as GWork[] | undefined) ?? []) {
        const sub = submissions.get(`${course.id}:${work.id}`);
        works.push({
          id: `${course.id}:${work.id}`,
          courseId: course.id,
          courseName: course.name ?? "Class",
          title: work.title || "Untitled work",
          dueAt: toInstant(work.dueDate, work.dueTime),
          postedAt: work.creationTime ? Date.parse(work.creationTime) : null,
          link: work.alternateLink ?? "https://classroom.google.com/",
          submissionState: sub?.state ?? null,
          submissionId: sub?.id ?? null,
        });
      }
    });
  }

  if (matsRes.status === "fulfilled") {
    matsRes.value.forEach((result, index) => {
      if (result.status !== "fulfilled") return;
      const course = courses[index];
      if (!course) return;
      for (const mat of (result.value["courseWorkMaterial"] as GWorkMaterial[] | undefined) ?? []) {
        const links = (mat.materials ?? []).flatMap(materialLinks);
        if (links.length === 0) continue;
        materials.push({
          id: `${course.id}:${mat.id}`,
          courseId: course.id,
          courseName: course.name ?? "Class",
          title: mat.title || "Material",
          postedAt: mat.createTime ? Date.parse(mat.createTime) : null,
          links,
        });
      }
    });
  }

  const data: ClassroomData = { savedAt: Date.now(), courseCount: courses.length, works, materials };
  saveClassroomData(data, accountId);
  return data;
}

/** Turns an assignment in, or reclaims it (unsubmit). */
export async function setSubmissionState(
  token: string,
  work: ClassroomWork,
  turnIn: boolean,
): Promise<void> {
  if (!work.submissionId) throw new Error("No submission found for this assignment yet.");
  const state = turnIn ? "TURNED_IN" : "RECLAIMED_BY_STUDENT";
  const res = await fetch(
    `${API}/courses/${work.courseId}/courseWork/${work.id.split(":")[1]}/studentSubmissions/${work.submissionId}?updateMask=state`,
    {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ state }),
    },
  );
  if (res.status === 401) throw new Unauthorized();
  if (!res.ok) throw new Error(`Google Classroom error (${res.status}).`);
}
