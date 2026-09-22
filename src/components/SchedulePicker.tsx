import { useEffect, useState } from "react";
import {
  fetchLguTimetable,
  listLguPrograms,
  listLguSections,
  listLguSemesters,
  type LguOption,
} from "@/lib/lguCheck.functions";
import { saveCustomSchedule, type CustomSchedule } from "@/lib/customSchedule";

type Props = {
  onSaved: (value: CustomSchedule) => void;
  submitLabel?: string;
};

const selectClass =
  "w-full appearance-none rounded-xl border border-border bg-secondary px-3 py-3 text-sm text-foreground outline-none focus:border-accent disabled:opacity-50";

function cleanSection(label: string) {
  return label.replace(/^\s*sec(tion)?\s*/i, "").trim();
}

/**
 * Live picker: semester → degree program → section, all read from the LGU
 * timetable portal, then the chosen timetable is fetched and saved on device.
 */
export function SchedulePicker({ onSaved, submitLabel = "Get my timetable" }: Props) {
  const [semesters, setSemesters] = useState<LguOption[]>([]);
  const [programs, setPrograms] = useState<LguOption[]>([]);
  const [sections, setSections] = useState<LguOption[]>([]);

  const [semester, setSemester] = useState("");
  const [program, setProgram] = useState("");
  const [section, setSection] = useState("");

  const [loading, setLoading] = useState<"semesters" | "programs" | "sections" | "save" | null>(
    "semesters",
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await listLguSemesters();
      if (cancelled) return;
      setLoading(null);
      if (res.ok) setSemesters(res.options);
      else setError("Couldn't reach the university timetable. Check your internet and try again.");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function pickSemester(value: string) {
    setSemester(value);
    setProgram("");
    setSection("");
    setPrograms([]);
    setSections([]);
    setError(null);
    if (!value) return;
    setLoading("programs");
    const res = await listLguPrograms({ data: { semester: value } });
    setLoading(null);
    if (res.ok) setPrograms(res.options);
    else setError(res.error);
  }

  async function pickProgram(value: string) {
    setProgram(value);
    setSection("");
    setSections([]);
    setError(null);
    if (!value) return;
    setLoading("sections");
    const res = await listLguSections({ data: { semester, program: value } });
    setLoading(null);
    if (res.ok) setSections(res.options);
    else setError(res.error);
  }

  async function save() {
    if (!semester || !program || !section) {
      setError("Please choose your semester, degree and section.");
      return;
    }
    setError(null);
    setLoading("save");
    const res = await fetchLguTimetable({ data: { semester, program, section } });
    setLoading(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const value: CustomSchedule = {
      year: semesters.find((s) => s.value === semester)?.label ?? semester,
      degree: programs.find((p) => p.value === program)?.label ?? "",
      section: cleanSection(sections.find((s) => s.value === section)?.label ?? ""),
      entries: res.entries,
      savedAt: Date.now(),
      source: { semester, program, section },
    };
    saveCustomSchedule(value);
    onSaved(value);
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-foreground">Semester</label>
        <select
          value={semester}
          disabled={loading === "semesters" || !semesters.length}
          onChange={(e) => pickSemester(e.target.value)}
          className={selectClass}
        >
          <option value="">
            {loading === "semesters" ? "Loading semesters…" : "Select your semester"}
          </option>
          {semesters.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-foreground">Degree</label>
        <select
          value={program}
          disabled={!semester || loading === "programs"}
          onChange={(e) => pickProgram(e.target.value)}
          className={selectClass}
        >
          <option value="">
            {loading === "programs"
              ? "Loading degrees…"
              : semester
                ? "Select your degree"
                : "Choose a semester first"}
          </option>
          {programs.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-foreground">Section</label>
        <select
          value={section}
          disabled={!program || loading === "sections"}
          onChange={(e) => {
            setSection(e.target.value);
            setError(null);
          }}
          className={selectClass}
        >
          <option value="">
            {loading === "sections"
              ? "Loading sections…"
              : program
                ? "Select your section"
                : "Choose a degree first"}
          </option>
          {sections.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}

      <button
        onClick={save}
        disabled={loading === "save"}
        className="rounded-2xl bg-[image:var(--gradient-accent)] px-4 py-3.5 text-sm font-bold text-accent-foreground transition-transform active:scale-95 disabled:opacity-60"
      >
        {loading === "save" ? "Getting your timetable…" : submitLabel}
      </button>
      <p className="text-center text-[11px] text-muted-foreground">
        Your timetable is taken live from the university and then saved on this device.
      </p>
    </div>
  );
}
