import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  REMINDER_MINUTES,
  ensureReminderWorker,
  readReminderSettings,
  saveReminderSettings,
  type ReminderSettings,
} from "@/lib/reminders";

type Props = { open: boolean; onClose: () => void; onChange: (s: ReminderSettings) => void };

export function ReminderSettingsPanel({ open, onClose, onChange }: Props) {
  const [s, setS] = useState<ReminderSettings>(() => readReminderSettings());
  if (!open) return null;

  const update = async (next: ReminderSettings) => {
    if (next.enabled) {
      await ensureReminderWorker();
      if (typeof Notification !== "undefined" && Notification.permission === "default") {
        try { await Notification.requestPermission(); } catch { /* ignore */ }
      }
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
          Get a notification {REMINDER_MINUTES} minutes before each class in this profile's timetable.
        </p>
        <Button variant="secondary" className="mt-5 h-11 w-full" onClick={onClose}>Done</Button>
      </div>
    </>
  );
}
