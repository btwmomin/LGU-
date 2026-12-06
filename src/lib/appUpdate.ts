const APP_SERVICE_WORKER_PATH = "/sw.js";

export function isAppServiceWorkerScript(scriptUrl: string): boolean {
  try {
    return new URL(scriptUrl).pathname === APP_SERVICE_WORKER_PATH;
  } catch {
    return false;
  }
}

/** Checks the app shell's worker, then reloads the currently published Schedule X site. */
export async function refreshScheduleX(): Promise<"offline" | "reloading"> {
  if (typeof window === "undefined" || typeof navigator === "undefined" || !navigator.onLine) {
    return "offline";
  }

  if ("serviceWorker" in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      const appRegistration = registrations.find((registration) => {
        const worker = registration.active ?? registration.waiting ?? registration.installing;
        return worker ? isAppServiceWorkerScript(worker.scriptURL) : false;
      });
      await appRegistration?.update();
    } catch {
      // Reload still requests the latest published page if the worker check is unavailable.
    }
  }

  window.location.reload();
  return "reloading";
}