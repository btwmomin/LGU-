import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { DAYS, formatTime12, type Day, type Entry } from "@/data/schedule";
import { Link } from "@tanstack/react-router";
import { SidePanel } from "@/components/SidePanel";
import { readCustomSchedule, saveCustomSchedule, type CustomSchedule } from "@/lib/customSchedule";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Onboarding } from "@/components/Onboarding";
import { readLocalUser } from "@/lib/localUser";
import { toast } from "sonner";
import { randomJoke } from "@/lib/jokes";
import { fetchLguTimetable } from "@/lib/lguCheck.functions";
import {
  fingerprint,
  markCheckedToday,
  readLastCheckDate,
  todayKey,
} from "@/lib/lguSync";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Schedule X — Your offline class timetable" },
      {
        name: "description",
        content:
          "Schedule X keeps your class timetable on your phone: subjects, teachers, timings, rooms and breaks, fully offline.",
      },
      { property: "og:title", content: "Schedule X — Your offline class timetable" },
      {
        property: "og:description",
        content: "Your class timetable, saved on your device and available offline.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function todayDay(): Day {
  const name = new Date().toLocaleDateString("en-US", { weekday: "long" });
  return (DAYS as string[]).includes(name) ? (name as Day) : "Monday";
}

function ClassCard({ e }: { e: Entry }) {
  return (
    <article className="relative overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
      <span className="absolute inset-y-0 left-0 w-1 bg-[image:var(--gradient-accent)]" />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <h3 className="min-w-0 text-base font-semibold leading-snug text-card-foreground">
          {e.subject}
        </h3>
        {e.room && (
          <span className="shrink-0 rounded-full border border-border bg-secondary px-2.5 py-1 text-[11px] font-medium tracking-wide text-secondary-foreground">
            {e.room}
          </span>
        )}
      </div>
      {e.teacher && (
        <p className="mt-1 truncate text-sm text-muted-foreground">{e.teacher}</p>
      )}
      <p className="mt-3 text-sm font-medium text-accent">
        {formatTime12(e.start_time)} – {formatTime12(e.end_time)}
      </p>
    </article>
  );
}

function BreakCard({ e }: { e: Entry }) {
  return (
    <article className="rounded-2xl border border-dashed border-warning/50 bg-warning/5 px-4 py-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-[0.18em] text-warning">BREAK</p>
          <p className="truncate text-sm text-muted-foreground">
            {e.subject ?? "Free time"}
          </p>
        </div>
        <p className="shrink-0 text-sm font-medium text-muted-foreground">
          {formatTime12(e.start_time)} – {formatTime12(e.end_time)}
        </p>
      </div>
    </article>
  );
}

function Index() {
  const [day, setDay] = useState<Day>("Monday");
  const [menuOpen, setMenuOpen] = useState(false);
  const [custom, setCustom] = useState<CustomSchedule | null>(null);
  const [ready, setReady] = useState(false);
  const lastJoke = useRef<string | undefined>(undefined);

  const showJoke = () => {
    const joke = randomJoke(lastJoke.current);
    lastJoke.current = joke;
    toast("Schedule X says", { description: joke, duration: 5000 });
  };

  useEffect(() => {
    setDay(todayDay());
    setCustom(readLocalUser() ? readCustomSchedule() : null);
    setReady(true);
  }, []);

  // Pop a sarcastic notification shortly after the schedule opens.
  useEffect(() => {
    if (!custom) return;
    const t = setTimeout(showJoke, 4000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [custom === null]);

  // Daily cross-check against the LGU timetable portal: once per day, when
  // online, re-fetch this profile's chosen timetable and auto-update the
  // saved schedule if the portal changed. Stays silent when offline/failing.
  useEffect(() => {
    if (!custom?.source) return;
    if (readLastCheckDate() === todayKey()) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;

    let cancelled = false;
    (async () => {
      try {
        const result = await fetchLguTimetable({ data: custom.source! });
        if (cancelled || !result.ok) return;
        markCheckedToday(todayKey());
        if (fingerprint(result.entries) === fingerprint(custom.entries)) {
          toast("Schedule verified", {
            description: "Matches the university timetable.",
            duration: 4000,
          });
          return;
        }
        const updated = { ...custom, entries: result.entries, savedAt: Date.now() };
        saveCustomSchedule(updated);
        if (!cancelled) {
          setCustom(readCustomSchedule(readLocalUser()?.id));
          toast.success("Timetable updated", {
            description: "Synced with the university — your schedule was out of date.",
            duration: 6000,
          });
        }
      } catch {
        /* offline or portal unreachable — try again tomorrow */
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [custom === null]);

  const slots = useMemo(
    () => (custom?.entries ?? []).filter((e) => e.day === day),
    [custom, day],
  );

  if (!ready) return <main className="min-h-screen bg-background" />;

  if (!custom) {
    return (
      <Onboarding
        onDone={(c) => setCustom(c ?? readCustomSchedule())}
      />
    );
  }

  return (
    <main className="min-h-screen bg-background pb-16">
      <SidePanel
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        custom={custom}
        onChange={setCustom}
      />
      <header className="sticky top-0 z-10 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto max-w-xl px-4 pt-5 pb-3">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="shrink-0 rounded-full border border-border bg-secondary p-2.5 text-secondary-foreground transition-colors hover:bg-accent/15"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="min-w-0">
              <span className="inline-flex max-w-full items-center truncate rounded-xl bg-[image:var(--gradient-accent)] px-3 py-1.5 text-sm font-bold tracking-tight text-accent-foreground">
                {[custom.degree, custom.section && `Section ${custom.section}`]
                  .filter(Boolean)
                  .join(" ") || "My Schedule"}
              </span>
              <p className="mt-2 truncate text-xs text-muted-foreground">
                {[custom.year, "Saved on this device"].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={showJoke}
                aria-label="Sarcastic notification"
                className="shrink-0 rounded-full border border-border bg-secondary p-2.5 text-secondary-foreground transition-colors hover:bg-accent/15"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
              </button>
              <ThemeToggle />
              <Link
                to="/profile"
                aria-label="My account"
                className="shrink-0 rounded-full border border-border bg-secondary p-2.5 text-secondary-foreground transition-colors hover:bg-accent/15"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4">
                  <path d="M20 21a8 8 0 1 0-16 0" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </Link>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-success shadow-[0_0_8px_var(--success)]" />
            <span className="text-[11px] text-muted-foreground">
              Offline · saved{" "}
              {new Date(custom.savedAt).toLocaleDateString([], {
                day: "numeric",
                month: "short",
              })}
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

      <section
        key={day}
        className="mx-auto max-w-xl animate-[fade-slide_260ms_ease-out] px-4 pt-5"
      >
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
            {slots.map((e) =>
              e.kind === "break" ? (
                <BreakCard key={e.id} e={e} />
              ) : (
                <ClassCard key={e.id} e={e} />
              ),
            )}
          </div>
        )}
      </section>
    </main>
  );
}
