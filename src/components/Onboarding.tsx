import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AppTutorial } from "@/components/AppTutorial";
import { SchedulePicker } from "@/components/SchedulePicker";
import { type CustomSchedule } from "@/lib/customSchedule";
import { addAccount, listAccounts, switchAccount } from "@/lib/localUser";

type Props = {
  onDone: (custom: CustomSchedule | null) => void;
  /** True when a local profile already exists (e.g. after switching) — skip welcome/name. */
  hasProfile?: boolean;
};

export function Onboarding({ onDone, hasProfile = false }: Props) {
  const [step, setStep] = useState<"welcome" | "tutorial" | "name" | "schedule">(
    hasProfile ? "schedule" : "welcome",
  );
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const inputClass =
    "w-full rounded-xl border border-border bg-secondary px-3 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-accent";

  const continueWithName = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please add your name.");
      return;
    }
    const existing = listAccounts().find(
      (a) => a.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (existing) switchAccount(existing.id);
    else addAccount(trimmed);
    setError(null);
    setStep("schedule");
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-background">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-1 flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
        {step === "welcome" ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="rounded-2xl bg-[image:var(--gradient-accent)] px-5 py-2.5 text-xl font-bold tracking-tight text-accent-foreground">
              Schedule X
            </span>
            <h1 className="mt-8 text-3xl font-bold tracking-tight text-foreground">
              Welcome 👋
            </h1>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Pick your semester, degree and section — we bring your timetable
              straight from the university and keep it on your phone.
            </p>
            <p className="mt-6 text-xs text-muted-foreground">
              Takes less than a minute to set up.
            </p>
            <p className="mt-8 text-xs font-medium tracking-wide text-muted-foreground">
              Made by Momin
            </p>
            <Button
              type="button"
              onClick={() => setStep("tutorial")}
              className="mt-10 h-auto w-full max-w-xs rounded-2xl bg-[image:var(--gradient-accent)] px-4 py-3.5 text-sm font-bold text-accent-foreground transition-transform active:scale-95"
            >
              Get started
            </Button>
          </div>
        ) : step === "tutorial" ? (
          <AppTutorial onClose={() => setStep("name")} />
        ) : step === "name" ? (
          <div className="flex flex-1 flex-col">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              What should we call you?
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Your name stays on this device.
            </p>
            <div className="mt-6 flex flex-col gap-4">
              <input
                value={name}
                autoFocus
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                placeholder="e.g. Ali Khan"
                className={inputClass}
              />
              {error && (
                <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </p>
              )}
              <Button
                type="button"
                onClick={continueWithName}
                className="h-auto rounded-2xl bg-[image:var(--gradient-accent)] px-4 py-3.5 text-sm font-bold text-accent-foreground transition-transform active:scale-95"
              >
                Continue
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Choose your class
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Select from the university's own lists — no typing needed.
            </p>
            <div className="mt-6">
              <SchedulePicker onSaved={(value) => onDone(value)} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
