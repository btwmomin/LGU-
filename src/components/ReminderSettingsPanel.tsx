import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  REMINDER_OPTIONS,
  readReminderSettings,
  saveReminderSettings,
  type ReminderSettings,
} from "@/lib/reminders";

type Props = { open: boolean; onClose: () => void; onChange: (s: ReminderSettings) => void };

export function ReminderSettingsPanel({ open, onClose, onChange }: Props) {
  const [s, setS] = useState<ReminderSettings>(() => readReminderSettings());
  if (!open) return null;

  const update = async (next: ReminderSettings) => {
    if (next.enabled && typeof Notification !== "undefined" && Notification.permission === "default") {
      try { await Notification.requestPermission(); } catch { /* ignore */ }
    }
    setS(next);
    saveReminderSettings(next);
    onChange(next);
  };

  return (
    <>
      <div onClick={onClose} className="fixed inset-0 z-40 bg-background/75 backdrop-blur-sm" />
      <div className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-xl rounded-t-2xl border border-border bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between">
          <p className="text-base font-bold text-card-foreground">Class reminders</p>
          <button
            role="switch"
            aria-checked={s.enabled}
            aria-label="Enable reminders"
            onClick={() => update({ ...s, enabled: !s.enabled })}
            className={`relative h-7 w-12 rounded-full transition-colors ${s.enabled ? "bg-accent" : "bg-secondary"}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-background transition-all ${s.enabled ? "left-6" : "left-1"}`} />
          </button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          For this profile's timetable. Reminders appear while the app is open.
        </p>
        <p className="mt-4 text-xs font-semibold text-card-foreground">Notify me before class</p>
        <div className="mt-2 grid grid-cols-5 gap-2">
          {REMINDER_OPTIONS.map((m) => (
            <button
              key={m}
              disabled={!s.enabled}
              onClick={() => update({ ...s, minutesBefore: m })}
              className={`rounded-lg border py-2 text-sm font-medium disabled:opacity-40 ${
                s.minutesBefore === m
                  ? "border-transparent bg-[image:var(--gradient-accent)] text-accent-foreground"
                  : "border-border bg-secondary text-muted-foreground"
              }`}
            >
              {m < 60 ? `${m}m` : "1h"}
            </button>
          ))}
        </div>
        <Button variant="secondary" className="mt-5 h-11 w-full" onClick={onClose}>Done</Button>
      </div>
    </>
  );
}
