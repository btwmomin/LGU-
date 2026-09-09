import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { parseScheduleText } from "@/lib/parseSchedule";
import {
  clearCustomSchedule,
  readCustomSchedule,
  saveCustomSchedule,
  type CustomSchedule,
} from "@/lib/customSchedule";
import {
  MAX_ACCOUNTS,
  addAccount,
  listAccounts,
  readLocalUser,
  removeAccount,
  switchAccount,
  type LocalUser,
} from "@/lib/localUser";

type Props = {
  open: boolean;
  onClose: () => void;
  custom: CustomSchedule | null;
  onChange: (value: CustomSchedule | null) => void;
};

export function SidePanel({ open, onClose, custom, onChange }: Props) {
  const [view, setView] = useState<"menu" | "add" | "accounts">("menu");
  const [year, setYear] = useState("");
  const [degree, setDegree] = useState("");
  const [section, setSection] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<LocalUser[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [accError, setAccError] = useState<string | null>(null);

  const [prompt, setPrompt] = useState<string | null>(null);

  const loadForm = () => {
    const saved = readCustomSchedule();
    setYear(saved?.year ?? "");
    setDegree(saved?.degree ?? "");
    setSection(saved?.section ?? "");
    setText("");
  };

  const refreshAccounts = () => {
    setAccounts(listAccounts());
    setActiveId(readLocalUser()?.id ?? null);
  };

  useEffect(() => {
    if (!open) return;
    loadForm();
    setView("menu");
    setError(null);
    setAccError(null);
    setNewName("");
    setPrompt(null);
    refreshAccounts();
  }, [open]);



  const submit = () => {
    const entries = parseScheduleText(text);
    if (!entries.length) {
      setError(
        "Couldn't read any classes from that text. Paste the timetable with the day names and times included.",
      );
      return;
    }
    const value: CustomSchedule = {
      year: year.trim(),
      degree: degree.trim(),
      section: section.trim(),
      entries,
      savedAt: Date.now(),
    };
    saveCustomSchedule(value);
    onChange(value);
    setText("");
    onClose();
  };

  const inputClass =
    "w-full rounded-xl border border-border bg-secondary px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-accent";

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-background/70 backdrop-blur-sm transition-opacity duration-200 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[86%] max-w-sm flex-col border-r border-border bg-card transition-transform duration-300 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-4">
          <p className="text-sm font-bold tracking-tight text-card-foreground">
            {view === "menu" ? "Menu" : view === "add" ? "Add your schedule" : "My accounts"}
          </p>

          <button
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-full border border-border bg-secondary p-2 text-secondary-foreground"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {view === "menu" ? (
            <div className="flex flex-col gap-2">
              <button
                onClick={() => setView("add")}
                className="rounded-2xl border border-border bg-secondary px-4 py-3.5 text-left text-sm font-semibold text-secondary-foreground transition-colors hover:bg-accent/15"
              >
                Add your schedule manually
                <span className="mt-1 block text-xs font-normal text-muted-foreground">
                  Paste your timetable text and we'll arrange it
                </span>
              </button>

              <button
                onClick={() => {
                  refreshAccounts();
                  setAccError(null);
                  setView("accounts");
                }}
                className="rounded-2xl border border-border bg-secondary px-4 py-3.5 text-left text-sm font-semibold text-secondary-foreground transition-colors hover:bg-accent/15"
              >
                My accounts
                <span className="mt-1 block text-xs font-normal text-muted-foreground">
                  {accounts.length
                    ? `${accounts.length} of ${MAX_ACCOUNTS} profiles · ${
                        accounts.find((a) => a.id === activeId)?.name ?? "none selected"
                      }`
                    : "No profile yet — add one"}
                </span>
              </button>

              <Link
                to="/profile"
                onClick={onClose}
                className="rounded-2xl border border-border bg-secondary px-4 py-3.5 text-sm font-semibold text-secondary-foreground transition-colors hover:bg-accent/15"
              >
                Edit my details
              </Link>


              {custom && (
                <div className="mt-3 rounded-2xl border border-dashed border-border p-4">
                  <p className="text-xs text-muted-foreground">Using your saved schedule</p>
                  <p className="mt-1 text-sm font-semibold text-card-foreground">
                    {[custom.degree, custom.year, custom.section].filter(Boolean).join(" · ") ||
                      "Custom timetable"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {custom.entries.filter((e) => e.kind === "class").length} classes saved on this
                    device
                  </p>
                  <button
                    onClick={() => {
                      clearCustomSchedule();
                      onChange(null);
                    }}
                    className="mt-3 rounded-xl border border-destructive/40 px-3 py-2 text-xs font-semibold text-destructive"
                  >
                    Remove and use default
                  </button>
                </div>
              )}
            </div>
          ) : view === "accounts" ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2">
                {accounts.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No profiles saved yet. Add one below.
                  </p>
                )}
                {accounts.map((a) => {
                  const isActive = a.id === activeId;
                  return (
                    <div
                      key={a.id}
                      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
                        isActive ? "border-accent bg-accent/10" : "border-border bg-secondary"
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[image:var(--gradient-accent)] text-sm font-bold text-accent-foreground">
                        {a.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <button
                        onClick={() => {
                          switchAccount(a.id);
                          refreshAccounts();
                          loadForm();
                          onChange(readCustomSchedule());
                        }}
                        className="flex-1 text-left"
                      >
                        <span className="block text-sm font-semibold text-card-foreground">
                          {a.name}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {isActive ? "Signed in" : "Tap to switch"}
                          {readCustomSchedule(a.id) ? " · schedule linked" : " · no schedule yet"}
                        </span>
                      </button>

                      <button
                        aria-label={`Remove ${a.name}`}
                        onClick={() => {
                          clearCustomSchedule(a.id);
                          removeAccount(a.id);
                          refreshAccounts();
                          loadForm();
                          onChange(readCustomSchedule());
                        }}
                        className="rounded-lg border border-destructive/40 px-2 py-1 text-[11px] font-semibold text-destructive"
                      >
                        Remove
                      </button>

                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-dashed border-border p-4">
                <p className="text-xs font-semibold text-card-foreground">Add account</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {accounts.length}/{MAX_ACCOUNTS} profiles used on this device
                </p>
                <input
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    setAccError(null);
                  }}
                  placeholder="Name"
                  disabled={accounts.length >= MAX_ACCOUNTS}
                  className={`${inputClass} mt-2 disabled:opacity-50`}
                />
                {accError && <p className="mt-2 text-xs text-destructive">{accError}</p>}
                <button
                  onClick={() => {
                    const res = addAccount(newName);
                    if (!res.ok) {
                      setAccError(res.reason ?? "Couldn't add that profile.");
                      return;
                    }
                    const added = res.user?.name ?? newName.trim();
                    setNewName("");
                    refreshAccounts();
                    loadForm();
                    onChange(readCustomSchedule());
                    setPrompt(
                      `Welcome ${added}! Add and link a schedule to this profile — it will be saved just for ${added}.`,
                    );
                    setError(null);
                    setView("add");
                  }}

                  disabled={accounts.length >= MAX_ACCOUNTS}
                  className="mt-2 w-full rounded-xl bg-[image:var(--gradient-accent)] px-4 py-2.5 text-sm font-bold text-accent-foreground disabled:opacity-50"
                >
                  Add account
                </button>
              </div>

              <button
                onClick={() => setView("menu")}
                className="rounded-xl border border-border bg-secondary px-4 py-3 text-sm font-semibold text-secondary-foreground"
              >
                Back
              </button>
            </div>
          ) : (

            <div className="flex flex-col gap-3">
              {prompt && (
                <p className="rounded-2xl border border-accent/40 bg-accent/10 px-4 py-3 text-xs text-card-foreground">
                  {prompt}
                </p>
              )}
              <div>

                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Degree
                </label>
                <input
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="e.g. BS CS, BS Cyber Security"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Year / Semester
                  </label>
                  <input
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="e.g. 1st Sem Fa-2026"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Section
                  </label>
                  <input
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    placeholder="e.g. G"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Paste your timetable text
                </label>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={10}
                  placeholder={"Monday\nProgramming Fundamentals\nRoom 21 NB\nKhola Farooq\n11:00 - 12:30\n\nTuesday\n..."}
                  className={`${inputClass} resize-y font-mono text-xs leading-relaxed`}
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Copy straight from your university timetable page — day names, subjects, rooms,
                  teachers and times. We clean it up and add breaks automatically.
                </p>
              </div>

              {error && <p className="text-xs text-destructive">{error}</p>}

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setView("menu")}
                  className="flex-1 rounded-xl border border-border bg-secondary px-4 py-3 text-sm font-semibold text-secondary-foreground"
                >
                  Back
                </button>
                <button
                  onClick={submit}
                  className="flex-1 rounded-xl bg-[image:var(--gradient-accent)] px-4 py-3 text-sm font-bold text-accent-foreground"
                >
                  Save schedule
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-border px-4 py-3 text-center">
          <p className="text-xs font-semibold text-card-foreground">Admin Momin</p>
        </div>
      </aside>

    </>
  );
}
