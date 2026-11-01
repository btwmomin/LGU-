import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { readLocalUser } from "@/lib/localUser";
import {
  classroomConfigured,
  clearClassroomToken,
  connectClassroom,
  disconnectClassroom,
  ensureClassroomToken,
  fetchClassroomData,
  readClassroomData,
  saveClassroomData,
  setSubmissionState,
  type ClassroomData,
  type ClassroomWork,
} from "@/lib/classroom";

type Props = {
  /** Changed on every open so the view reloads the active profile's data. */
  sessionKey: string;
  onBack: () => void;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function dueLabel(dueAt: number): { text: string; tone: "danger" | "warn" | "ok" } {
  const now = Date.now();
  const diff = dueAt - now;
  const date = new Date(dueAt);
  const day = date.toLocaleDateString([], { weekday: "short" });
  const when = date.toLocaleDateString([], { day: "numeric", month: "short" });
  if (diff < 0) {
    const days = Math.floor(-diff / DAY_MS);
    return { text: days === 0 ? "Due today" : `Overdue · ${when}`, tone: "danger" };
  }
  if (diff < DAY_MS) {
    return { text: `Due today · ${date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`, tone: "warn" };
  }
  if (diff < 7 * DAY_MS) {
    return { text: `Due ${day}`, tone: "warn" };
  }
  return { text: `Due ${when}`, tone: "ok" };
}

const SUBMITTABLE = new Set(["NEW", "CREATED", "RECLAIMED_BY_STUDENT"]);

function submissionLabel(state: string | null): { text: string; tone: "ok" | "warn" | "muted" } | null {
  switch (state) {
    case "TURNED_IN":
      return { text: "Turned in", tone: "ok" };
    case "RETURNED":
      return { text: "Graded · returned", tone: "ok" };
    case "NEW":
    case "CREATED":
      return { text: "Not turned in", tone: "warn" };
    case "RECLAIMED_BY_STUDENT":
      return { text: "Unsubmitted", tone: "warn" };
    default:
      return null;
  }
}

function WorkCard({
  work,
  busy,
  onTurnIn,
}: {
  work: ClassroomWork;
  busy: boolean;
  onTurnIn: (work: ClassroomWork, turnIn: boolean) => void;
}) {
  const due = work.dueAt ? dueLabel(work.dueAt) : null;
  const status = submissionLabel(work.submissionState);
  const canSubmit = Boolean(work.submissionId) && SUBMITTABLE.has(work.submissionState ?? "");
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <a
        href={work.link}
        target="_blank"
        rel="noreferrer"
        className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2"
      >
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-semibold leading-snug text-card-foreground">{work.title}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{work.courseName}</p>
        </div>
        {due && (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
              due.tone === "danger"
                ? "bg-destructive/15 text-destructive"
                : due.tone === "warn"
                  ? "bg-warning/15 text-warning"
                  : "bg-secondary text-muted-foreground"
            }`}
          >
            {due.text}
          </span>
        )}
      </a>
      {status && (
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/60 pt-2">
          <span
            className={`text-[10px] font-bold uppercase tracking-wide ${
              status.tone === "ok" ? "text-accent" : status.tone === "warn" ? "text-warning" : "text-muted-foreground"
            }`}
          >
            {status.text}
          </span>
          {canSubmit && (
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => onTurnIn(work, true)}
              className="h-7 rounded-md bg-[image:var(--gradient-accent)] px-3 text-[11px] font-bold text-accent-foreground"
            >
              {busy ? "Working…" : "Turn in"}
            </Button>
          )}
          {work.submissionState === "TURNED_IN" && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => onTurnIn(work, false)}
              className="h-7 rounded-md px-3 text-[11px] font-semibold text-muted-foreground"
            >
              {busy ? "Working…" : "Unsubmit"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function MaterialCard({ mat }: { mat: ClassroomData["materials"][number] }) {
  const when = mat.postedAt
    ? new Date(mat.postedAt).toLocaleDateString([], { day: "numeric", month: "short" })
    : null;
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-semibold leading-snug text-card-foreground">{mat.title}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{mat.courseName}</p>
        </div>
        {when && <span className="shrink-0 text-[10px] text-muted-foreground">{when}</span>}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {mat.links.map((l) => (
          <a
            key={l.url}
            href={l.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-secondary-foreground transition-colors hover:bg-secondary/70"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
              <path d="M15 3h6v6" />
              <path d="M10 14 21 3" />
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            </svg>
            {l.label.length > 26 ? `${l.label.slice(0, 24)}…` : l.label}
          </a>
        ))}
      </div>
    </div>
  );
}

function Section({
  title,
  children,
  count,
}: {
  title: string;
  children: React.ReactNode;
  count: number;
}) {
  if (count === 0) return null;
  return (
    <section className="mt-4 first:mt-0">
      <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-accent">{title}</h3>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 rounded-xl border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
      {children}
    </p>
  );
}

const HEADER_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7 text-accent">
    <path d="M22 10 12 5 2 10l10 5 10-5Z" />
    <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
  </svg>
);

export function ClassroomPanel({ sessionKey, onBack }: Props) {
  const [data, setData] = useState<ClassroomData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [tab, setTab] = useState<"work" | "materials">("work");
  const [busyWorkId, setBusyWorkId] = useState<string | null>(null);

  useEffect(() => {
    setData(readClassroomData());
    setError(null);
    setConnected(false);
    setTab("work");
  }, [sessionKey]);

  const load = async (freshConnect: boolean) => {
    if (!classroomConfigured() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const accountId = readLocalUser()?.id;
      const token = freshConnect
        ? await connectClassroom(accountId)
        : await ensureClassroomToken(accountId);
      if (!token) {
        setConnected(false);
        setError("Google session ended. Tap Reconnect to sign in again.");
        return;
      }
      setConnected(true);
      const fresh = await fetchClassroomData(token, accountId);
      setData(fresh);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load Classroom right now.");
    } finally {
      setLoading(false);
    }
  };

  const handleTurnIn = async (work: ClassroomWork, turnIn: boolean) => {
    if (busyWorkId) return;
    setBusyWorkId(work.id);
    setError(null);
    try {
      const accountId = readLocalUser()?.id;
      const token = await ensureClassroomToken(accountId);
      if (!token) throw new Error("Google session ended. Tap Reconnect to sign in again.");
      await setSubmissionState(token, work, turnIn);
      setData((current) => {
        if (!current) return current;
        const works = current.works.map((w) =>
          w.id === work.id ? { ...w, submissionState: turnIn ? "TURNED_IN" : "RECLAIMED_BY_STUDENT" } : w,
        );
        const next = { ...current, works };
        saveClassroomData(next, accountId);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update the submission.");
    } finally {
      setBusyWorkId(null);
    }
  };

  const signOut = () => {
    disconnectClassroom();
    setConnected(false);
    setError(null);
  };

  if (!classroomConfigured()) {
    return (
      <div className="flex min-h-full flex-col text-center">
        <div className="mx-auto mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-secondary">{HEADER_ICON}</div>
        <h3 className="mt-3 text-sm font-bold text-card-foreground">Google Classroom</h3>
        <p className="mx-auto mt-2 max-w-[16rem] text-xs leading-relaxed text-muted-foreground">
          This needs a one-time setup: add a Google Classroom client ID for the app. Check back soon.
        </p>
        <Button type="button" variant="secondary" className="mt-auto h-11 w-full" onClick={onBack}>
          Back
        </Button>
      </div>
    );
  }

  if (!data && !connected && !loading) {
    return (
      <div className="flex min-h-full flex-col text-center">
        <div className="mx-auto mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-secondary">{HEADER_ICON}</div>
        <h3 className="mt-3 text-sm font-bold text-card-foreground">Google Classroom</h3>
        <p className="mx-auto mt-2 max-w-[16rem] text-xs leading-relaxed text-muted-foreground">
          Connect your Google account to see assignments, deadlines, teacher slides and materials — and turn work in — right here.
        </p>
        {error && <p className="mx-auto mt-3 max-w-[16rem] text-xs text-destructive">{error}</p>}
        <div className="mt-4 flex flex-col gap-2">
          <Button
            type="button"
            disabled={loading}
            onClick={() => void load(true)}
            className="h-12 bg-[image:var(--gradient-accent)] font-bold text-accent-foreground"
          >
            {loading ? "Connecting…" : "Connect Google account"}
          </Button>
          <Button type="button" variant="secondary" className="h-11" onClick={onBack}>
            Back
          </Button>
        </div>
      </div>
    );
  }

  const now = Date.now();
  const sorted = [...(data?.works ?? [])].sort((a, b) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity));
  const dueSoon = sorted.filter((w) => w.dueAt && w.dueAt >= now && w.dueAt < now + 7 * DAY_MS);
  const upcoming = sorted.filter((w) => w.dueAt && w.dueAt >= now + 7 * DAY_MS);
  const past = sorted
    .filter((w) => w.dueAt && w.dueAt < now && w.dueAt > now - 14 * DAY_MS)
    .sort((a, b) => (b.dueAt ?? 0) - (a.dueAt ?? 0));
  const recent = sorted.filter((w) => !w.dueAt && w.postedAt && w.postedAt > now - 14 * DAY_MS);

  const materials = [...(data?.materials ?? [])].sort((a, b) => (b.postedAt ?? 0) - (a.postedAt ?? 0));

  const saved = data ? new Date(data.savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : null;

  return (
    <div className="flex min-h-full flex-col">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary/60 p-1">
        {(
          [
            ["work", "Work"],
            ["materials", "Materials"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`h-8 rounded-lg text-xs font-bold transition-colors ${
              tab === key ? "bg-background text-card-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        {data
          ? `${data.courseCount} classes · saved ${saved} · needs internet to refresh`
          : "Connect to load your classes."}
      </p>

      {error && (
        <div className="mt-3 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}

      {data && tab === "work" ? (
        <>
          {dueSoon.length + upcoming.length + recent.length === 0 && past.length === 0 && (
            <EmptyNote>No assignments found in your active classes.</EmptyNote>
          )}
          <Section title="Due this week" count={dueSoon.length}>
            {dueSoon.map((w) => (
              <WorkCard key={w.id} work={w} busy={busyWorkId === w.id} onTurnIn={(work, t) => void handleTurnIn(work, t)} />
            ))}
          </Section>
          <Section title="Upcoming work" count={upcoming.length}>
            {upcoming.map((w) => (
              <WorkCard key={w.id} work={w} busy={busyWorkId === w.id} onTurnIn={(work, t) => void handleTurnIn(work, t)} />
            ))}
          </Section>
          <Section title="Recently posted" count={recent.length}>
            {recent.map((w) => (
              <WorkCard key={w.id} work={w} busy={busyWorkId === w.id} onTurnIn={(work, t) => void handleTurnIn(work, t)} />
            ))}
          </Section>
          <Section title="Past deadlines" count={past.length}>
            {past.map((w) => (
              <WorkCard key={w.id} work={w} busy={busyWorkId === w.id} onTurnIn={(work, t) => void handleTurnIn(work, t)} />
            ))}
          </Section>
        </>
      ) : null}

      {data && tab === "materials" ? (
        materials.length === 0 ? (
          <EmptyNote>No slides, PDFs or links posted by your teachers yet.</EmptyNote>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            {materials.map((m) => (
              <MaterialCard key={m.id} mat={m} />
            ))}
          </div>
        )
      ) : null}

      <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
        <Button type="button" variant="secondary" disabled={loading} onClick={() => void load(connected)} className="h-11 rounded-lg font-semibold">
          {loading ? "Loading…" : connected ? "Refresh" : "Reconnect"}
        </Button>
        {connected ? (
          <Button type="button" variant="ghost" onClick={signOut} className="h-11 rounded-lg font-semibold text-muted-foreground">
            Disconnect
          </Button>
        ) : (
          <Button type="button" variant="secondary" className="h-11" onClick={onBack}>
            Back
          </Button>
        )}
      </div>
    </div>
  );
}

/** Used by the sign-out path so a profile's Classroom token never lingers. */
export function forgetClassroomForProfile(accountId?: string | null) {
  clearClassroomToken(accountId);
}
