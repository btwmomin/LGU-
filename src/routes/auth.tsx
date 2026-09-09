import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { saveLocalUser } from "@/lib/localUser";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in — BSCS Section G Schedule" },
      {
        name: "description",
        content:
          "Enter your name to use the BSCS Section G timetable app on this device.",
      },
      { property: "og:title", content: "Sign in — BSCS Section G Schedule" },
      {
        property: "og:description",
        content: "Enter your name to start using your class schedule.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setErr("Please enter your name.");
      return;
    }
    saveLocalUser(name);
    navigate({ to: "/", replace: true });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Welcome
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Just tell us your name — it stays on this device.
        </p>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
          <label className="text-xs font-medium text-muted-foreground" htmlFor="name">
            Your name
          </label>
          <input
            id="name"
            autoFocus
            className="w-full rounded-xl border border-border bg-secondary px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-accent"
            placeholder="e.g. Momin"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setErr(null);
            }}
          />
          {err && <p className="text-sm text-destructive">{err}</p>}
          <button
            type="submit"
            className="mt-1 rounded-xl bg-[image:var(--gradient-accent)] px-4 py-3 text-sm font-semibold text-accent-foreground"
          >
            Continue
          </button>
        </form>

        <Link
          to="/"
          className="mt-4 block text-center text-xs text-muted-foreground"
        >
          Skip for now
        </Link>
      </div>
    </main>
  );
}
