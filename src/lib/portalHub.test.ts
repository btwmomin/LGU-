import { describe, it, expect } from "vitest";
import { canSkip, needToAttend, percent } from "./portalHub";

describe("75% attendance rule", () => {
  it("30/36 lets you skip 4 more", () => expect(canSkip(30, 36)).toBe(4));
  it("15/24 needs 12 in a row", () => expect(needToAttend(15, 24)).toBe(12));
  it("exactly 75% needs none", () => expect(needToAttend(18, 24)).toBe(0));
  it("percent rounds", () => expect(percent(2, 3)).toBe(67));
});
