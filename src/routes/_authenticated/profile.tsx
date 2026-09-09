import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { readOffline, saveOffline, clearOffline } from "@/lib/offline";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "My student details — BSCS Section G" },
      {
        name: "description",
        content:
          "Your saved student details for BSCS Section G, stored on this device for offline access.",
      },
      { property: "og:title", content: "My student details — BSCS Section G" },
      {
        property: "og:description",
        content: "Student details saved on your device for offline access.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

type Profile = {
  full_name: string | null;
  roll_no: string | null;
  program: string;
  section: string;
  phone: string | null;
};

const EMPTY: Profile = {
  full_name: "",
  roll_no: "",
  program: "BSCS",
  section: "G",
  phone: "",
};

function ProfilePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [profile, setProfile] = useState<Profile>(
    () => readOffline<Profile>("profile")?.value ?? EMPTY,
  );
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      setEmail(userData.user?.email ?? "");
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, roll_no, program, section, phone")
        .maybeSingle();
      if (!error && data) {
        setProfile({ ...EMPTY, ...data } as Profile);
        saveOffline("profile", { ...EMPTY, ...data });
      }
    })();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setSaved(null);
    const { data: userData } = await supabase.auth.getUser();
    const id = userData.user?.id;
    if (!id) {
      setErr("Please sign in again.");
      setSaving(false);
      return;
    }
    saveOffline("profile", profile);
    const { error } = await supabase.from("profiles").upsert({ id, ...profile });
    if (error) setErr("Saved on this device, but syncing failed. Try again when online.");
    else setSaved("Saved and stored on this device.");
    setSaving(false);
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    clearOffline("profile");
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const input =
    "w-full rounded-xl border border-border bg-secondary px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-accent";

  return (
    <main className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto w-full max-w-sm">
        <Link to="/" className="text-xs text-muted-foreground">
          ← Back to schedule
        </Link>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
          My details
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{email}</p>

        <form onSubmit={save} className="mt-6 flex flex-col gap-3">
          <input
            className={input}
            placeholder="Full name"
            value={profile.full_name ?? ""}
            onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
          />
          <input
            className={input}
            placeholder="Roll number"
            value={profile.roll_no ?? ""}
            onChange={(e) => setProfile({ ...profile, roll_no: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              className={input}
              placeholder="Program"
              value={profile.program}
              onChange={(e) => setProfile({ ...profile, program: e.target.value })}
            />
            <input
              className={input}
              placeholder="Section"
              value={profile.section}
              onChange={(e) => setProfile({ ...profile, section: e.target.value })}
            />
          </div>
          <input
            className={input}
            placeholder="Phone (optional)"
            value={profile.phone ?? ""}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
          />

          {err && <p className="text-sm text-destructive">{err}</p>}
          {saved && <p className="text-sm text-success">{saved}</p>}

          <button
            type="submit"
            disabled={saving}
            className="mt-1 rounded-xl bg-[image:var(--gradient-accent)] px-4 py-3 text-sm font-semibold text-accent-foreground disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save"}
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
