import { Capacitor } from "@capacitor/core";

export const PORTAL_URL = "https://student.lgu.edu.pk/";

/** Opens LGU in an app-owned browser overlay on native builds, or a new tab on web. */
export async function openPortal() {
  if (Capacitor.isNativePlatform()) {
    try {
      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url: PORTAL_URL });
      return;
    } catch {
      // If the native browser plugin is unavailable, fall back to the web behavior.
    }
  }

  window.open(PORTAL_URL, "_blank", "noopener,noreferrer");
}