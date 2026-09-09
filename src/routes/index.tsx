import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DAYS, LAST_UPDATED, SCHEDULE, type Day, type Slot } from "@/data/schedule";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LGU Section & Schedule — BS-SC Section G" },
      {
        name: "description",
        content:
          "Daily class timetable for LGU BS-SC Section G, Fall 2026: subjects, teachers, timings, rooms and breaks.",
      },
      { property: "og:title", content: "LGU Section & Schedule — BS-SC Section G" },
      {
        property: "og:description",
        content: "Daily class timetable for LGU BS-SC Section G, Fall 2026.",
      },
    ],
  }),
  component: Index,
});

function todayDay(): Day {
  const name = new Date().toLocaleDateString("en-US", { weekday: "long" });
  return (DAYS as string[]).includes(name) ? (name as Day) : "Monday";
}

function ClassCard({ slot }: { slot: Extract<Slot, { kind: "class" }> }) {
  return (
    <article className="relative overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
      <span className="absolute inset-y-0 left-0 w-1 bg-[image:var(--gradient-accent)]" />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <h3 className="min-w-0 text-base font-semibold leading-snug text-card-foreground">
          {slot.subject}
        </h3>
        <span className="shrink-0 rounded-full border border-border bg-secondary px-2.5 py-1 text-[11px] font-medium tracking-wide text-secondary-foreground">
          {slot.room}
        </span>
      </div>
      <p className="mt-1 truncate text-sm text-muted-foreground">{slot.teacher}</p>
      <p className="mt-3 text-sm font-medium text-accent">
        {slot.start} – {slot.end}
      </p>
    </article>
  );
}

function BreakCard({ slot }: { slot: Extract<Slot, { kind: "break" }> }) {
  return (
    <article className="rounded-2xl border border-dashed border-warning/50 bg-warning/5 px-4 py-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-[0.18em] text-warning">BREAK</p>
          <p className="truncate text-sm text-muted-foreground">{slot.label}</p>
        </div>
        <p className="shrink-0 text-sm font-medium text-muted-foreground">
          {slot.start} – {slot.end}
        </p>
      </div>
    </article>
  );
}

function Index() {
  const [day, setDay] = useState<Day>("Monday");
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    setDay(todayDay());
  }, []);

  const slots = useMemo(() => SCHEDULE[day], [day]);

  const refresh = () => {
    setSpinning(true);
    setTimeout(() => {
      setSpinning(false);
      setRefreshedAt(
        new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
      );
    }, 600);
  };

  return (
    <main className="min-h-screen bg-background pb-16">
      <header className="sticky top-0 z-10 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto max-w-xl px-4 pt-5 pb-3">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-xl bg-[image:var(--gradient-accent)] px-3 py-1.5 text-sm font-bold tracking-tight text-accent-foreground">
                BS-SC Section G
              </span>
              <p className="mt-2 truncate text-xs text-muted-foreground">
                LGU · Batch Fa 2026 · Section & Schedule
              </p>
            </div>
            <button
              onClick={refresh}
              aria-label="Refresh schedule"
              className="shrink-0 rounded-full border border-border bg-secondary p-2.5 text-secondary-foreground transition-colors hover:bg-accent/15"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className={`h-4 w-4 ${spinning ? "animate-spin" : ""}`}
              >
                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                <path d="M21 3v6h-6" />
              </svg>
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-success shadow-[0_0_8px_var(--success)]" />
            <span className="text-[11px] text-muted-foreground">
              Last updated {LAST_UPDATED}
              {refreshedAt ? ` · synced ${refreshedAt}` : ""}
            </span>
          </div>

          <nav className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {DAYS.map((d) => {
              const active = d === day;
              return (
                <button
                  key={d}
                  onClick={() => setDay(d)}
                  className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 ${
                    active
                      ? "border-transparent bg-[image:var(--gradient-accent)] text-accent-foreground"
                      : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {d.slice(0, 3)}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <section key={day} className="mx-auto max-w-xl animate-[fade-slide_260ms_ease-out] px-4 pt-5">
        <h1 className="mb-4 text-xl font-bold tracking-tight text-foreground">
          {day}
          {day === todayDay() && (
            <span className="ml-2 align-middle text-[11px] font-semibold uppercase tracking-widest text-accent">
              Today
            </span>
          )}
        </h1>

        {slots.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center">
            <p className="text-sm text-muted-foreground">No classes scheduled.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {slots.map((slot, i) =>
              slot.kind === "class" ? (
                <ClassCard key={i} slot={slot} />
              ) : (
                <BreakCard key={i} slot={slot} />
              ),
            )}
          </div>
        )}
      </section>
    </main>
  );
}
