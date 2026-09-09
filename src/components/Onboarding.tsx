import { useState } from "react";
import { parseScheduleText } from "@/lib/parseSchedule";
import { saveCustomSchedule, type CustomSchedule } from "@/lib/customSchedule";
import { addAccount, listAccounts } from "@/lib/localUser";

const FLAG_KEY = "lgu-onboarded-v1";

export function isOnboarded(): boolean {
  try {
    return localStorage.getItem(FLAG_KEY) === "1";
  } catch {
    return true;
  }
}

function markOnboarded() {
  try {
    localStorage.setItem(FLAG_KEY, "1");
  } catch {}
}

type Props = {
  onDone: (custom: CustomSchedule | null) => void;
};

export function Onboarding({ onDone }: Props) {
  const [step, setStep] = useState<"welcome" | "setup">("welcome");
  const [name, setName] = useState("");
  const [degree, setDegree] = useState("");
  const [year, setYear] = useState("");
  const [section, setSection] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const inputClass =
    "w-full rounded-xl border border-border bg-secondary px-3 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-accent";

  const finish = (custom: CustomSchedule | null) => {
    const trimmed = name.trim();
    if (trimmed) {
      const exists = listAccounts().some(
        (a) => a.name.toLowerCase() === trimmed.toLowerCase(),
      );
      if (!exists) addAccount(trimmed);
    }
    if (custom) saveCustomSchedule(custom);
    markOnboarded();
    onDone(custom);
  };

  const submit = () => {
    if (!name.trim()) {
      setError("Please add your name.");
      return;
    }
    if (!degree.trim()) {
      setError("Please type your degree, e.g. BS CS or BS Cyber Security.");
      return;
    }
    if (!text.trim()) {
      setError("Paste your timetable text so we can build your schedule.");
      return;
    }
    const entries = parseScheduleText(text);
    if (!entries.length) {
      setError(
        "Couldn't read any classes from that text. Include day names and times.",
      );
      return;
    }
    finish({
      year: year.trim(),
      degree: degree.trim(),
      section: section.trim(),
      entries,
      savedAt: Date.now(),
    });
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-background">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
        {step === "welcome" ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="rounded-2xl bg-[image:var(--gradient-accent)] px-4 py-2 text-lg font-bold tracking-tight text-accent-foreground">
              LGU Section & Schedule
            </span>
            <h1 className="mt-8 text-3xl font-bold tracking-tight text-foreground">
              Welcome 👋
            </h1>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Your personal class timetable — always on your phone, works fully
              offline, and made just for your section.
            </p>
            <p className="mt-6 text-xs text-muted-foreground">
              Takes less than a minute to set up.
            </p>
            <button
              onClick={() => setStep("setup")}
              className="mt-10 w-full max-w-xs rounded-2xl bg-[image:var(--gradient-accent)] px-4 py-3.5 text-sm font-bold text-accent-foreground transition-transform active:scale-95"
            >
              Get started
            </button>
          </div>
        ) : (
          <div className="flex flex-1 flex-col">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Set up your schedule
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Answer a few basics — everything stays on this device.
            </p>

            <div className="mt-6 flex flex-col gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  Your name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ali Khan"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  Degree
                </label>
                <input
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="e.g. BS CS, BS Cyber Security"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    Year / Semester
                  </label>
                  <input
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="1st Semester"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    Section
                  </label>
                  <input
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    placeholder="G"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  Your timetable text
                </label>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={8}
                  placeholder="Paste your timetable here (like the text from the LGU portal) — we'll arrange it into a clean schedule for you."
                  className={`${inputClass} resize-none`}
                />
              </div>

              {error && (
                <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </p>
              )}

              <button
                onClick={submit}
                className="rounded-2xl bg-[image:var(--gradient-accent)] px-4 py-3.5 text-sm font-bold text-accent-foreground transition-transform active:scale-95"
              >
                Save my schedule
              </button>
              <button
                onClick={() => {
                  if (!name.trim()) {
                    setError("Please add your name first.");
                    return;
                  }
                  finish(null);
                }}
                className="rounded-2xl border border-border bg-secondary px-4 py-3 text-sm font-medium text-secondary-foreground"
              >
                Skip — use the default BSCS Section G schedule
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
