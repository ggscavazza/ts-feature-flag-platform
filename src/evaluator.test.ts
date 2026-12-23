import { describe, expect, it } from "vitest";
import { computeBucket, evaluateFlag, type FeatureFlag } from "./evaluator";

const baseFlag = (overrides: Partial<FeatureFlag> = {}): FeatureFlag => ({
  key: "new-checkout",
  enabled: true,
  rolloutPercentage: 50,
  rules: [],
  updatedAtIso: "2026-12-23T00:00:00Z",
  ...overrides,
});

describe("evaluateFlag", () => {
  it("returns false immediately when flag is disabled", () => {
    const res = evaluateFlag(baseFlag({ enabled: false }), { userId: "u1" });
    expect(res).toEqual({ key: "new-checkout", enabled: false, reason: "FLAG_DISABLED" });
  });

  it("prioritizes targeting rule over rollout percentage", () => {
    const flag = baseFlag({
      rolloutPercentage: 0,
      rules: [{ attribute: "plan", equals: "beta", enabled: true }],
    });
    expect(evaluateFlag(flag, { userId: "u1", attributes: { plan: "beta" } })).toEqual({
      key: "new-checkout",
      enabled: true,
      reason: "TARGETING_RULE",
    });
  });

  it("assigns deterministic rollout buckets between 0 and 99", () => {
    const b1 = computeBucket("new-checkout", "user-42");
    const b2 = computeBucket("new-checkout", "user-42");
    expect(b1).toBe(b2);
    expect(b1).toBeGreaterThanOrEqual(0);
    expect(b1).toBeLessThan(100);
    expect(evaluateFlag(baseFlag({ rolloutPercentage: 100 }), { userId: "user-42" }).enabled).toBe(true);
    expect(evaluateFlag(baseFlag({ rolloutPercentage: 0 }), { userId: "user-42" }).enabled).toBe(false);
  });
});
