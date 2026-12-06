import { useEffect, useState } from "react";
import { AppTutorial } from "@/components/AppTutorial";
import { SchedulePicker } from "@/components/SchedulePicker";
import { ClassroomPanel } from "@/components/ClassroomPanel";
import { openPortal } from "@/lib/openPortal";
import { refreshScheduleX } from "@/lib/appUpdate";
import { Button } from "@/components/ui/button";
import { readCustomSchedule, type CustomSchedule } from "@/lib/customSchedule";
import { toast } from "sonner";
import {
  MAX_ACCOUNTS,
  addAccount,
  listAccounts,
  logoutAll,
  logoutCurrent,
  readLocalUser,
  switchAccount,
  type LocalUser,
} from "@/lib/localUser";

type Props = {
  open: boolean;
  onClose: () => void;
  custom: CustomSchedule | null;
  onChange: (value: CustomSchedule | null) => void;
};

type View = "profiles" | "name" | "schedule" | "logout" | "classroom";

export function SidePanel({ open, onClose, onChange }: Props) {
  const [view, setView] = useState<View>("profiles");
  const [accounts, setAccounts] = useState<LocalUser[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const refreshAccounts = () => {
    setAccounts(listAccounts());
    setActiveId(readLocalUser()?.id ?? null);
  };

  useEffect(() => {
    if (!open) return;
    setView("profiles");
    setNewName("");
    setError(null);
    refreshAccounts();
  }, [open]);

  const orderedAccounts = [...accounts].sort((a, b) => {
    if (a.id === activeId) return -1;
    if (b.id === activeId) return 1;
    return 0;
  });

  const selectProfile = (account: LocalUser) => {
    if (account.id === activeId) {
      onClose();
      return;
    }
    switchAccount(account.id);
    setActiveId(account.id);
    onChange(readCustomSchedule(account.id));
    onClose();
  };

  const createProfile = () => {
    const result = addAccount(newName);
    if (!result.ok) {
      setError(result.reason ?? "Couldn't add that profile.");
      return;
    }
    setError(null);
    refreshAccounts();
    setView("schedule");
  };

  const logoutCurrentProfile = () => {
    logoutCurrent();
    const next = readLocalUser();
    onChange(next ? readCustomSchedule(next.id) : null);
    onClose();
  };

  const logoutEverything = () => {
    logoutAll();
    onChange(null);
    onClose();
  };

  const updateToLatestVersion = () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      toast.error("Connect to the internet to get the latest version.");
      return;
    }
    toast("Refreshing Schedule X to its latest version…");
    onClose();
    void refreshScheduleX();
  };

  return (
    <>
      {tutorialOpen && <AppTutorial onClose={() => setTutorialOpen(false)} />}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-background/75 backdrop-blur-sm transition-opacity duration-200 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        aria-label="Profiles"
        className={`fixed inset-y-0 left-0 z-50 flex w-[88%] max-w-xs flex-col border-r border-border bg-card shadow-[var(--shadow-card)] transition-transform duration-200 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-card-foreground">
              {view === "profiles"
                ? "Profiles"
                : view === "name"
                  ? "New profile"
                  : view === "classroom"
                    ? "Google Classroom"
                    : view === "logout"
                      ? "Log out"
                      : "Choose class"}
            </p>
            {view === "profiles" && (
              <p className="mt-0.5 text-xs text-muted-foreground">Tap a profile to switch</p>
            )}
          </div>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            onClick={onClose}
            aria-label="Close profiles"
            className="shrink-0 rounded-full"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4">
          {view === "profiles" ? (
            <div className="flex min-h-full flex-col">
              <div className="flex flex-col gap-2">
                {orderedAccounts.map((account) => {
                  const isActive = account.id === activeId;
                  const schedule = readCustomSchedule(account.id);
                  return (
                    <Button
                      key={account.id}
                      type="button"
                      variant="ghost"
                      onClick={() => selectProfile(account)}
                      className={`h-auto w-full justify-start gap-3 rounded-lg border px-3 py-3 text-left ${
                        isActive
                          ? "border-accent bg-accent/10 hover:bg-accent/15"
                          : "border-border bg-secondary hover:bg-secondary/80"
                      }`}
                    >
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${
                        isActive
                          ? "bg-[image:var(--gradient-accent)] text-accent-foreground"
                          : "bg-card text-card-foreground"
                      }`}>
                        {account.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate text-sm font-semibold text-card-foreground">
                            {account.name}
                          </span>
                          {isActive && (
                            <span className="shrink-0 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-bold text-success">
                              Current
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
                          {schedule
                            ? [schedule.degree, schedule.section && `Section ${schedule.section}`]
                                .filter(Boolean)
                                .join(" · ")
                            : "No timetable saved"}
                        </span>
                      </span>
                      {!isActive && (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-muted-foreground">
                          <path d="m9 18 6-6-6-6" />
                        </svg>
                      )}
                    </Button>
                  );
                })}
              </div>

              <Button
                type="button"
                variant="secondary"
                onClick={() => setView("classroom")}
                className="mt-2 h-12 w-full justify-start gap-3 rounded-lg border border-border font-semibold"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-accent">
                  <path d="M22 10 12 5 2 10l10 5 10-5Z" />
                  <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
                </svg>
                Google Classroom
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  onClose();
                  void openPortal();
                }}
                className="mt-2 h-12 w-full justify-start gap-3 rounded-lg border border-border font-semibold"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-accent">
                  <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
                  <path d="M4 5.5v16M8 7h8M8 11h8" />
                </svg>
                Student Portal
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setTutorialOpen(true);
                  onClose();
                }}
                className="mt-2 h-12 w-full justify-start gap-3 rounded-lg border border-border font-semibold"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-accent">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9.6 9a2.5 2.5 0 1 1 4.8 1c-.6 1-2.4 1.5-2.4 3" />
                  <path d="M12 17h.01" />
                </svg>
                App tutorial
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={updateToLatestVersion}
                className="mt-2 h-12 w-full justify-start gap-3 rounded-lg border border-border font-semibold"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-accent">
                  <path d="M20 7v5h-5" />
                  <path d="M20 12a8 8 0 1 1-2.3-5.7L20 9" />
                </svg>
                Update to latest version
              </Button>

              <div className="mt-auto grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setView("logout")}
                  className="h-12 rounded-lg font-bold text-destructive"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <path d="m16 17 5-5-5-5" />
                    <path d="M21 12H9" />
                  </svg>
                  Log out
                </Button>
                <Button
                  type="button"
                  onClick={() => setView("name")}
                  disabled={accounts.length >= MAX_ACCOUNTS}
                  className="h-12 rounded-lg bg-[image:var(--gradient-accent)] font-bold text-accent-foreground"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Add profile
                </Button>
              </div>
              {accounts.length >= MAX_ACCOUNTS && (
                <p className="mt-2 text-center text-xs text-muted-foreground">
                  Maximum of {MAX_ACCOUNTS} profiles reached
                </p>
              )}
            </div>
          ) : view === "name" ? (
            <div>
              <label htmlFor="profile-name" className="text-xs font-semibold text-card-foreground">
                Profile name
              </label>
              <input
                id="profile-name"
                value={newName}
                autoFocus
                onChange={(event) => {
                  setNewName(event.target.value);
                  setError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") createProfile();
                }}
                placeholder="Enter a name"
                className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-3 text-base text-foreground outline-none placeholder:text-muted-foreground focus:border-accent"
              />
              {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button type="button" variant="secondary" className="h-11" onClick={() => setView("profiles")}>Back</Button>
                <Button type="button" className="h-11 bg-[image:var(--gradient-accent)] text-accent-foreground" onClick={createProfile}>Continue</Button>
              </div>
            </div>
          ) : view === "logout" ? (
            <div className="flex min-h-full flex-col">
              <p className="text-sm text-muted-foreground">
                Log out of just <span className="font-semibold text-card-foreground">{readLocalUser()?.name}</span>,
                or remove every profile saved on this device?
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="h-12 w-full rounded-lg font-semibold"
                  onClick={logoutCurrentProfile}
                >
                  This profile only
                </Button>
                <Button
                  type="button"
                  className="h-12 w-full rounded-lg bg-destructive font-semibold text-destructive-foreground"
                  onClick={logoutEverything}
                >
                  All profiles on this device
                </Button>
              </div>
              <Button
                type="button"
                variant="ghost"
                className="mt-auto h-11 w-full"
                onClick={() => setView("profiles")}
              >
                Cancel
              </Button>
            </div>
          ) : view === "classroom" ? (
            <ClassroomPanel sessionKey={activeId ?? ""} onBack={() => setView("profiles")} />
          ) : (
            <div>
              <p className="mb-4 text-sm text-muted-foreground">
                Link a timetable to <span className="font-semibold text-card-foreground">{readLocalUser()?.name}</span>.
              </p>
              <SchedulePicker
                onSaved={(value) => {
                  onChange(value);
                  onClose();
                }}
              />
            </div>
          )}
        </div>
      </aside>
    </>
  );
}