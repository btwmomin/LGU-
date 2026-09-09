import { useEffect, useState } from "react";
import { readTheme, toggleTheme, type Theme } from "@/lib/theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    setTheme(readTheme());
  }, []);

  const isLight = theme === "light";

  return (
    <button
      onClick={() => setTheme(toggleTheme(theme))}
      aria-label={isLight ? "Switch to dark theme" : "Switch to light theme"}
      className="relative flex h-9 w-[68px] shrink-0 items-center justify-between rounded-full border border-border bg-secondary px-2 transition-colors"
    >
      {/* Sun */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className={`h-3.5 w-3.5 transition-colors ${isLight ? "text-muted-foreground" : "text-warning"}`}
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      {/* Moon */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className={`h-3.5 w-3.5 transition-colors ${isLight ? "text-accent" : "text-muted-foreground"}`}
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </svg>
      {/* Sliding knob */}
      <span
        className={`absolute top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[image:var(--gradient-accent)] shadow-md transition-all duration-300 ${
          isLight ? "left-[38px]" : "left-1"
        }`}
      />
    </button>
  );
}
