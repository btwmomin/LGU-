import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { openPortal, PORTAL_URL } from "./openPortal";

vi.mock("@capacitor/browser", () => ({
  Browser: { open: vi.fn() },
}));

vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: vi.fn() },
}));

const openWindow = vi.fn();

describe("openPortal", () => {
  beforeEach(() => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
    vi.mocked(Browser.open).mockResolvedValue();
    openWindow.mockReset();
    vi.stubGlobal("window", { open: openWindow });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("opens the LGU portal in a new tab on the web", async () => {
    await openPortal();

    expect(openWindow).toHaveBeenCalledWith(PORTAL_URL, "_blank", "noopener,noreferrer");
    expect(Browser.open).not.toHaveBeenCalled();
  });

  it("opens the LGU portal with Capacitor Browser on native platforms", async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);

    await openPortal();

    expect(Browser.open).toHaveBeenCalledWith({ url: PORTAL_URL });
    expect(openWindow).not.toHaveBeenCalled();
  });
});