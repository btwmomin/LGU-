import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { canSkip, loadPortal, needToAttend, percent, savePortal, type PortalData } from "@/lib/portalHub";

const PORTAL_URL = "https://student.lgu.edu.pk/";
type Tab = "attendance" | "marks" | "fee";

/** Native in-app Student Portal hub, saved per timetable profile on this device. */
export function PortalViewer({ onClose, profileName, profileId }: { onClose: () => void; profileName: string; profileId: string }) {
  const [data, setData] = useState<PortalData>(() => loadPortal(profileId));
  const [tab, setTab] = useState<Tab>("attendance");
  const [newSubject, setNewSubject] = useState("");

  useEffect(() => savePortal(profileId, data), [profileId, data]);

  const update = (id: string, patch: Partial<PortalData["subjects"][number]>) =>
    setData((d) => ({ ...d, subjects: d.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));

  const addSubject = () => {
    const name = newSubject.trim();
    if (!name) return;
    setData((d) => ({ ...d, subjects: [...d.subjects, { id: crypto.randomUUID(), name, attended: 0, total: 0, marks: "" }] }));
    setNewSubject("");
  };

  const totals = data.subjects.reduce((a, s) => ({ a: a.a + s.attended, t: a.t + s.total }), { a: 0, t: 0 });
  const overall = percent(totals.a, totals.t);

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background">
      <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close portal">← Back</Button>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">Student Portal</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <section className="rounded-xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
          <p className="text-xs text-muted-foreground">Profile</p>
          <p className="text-lg font-bold text-card-foreground">{profileName}</p>
          <Input
            value={data.roll}
            onChange={(e) => setData((d) => ({ ...d, roll: e.target.value }))}
            placeholder="Roll no, e.g. FA-2026/BSCS/133"
            className="mt-2"
            aria-label="Roll number"
          />
          <div className="mt-3 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-lg bg-muted p-2">
              <p className={`text-xl font-bold ${overall >= 75 || totals.t === 0 ? "text-accent" : "text-destructive"}`}>{totals.t ? `${overall}%` : "—"}</p>
              <p className="text-xs text-muted-foreground">Overall attendance</p>
            </div>
            <div className="rounded-lg bg-muted p-2">
              <p className={`text-xl font-bold ${data.feePaid ? "text-accent" : "text-destructive"}`}>{data.feePaid ? "Paid" : "Pending"}</p>
              <p className="text-xs text-muted-foreground">Fee</p>
            </div>
          </div>
        </section>

        <div className="mt-4 grid grid-cols-3 gap-1 rounded-lg bg-muted p-1" role="tablist">
          {(["attendance", "marks", "fee"] as Tab[]).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`rounded-md py-2 text-sm font-semibold capitalize ${tab === t ? "bg-card text-card-foreground shadow" : "text-muted-foreground"}`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab !== "fee" && (
          <div className="mt-4 space-y-3">
            {data.subjects.length === 0 && (
              <p className="text-center text-sm text-muted-foreground">Add your subjects below to start tracking.</p>
            )}
            {data.subjects.map((s) => {
              const p = percent(s.attended, s.total);
              const safe = p >= 75 || s.total === 0;
              return (
                <div key={s.id} className="rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate font-semibold text-card-foreground">{s.name}</p>
                    {tab === "attendance" ? (
                      <span className={`text-sm font-bold ${safe ? "text-accent" : "text-destructive"}`}>{s.total ? `${p}%` : "—"}</span>
                    ) : (
                      <button className="text-xs text-muted-foreground" onClick={() => setData((d) => ({ ...d, subjects: d.subjects.filter((x) => x.id !== s.id) }))}>Remove</button>
                    )}
                  </div>
                  {tab === "attendance" ? (
                    <>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {s.attended}/{s.total} classes ·{" "}
                        {safe ? `You can skip ${canSkip(s.attended, s.total)}` : `Attend next ${needToAttend(s.attended, s.total)} to reach 75%`}
                      </p>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <Button size="sm" onClick={() => update(s.id, { attended: s.attended + 1, total: s.total + 1 })}>Present</Button>
                        <Button size="sm" variant="secondary" onClick={() => update(s.id, { total: s.total + 1 })}>Absent</Button>
                      </div>
                    </>
                  ) : (
                    <Input
                      className="mt-2"
                      value={s.marks}
                      onChange={(e) => update(s.id, { marks: e.target.value })}
                      placeholder="e.g. Mid 22/30, Quiz 8/10"
                      aria-label={`${s.name} marks`}
                    />
                  )}
                </div>
              );
            })}
            <div className="flex gap-2">
              <Input value={newSubject} onChange={(e) => setNewSubject(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addSubject()} placeholder="Add subject" aria-label="New subject" />
              <Button onClick={addSubject}>Add</Button>
            </div>
          </div>
        )}

        {tab === "fee" && (
          <div className="mt-4 rounded-xl border border-border bg-card p-4">
            <p className="font-semibold text-card-foreground">This semester's fee</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant={data.feePaid ? "default" : "secondary"} onClick={() => setData((d) => ({ ...d, feePaid: true }))}>Paid</Button>
              <Button variant={!data.feePaid ? "default" : "secondary"} onClick={() => setData((d) => ({ ...d, feePaid: false }))}>Pending</Button>
            </div>
          </div>
        )}

        <Button variant="outline" className="mt-6 w-full" onClick={() => window.open(PORTAL_URL, "_blank", "noopener,noreferrer")}>
          Open official LGU portal (vouchers, official results)
        </Button>
      </div>
    </div>
  );
}
