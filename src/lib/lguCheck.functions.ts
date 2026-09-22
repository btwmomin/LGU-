import { createServerFn } from "@tanstack/react-start";
import type { Entry } from "@/data/schedule";
import { isTimetableEmpty, parseLguTimetable } from "@/lib/lguTimetable";

const BASE = "https://timetable.lgu.edu.pk";
const TIMEOUT_MS = 15000;

export type LguOption = { value: string; label: string };

export type LguFetchResult =
  | { ok: true; entries: Entry[]; fetchedAt: string }
  | { ok: false; error: string };

export type LguOptionsResult =
  | { ok: true; options: LguOption[] }
  | { ok: false; error: string };

export type LguSelection = {
  semester: string;
  program: string;
  section: string;
};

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

const FORM_HEADERS = {
  "content-type": "application/x-www-form-urlencoded",
  "user-agent":
    "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Mobile Safari/537.36",
};

/** Opens a visitor session on the portal and returns its cookie jar. */
async function openSession(): Promise<string[]> {
  const jar: string[] = [];
  await fetchFollow(`${BASE}/Semesters/Semester_pannel.php`, { method: "GET" }, jar);
  await fetchFollow(
    `${BASE}/Semesters/index.php`,
    { method: "POST", headers: FORM_HEADERS, body: "login-btn=1" },
    jar,
  );
  await fetchFollow(`${BASE}/Semesters/Semester_pannel.php`, { method: "GET" }, jar);
  return jar;
}

function decode(text: string) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function parseOptions(html: string): LguOption[] {
  const out: LguOption[] = [];
  const re = /<option[^>]*value\s*=\s*['"]([^'"]*)['"][^>]*>([\s\S]*?)(?=<option|<\/select|$)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const value = m[1]!.trim();
    const label = decode(m[2]!.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
    if (!value || !label) continue;
    out.push({ value, label });
  }
  return out;
}

/** The semester list is rendered straight into the panel page. */
export const listLguSemesters = createServerFn({ method: "GET" }).handler(
  async (): Promise<LguOptionsResult> => {
    try {
      const jar = await openSession();
      const page = await fetchFollow(
        `${BASE}/Semesters/Semester_pannel.php`,
        { method: "GET", headers: FORM_HEADERS },
        jar,
      );
      const html = await page.res.text();
      const block = /<select[^>]*id=["']semester["'][^>]*>([\s\S]*?)<\/select>/i.exec(html);
      const options = parseOptions(block?.[1] ?? "");
      if (!options.length) return { ok: false, error: "No semesters listed on the portal" };
      return { ok: true, options };
    } catch (error) {
      return { ok: false, error: message(error) };
    }
  },
);

/** Degree programs available for a semester. */
export const listLguPrograms = createServerFn({ method: "POST" })
  .inputValidator((input: { semester: string }) => input)
  .handler(async ({ data }): Promise<LguOptionsResult> => {
    try {
      const jar = await openSession();
      const res = await fetchFollow(
        `${BASE}/Semesters/ajax.php`,
        {
          method: "POST",
          headers: FORM_HEADERS,
          body: new URLSearchParams({ semester: data.semester }).toString(),
        },
        jar,
      );
      const options = parseOptions(await res.res.text());
      if (!options.length) return { ok: false, error: "No programs found for that semester" };
      return { ok: true, options };
    } catch (error) {
      return { ok: false, error: message(error) };
    }
  });

/** Sections available for a semester + program. */
export const listLguSections = createServerFn({ method: "POST" })
  .inputValidator((input: { semester: string; program: string }) => input)
  .handler(async ({ data }): Promise<LguOptionsResult> => {
    try {
      const jar = await openSession();
      const res = await fetchFollow(
        `${BASE}/Semesters/ajax.php`,
        {
          method: "POST",
          headers: FORM_HEADERS,
          body: new URLSearchParams({
            semester: data.semester,
            program: data.program,
          }).toString(),
        },
        jar,
      );
      const options = parseOptions(await res.res.text());
      if (!options.length) return { ok: false, error: "No sections found for that program" };
      return { ok: true, options };
    } catch (error) {
      return { ok: false, error: message(error) };
    }
  });

/**
 * Fetches the live timetable for the selected semester / program / section
 * from the LGU timetable portal and parses it into schedule entries.
 */
export const fetchLguTimetable = createServerFn({ method: "POST" })
  .inputValidator((input: LguSelection) => input)
  .handler(async ({ data }): Promise<LguFetchResult> => {
    try {
      const jar = await openSession();
      const page = await fetchFollow(
        `${BASE}/Semesters/semester_info/SEMESTER_TIMETABLE.php`,
        {
          method: "POST",
          headers: FORM_HEADERS,
          body: new URLSearchParams({
            semester: data.semester,
            program: data.program,
            section: data.section,
          }).toString(),
        },
        jar,
      );

      if (!page.res.ok) {
        return { ok: false, error: `Portal returned ${page.res.status}` };
      }

      const html = await page.res.text();
      if (!/Time Table of/i.test(html)) {
        return { ok: false, error: "That timetable is not published on the portal yet" };
      }

      const entries = parseLguTimetable(html);
      if (isTimetableEmpty(entries)) {
        return { ok: false, error: "The portal shows an empty timetable for that section" };
      }
      return { ok: true, entries, fetchedAt: new Date().toISOString() };
    } catch (error) {
      return { ok: false, error: message(error) };
    }
  });

function message(error: unknown) {
  return error instanceof Error ? error.message : "Could not reach the LGU portal";
}
