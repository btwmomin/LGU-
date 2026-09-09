import { DAYS, type Day, type Entry } from "@/data/schedule";

const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const TIME_RE = /(\d{1,2})[:.](\d{2})\s*(am|pm)?\s*(?:-|–|—|to)\s*(\d{1,2})[:.](\d{2})\s*(am|pm)?/i;

function to24(hRaw: number, m: number, period?: string): string {
  let h = hRaw;
  const p = period?.toLowerCase();
  if (p === "pm" && h < 12) h += 12;
  if (p === "am" && h === 12) h = 0;
  if (!p && h < 8) h += 12; // "1:00 - 2:00" style afternoon slots
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function minutes(t: string) {
  const [h = "0", m = "0"] = t.split(":");
  return parseInt(h, 10) * 60 + parseInt(m, 10);
}

function cleanLine(line: string) {
  return line
    .replace(/google\s*code/gi, "")
    .replace(/^[\sX•|,]+|[\sX•|,]+$/g, "")
    .trim();
}

function isNoise(line: string) {
  const l = line.toLowerCase();
  return (
    !line ||
    l === "x" ||
    l.startsWith("time ") ||
    /semester\s*(total\s*)?contact hours/.test(l) ||
    /^(bs|bscs|bsse|bsit|bs\s)/i.test(line) && /sec|semester/i.test(line) ||
    /all slots are free/i.test(l) ||
    /^©/.test(line)
  );
}

function looksLikeRoom(line: string) {
  return /^(room|lab|hall|block|audi)/i.test(line.trim());
}

/**
 * Parses pasted university timetable text into schedule entries.
 * Tolerant of the LGU portal format (subject / room / teacher / class / time).
 */
export function parseScheduleText(text: string): Entry[] {
  // Make sure each day name starts on its own line, and times too.
  let normalized = text.replace(/\r/g, "");
  for (const d of DAY_NAMES) {
    normalized = normalized.replace(new RegExp(`\\s*${d}\\b`, "g"), `\n${d}\n`);
  }
  normalized = normalized.replace(
    /(\d{1,2}[:.]\d{2}\s*(?:am|pm)?\s*(?:-|–|—|to)\s*\d{1,2}[:.]\d{2}\s*(?:am|pm)?)/gi,
    "\n$1\n",
  );

  const lines = normalized
    .split("\n")
    .map(cleanLine)
    .filter((l) => l && !isNoise(l));

  let currentDay: Day | null = null;
  let buffer: string[] = [];
  const byDay = new Map<Day, Omit<Entry, "id" | "sort_order">[]>();

  const push = (day: Day, e: Omit<Entry, "id" | "sort_order">) => {
    const list = byDay.get(day) ?? [];
    list.push(e);
    byDay.set(day, list);
  };

  for (const line of lines) {
    if (DAY_NAMES.includes(line)) {
      currentDay = (DAYS as string[]).includes(line) ? (line as Day) : null;
      buffer = [];
      continue;
    }

    const m = line.match(TIME_RE);
    if (m && currentDay) {
      const start = to24(parseInt(m[1] ?? "0", 10), parseInt(m[2] ?? "0", 10), m[3]);
      const end = to24(parseInt(m[4] ?? "0", 10), parseInt(m[5] ?? "0", 10), m[6]);
      const info = buffer.filter(Boolean);
      const subject = info[0] ?? "Class";
      const rest = info.slice(1);
      const room = rest.find(looksLikeRoom) ?? null;
      const teacher = rest.find((l) => l !== room && !looksLikeRoom(l)) ?? null;
      push(currentDay, {
        day: currentDay,
        kind: "class",
        subject,
        teacher,
        room,
        start_time: start,
        end_time: end,
        updated_at: new Date().toISOString(),
      });
      buffer = [];
      continue;
    }

    if (currentDay) buffer.push(line);
  }

  // Sort, dedupe and insert break tiles between gaps.
  const out: Entry[] = [];
  for (const day of DAYS) {
    const list = (byDay.get(day) ?? []).sort(
      (a, b) => minutes(a.start_time) - minutes(b.start_time),
    );
    let order = 0;
    let prevEnd: string | null = null;
    for (const e of list) {
      if (prevEnd && minutes(e.start_time) - minutes(prevEnd) >= 30) {
        out.push({
          ...e,
          id: `${day}-break-${order}`,
          sort_order: order++,
          kind: "break",
          subject: "Free time",
          teacher: null,
          room: null,
          start_time: prevEnd,
          end_time: e.start_time,
        });
      }
      out.push({ ...e, id: `${day}-${order}`, sort_order: order++ });
      prevEnd = e.end_time;
    }
  }
  return out;
}
