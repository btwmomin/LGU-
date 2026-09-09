import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DAYS, formatTime12, type Day, type Entry } from "@/data/schedule";
import { readOffline, saveOffline } from "@/lib/offline";
import { Link } from "@tanstack/react-router";
import { SidePanel } from "@/components/SidePanel";
import { readCustomSchedule, type CustomSchedule } from "@/lib/customSchedule";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Onboarding, isOnboarded } from "@/components/Onboarding";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LGU Section & Schedule — BSCS Section G" },
      {
        name: "description",
        content:
          "Live class timetable for LGU BSCS Section G, Fall 2026: subjects, teachers, timings, rooms and breaks.",
      },
      { property: "og:title", content: "LGU Section & Schedule — BSCS Section G" },
      {
        property: "og:description",
        content: "Live class timetable for LGU BSCS Section G, Fall 2026.",
      },
    ],
  }),
  component: Index,
});

function todayDay(): Day {
  const name = new Date().toLocaleDateString("en-US", { weekday: "long" });
  return (DAYS as string[]).includes(name) ? (name as Day) : "Monday";
}

async function fetchSchedule(): Promise<Entry[]> {
  const { data, error } = await supabase
    .from("schedule_entries")
    .select("*")
    .order("day")
    .order("sort_order");
  if (error) throw error;
  return (data ?? []) as Entry[];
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
  const [showOnboarding, setShowOnboarding] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    setDay(todayDay());
    if (!isOnboarded()) {
      setShowOnboarding(true);
      return;
    }
    setCustom(readCustomSchedule());
  }, []);

  const cached = useMemo(() => readOffline<Entry[]>("schedule"), []);

  const { data, isLoading, isFetching, error, refetch, dataUpdatedAt } = useQuery({
    queryKey: ["schedule"],
    queryFn: fetchSchedule,
    initialData: cached?.value,
    initialDataUpdatedAt: () => cached?.savedAt,
  });

  useEffect(() => {
    if (data?.length) saveOffline("schedule", data);
  }, [data]);

  useEffect(() => {
    const channel = supabase
      .channel("schedule-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "schedule_entries" },
        () => queryClient.invalidateQueries({ queryKey: ["schedule"] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const activeEntries = custom ? custom.entries : (data ?? []);

  const slots = useMemo(
    () => activeEntries.filter((e) => e.day === day),
    [activeEntries, day],
  );

  const lastUpdated = useMemo(() => {
    const stamps = (data ?? []).map((e) => new Date(e.updated_at).getTime());
    if (!stamps.length) return null;
    return new Date(Math.max(...stamps)).toLocaleDateString([], {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }, [data]);

  return (
    <main className="min-h-screen bg-background pb-16">
      {showOnboarding && (
        <Onboarding
          onDone={(c) => {
            setCustom(c ?? readCustomSchedule());
            setShowOnboarding(false);
          }}
        />
      )}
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
                {custom
                  ? [custom.degree, custom.section && `Section ${custom.section}`]
                      .filter(Boolean)
                      .join(" ") || "My Schedule"
                  : "BSCS Section G"}
              </span>
              <p className="mt-2 truncate text-xs text-muted-foreground">
                {custom
                  ? [custom.year, "Saved on this device"].filter(Boolean).join(" · ")
                  : "LGU · Batch Fa 2026 · Section & Schedule"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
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
            <button
              onClick={() => refetch()}
              aria-label="Refresh schedule"
              className="shrink-0 rounded-full border border-border bg-secondary p-2.5 text-secondary-foreground transition-colors hover:bg-accent/15"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
              >
                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                <path d="M21 3v6h-6" />
              </svg>
            </button>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${error ? "bg-destructive" : "bg-success shadow-[0_0_8px_var(--success)]"}`}
            />
            <span className="text-[11px] text-muted-foreground">
              {custom
                ? `Your schedule · saved ${new Date(custom.savedAt).toLocaleDateString([], { day: "numeric", month: "short" })}`
                : error
                ? data?.length
                  ? "Offline · showing your saved copy"
                  : "Couldn't load the schedule"
                : `Live · last updated ${lastUpdated ?? "—"}${
                    dataUpdatedAt
                      ? ` · synced ${new Date(dataUpdatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
                      : ""
                  }`}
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

        {isLoading && !custom ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl border border-border bg-card"
              />
            ))}
          </div>
        ) : slots.length === 0 ? (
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
