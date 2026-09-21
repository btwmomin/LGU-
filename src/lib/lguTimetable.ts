import { DAYS, type Day, type Entry } from "@/data/schedule";
import { parseScheduleText } from "@/lib/parseSchedule";

/** Decode HTML entities found in the LGU portal markup. */
export function decodeEntities(input: string): string {
  return input
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_m, d: string) => String.fromCharCode(parseInt(d, 10)))
    .replace(/\s+/g, " ")
    .trim();
}

const DAY_HEADER_RE =
  /<th[^>]*>\s*(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s*<\/th>/gi;
const CELL_RE = /<td[^>]*>([\s\S]*?)<\/td>/gi;
const SPAN_RE = /<span[^>]*>([\s\S]*?)<\/span>/gi;
const TIME_CELL_RE =
  /(\d{1,2})[:.](\d{2})\s*(am|pm)?\s*(?:-|–|—|to)\s*(\d{1,2})[:.](\d{2})\s*(am|pm)?/i;

/**
 * Converts the LGU semester timetable HTML into the same portal-style text
 * format the manual paste flow uses, so one parser serves both.
 */
export function lguHtmlToText(html: string): string {
  const tableMatch = html.match(/<table[^>]*id="table-time"[\s\S]*?<\/table>/i);
  const table = tableMatch?.[0] ?? html;

  const marks: { day: Day; start: number }[] = [];
  let m: RegExpExecArray | null;
  DAY_HEADER_RE.lastIndex = 0;
  while ((m = DAY_HEADER_RE.exec(table))) {
    marks.push({
      day: m[1] as Day,
      start: m.index + m[0].length,
    });
  }

  let out = "";
  for (let i = 0; i < marks.length; i++) {
    const end = i + 1 < marks.length ? marks[i + 1]!.start : table.length;
    const segment = table.slice(marks[i]!.start, end);
    out += `\n${marks[i]!.day}\n`;

    CELL_RE.lastIndex = 0;
    let cell: RegExpExecArray | null;
    while ((cell = CELL_RE.exec(segment))) {
      const content = cell[1] ?? "";
      // Skip plain "X" / header-slot cells; class cells contain styled spans.
      if (!/<span/i.test(content)) continue;
      if (!TIME_CELL_RE.test(content)) continue;
      TIME_CELL_RE.lastIndex = 0;
      const t = TIME_CELL_RE.exec(content)!;
      const time = t[0].replace(/\s+/g, " ").trim();

      const lines: string[] = [];
      SPAN_RE.lastIndex = 0;
      let span: RegExpExecArray | null;
      while ((span = SPAN_RE.exec(content))) {
        const text = decodeEntities(span[1] ?? "");
        if (!text || /^google code/i.test(text)) continue;
        // The time span is appended separately below — don't emit it twice.
        if (TIME_CELL_RE.test(text)) continue;
        lines.push(text);
      }
      if (lines.length === 0) continue;
      out += `${lines.join("\n")}\n${time}\n`;
    }
  }
  return out;
}

/** Parses the LGU portal HTML into schedule entries (breaks included). */
export function parseLguTimetable(html: string): Entry[] {
  return parseScheduleText(lguHtmlToText(html));
}

/** True when every parsed day has no classes — likely a bad/scrape-empty page. */
export function isTimetableEmpty(entries: Entry[]): boolean {
  return DAYS.every((d) => !entries.some((e) => e.day === d && e.kind === "class"));
}
