import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { readLocalUser, saveLocalUser, clearLocalUser } from "@/lib/localUser";
import { clearOffline } from "@/lib/offline";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "My details — BSCS Section G" },
      {
        name: "description",
        content: "Your name, saved on this device for the BSCS Section G schedule app.",
      },
      { property: "og:title", content: "My details — BSCS Section G" },
      {
        property: "og:description",
        content: "Your name saved on this device.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();
  const [name, setName] = useState(() => readLocalUser()?.name ?? "");
  const [saved, setSaved] = useState<string | null>(null);

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    saveLocalUser(name);
    setSaved("Saved on this device.");
  }

  function signOut() {
    clearLocalUser();
    clearOffline("profile");
    navigate({ to: "/auth", replace: true });
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto w-full max-w-sm">
        <Link to="/" className="text-xs text-muted-foreground">
          ← Back to schedule
        </Link>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
          My details
        </h1>

        <form onSubmit={save} className="mt-6 flex flex-col gap-3">
          <label className="text-xs font-medium text-muted-foreground" htmlFor="name">
            Your name
          </label>
          <input
            id="name"
            className="w-full rounded-xl border border-border bg-secondary px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-accent"
            placeholder="Your name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSaved(null);
            }}
          />
          {saved && <p className="text-sm text-success">{saved}</p>}
          <button
            type="submit"
            className="mt-1 rounded-xl bg-[image:var(--gradient-accent)] px-4 py-3 text-sm font-semibold text-accent-foreground"
          >
            Save
          </button>
        </form>

        <button
          type="button"
          onClick={signOut}
          className="mt-4 w-full rounded-xl border border-border px-4 py-3 text-sm font-medium text-muted-foreground"
        >
          Sign out
        </button>
      </div>
    </main>
  );
}
