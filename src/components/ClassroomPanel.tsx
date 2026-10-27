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
  type ClassroomData,
  type ClassroomWork,
} from "@/lib/classroom";

type Props = {
  /** Changed on every open so the view reloads the active profile's data. */
  sessionKey: number;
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

function WorkCard({ work }: { work: ClassroomWork }) {
  const due = work.dueAt ? dueLabel(work.dueAt) : null;
  return (
    <a
      href={work.link}
      target="_blank"
      rel="noreferrer"
      className="block rounded-xl border border-border bg-card p-3 transition-colors hover:bg-secondary/60"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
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
      </div>
    </a>
  );
}

function Section({ title, works, empty }: { title: string; works: ClassroomWork[]; empty: string }) {
  return (
    <section className="mt-4 first:mt-0">
      <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-accent">{title}</h3>
      {works.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">{empty}</p>
      ) : (
        <div className="flex flex-col gap-2">{works.map((w) => <WorkCard key={w.id} work={w} />)}</div>
      )}
    </section>
  );
}

export function ClassroomPanel({ sessionKey, onBack }: Props) {
  const [data, setData] = useState<ClassroomData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const cached = readClassroomData();
    setData(cached);
    setError(null);
    setConnected(false);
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

  const signOut = () => {
    disconnectClassroom();
    setConnected(false);
    setError(null);
  };

  if (!classroomConfigured()) {
    return (
      <div className="flex min-h-full flex-col text-center">
        <div className="mx-auto mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-secondary">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7 text-accent">
            <path d="M22 10 12 5 2 10l10 5 10-5Z" />
            <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
          </svg>
        </div>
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

  if (!data && !connected) {
    return (
      <div className="flex min-h-full flex-col text-center">
        <div className="mx-auto mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-secondary">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7 text-accent">
            <path d="M22 10 12 5 2 10l10 5 10-5Z" />
            <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
          </svg>
        </div>
        <h3 className="mt-3 text-sm font-bold text-card-foreground">Google Classroom</h3>
        <p className="mx-auto mt-2 max-w-[16rem] text-xs leading-relaxed text-muted-foreground">
          Connect your Google account to see your assignments, upcoming work and deadlines right here.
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

  const saved = data ? new Date(data.savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : null;

  return (
    <div className="flex min-h-full flex-col">
      <p className="text-xs text-muted-foreground">
        {data
          ? `${data.courseCount} classes · saved ${saved} · needs internet to refresh`
          : "Connect to load your classes."}
      </p>

      {error && (
        <div className="mt-3 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}

      {data ? (
        <>
          {dueSoon.length + upcoming.length + recent.length === 0 && past.length === 0 && (
            <p className="mt-4 rounded-xl border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
              No assignments found in your active classes.
            </p>
          )}
          {dueSoon.length > 0 && <Section title="Due this week" works={dueSoon} empty="Nothing due this week." />}
          {upcoming.length > 0 && <Section title="Upcoming work" works={upcoming} empty="Nothing scheduled ahead." />}
          {recent.length > 0 && <Section title="Recently posted" works={recent} empty="No new posts." />}
          {past.length > 0 && <Section title="Past deadlines" works={past} empty="Nothing in the last two weeks." />}
        </>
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
