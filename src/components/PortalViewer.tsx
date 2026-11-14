import { useState } from "react";
import { Button } from "@/components/ui/button";

const PORTAL_URL = "https://student.lgu.edu.pk/DashBoard/Index";

/** Full-screen in-app view of the LGU student portal, with a browser fallback. */
export function PortalViewer({ onClose }: { onClose: () => void }) {
  const [key, setKey] = useState(0);
  const [loading, setLoading] = useState(true);
  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background">
      <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close portal">← Back</Button>
        <span className="flex-1 truncate text-sm font-semibold">Student Portal</span>
        <Button variant="ghost" size="sm" aria-label="Reload portal" onClick={() => { setLoading(true); setKey((k) => k + 1); }}>↻</Button>
        <Button variant="secondary" size="sm" onClick={() => window.open(PORTAL_URL, "_blank", "noopener,noreferrer")}>Open in browser</Button>
      </div>
      <p className="bg-muted px-3 py-1.5 text-xs text-muted-foreground">
        If login keeps returning to the first screen, tap "Open in browser".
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
