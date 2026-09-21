import { createServerFn } from "@tanstack/react-start";
import type { Entry } from "@/data/schedule";
import { isTimetableEmpty, parseLguTimetable } from "@/lib/lguTimetable";

const BASE = "https://timetable.lgu.edu.pk";
const SEMESTER = "1st Semester Fa-2026 / Fa-2026";
const PROGRAM = "1"; // BSCS
const SECTION = "7"; // Sec G
const TIMEOUT_MS = 15000;

export type LguFetchResult =
  | { ok: true; entries: Entry[]; fetchedAt: string }
  | { ok: false; error: string };

/** Accumulate cookies across redirects, since the portal is session-based. */
function collectCookies(res: Response, jar: string[]) {
  let raw: string[] = [];
  if (typeof res.headers.getSetCookie === "function") {
    raw = res.headers.getSetCookie();
  } else {
    const single = res.headers.get("set-cookie");
    if (single) raw = single.split(/,(?=[^;]+?=)/);
  }
  for (const cookie of raw) {
    const pair = cookie.split(";")[0]?.trim();
    if (!pair || !pair.includes("=")) continue;
    const name = pair.split("=")[0]!.trim();
    const existing = jar.findIndex((c) => c.split("=")[0]?.trim() === name);
    if (existing >= 0) jar.splice(existing, 1);
    jar.push(pair);
  }
}

async function fetchFollow(
  url: string,
  init: RequestInit,
  jar: string[],
): Promise<{ res: Response; finalUrl: string }> {
  let currentUrl = url;
  for (let hop = 0; hop < 6; hop++) {
    const headers = new Headers(init.headers);
    if (jar.length > 0) headers.set("Cookie", jar.join("; "));
    const res = await fetch(currentUrl, {
      ...init,
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    collectCookies(res, jar);
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (location) {
        currentUrl = new URL(location, currentUrl).toString();
        continue;
      }
    }
    return { res, finalUrl: currentUrl };
  }
  throw new Error("Too many redirects");
}

/**
 * Fetches the live BSCS 1st Semester Section G timetable from the LGU
 * timetable portal and parses it into schedule entries.
 */
export const fetchLguTimetable = createServerFn({ method: "GET" }).handler(
  async (): Promise<LguFetchResult> => {
    try {
      const jar: string[] = [];
      const formHeaders = {
        "content-type": "application/x-www-form-urlencoded",
        "user-agent":
          "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Mobile Safari/537.36",
      };

      // 1. Open the semester panel (sets up the session).
      await fetchFollow(`${BASE}/Semesters/Semester_pannel.php`, { method: "GET" }, jar);

      // 2. "Continue to Home Page" — logs the visitor in.
      const login = await fetchFollow(
        `${BASE}/Semesters/index.php`,
        { method: "POST", headers: formHeaders, body: "login-btn=1" },
        jar,
      );
      if (!login.res.ok) {
        return { ok: false, error: `Portal login failed (${login.res.status})` };
      }

      // 3. Reopen the panel with the session, then submit the timetable form.
      await fetchFollow(`${BASE}/Semesters/Semester_pannel.php`, { method: "GET" }, jar);
      const page = await fetchFollow(
        `${BASE}/Semesters/semester_info/SEMESTER_TIMETABLE.php`,
        {
          method: "POST",
          headers: formHeaders,
          body: new URLSearchParams({
            semester: SEMESTER,
            program: PROGRAM,
            section: SECTION,
          }).toString(),
        },
        jar,
      );

      if (!page.res.ok) {
        return { ok: false, error: `Portal returned ${page.res.status}` };
      }

      const html = await page.res.text();
      if (!/Time Table of/i.test(html) || !/Sec\s*G/i.test(html)) {
        return { ok: false, error: "Section G timetable not found on the portal" };
      }

      const entries = parseLguTimetable(html);
      if (isTimetableEmpty(entries)) {
        return { ok: false, error: "Portal showed an empty timetable" };
      }
      return { ok: true, entries, fetchedAt: new Date().toISOString() };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "Could not reach the LGU portal",
      };
    }
  },
);
