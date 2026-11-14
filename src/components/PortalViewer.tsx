import { useState } from "react";
import { Button } from "@/components/ui/button";

const PORTAL_URL = "https://student.lgu.edu.pk/";

/** Full-screen in-app view of LGU's official sign-in page. */
export function PortalViewer({ onClose, profileName }: { onClose: () => void; profileName: string }) {
  const [key, setKey] = useState(0);
  const [loading, setLoading] = useState(true);
  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background">
      <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close portal">← Back</Button>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">Student Portal · {profileName}</span>
        <Button variant="ghost" size="sm" aria-label="Reload portal" onClick={() => { setLoading(true); setKey((k) => k + 1); }}>↻</Button>
      </div>
      <p className="bg-muted px-3 py-1.5 text-xs text-muted-foreground">
        Sign in on LGU’s official page before opening your dashboard.
      </p>
      <div className="relative flex-1">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          </div>
        )}
        <iframe key={key} src={PORTAL_URL} title="LGU Student Portal" onLoad={() => setLoading(false)} className="h-full w-full border-0 bg-background" />
      </div>
    </div>
  );
}
