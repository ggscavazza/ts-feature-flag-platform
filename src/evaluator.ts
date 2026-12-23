import { createHash } from "node:crypto";

export interface TargetingRule {
  attribute: string;
  equals: string;
  enabled: boolean;
}

export interface FeatureFlag {
  key: string;
  enabled: boolean;
  rolloutPercentage: number;
  rules: TargetingRule[];
  updatedAtIso: string;
}

export interface EvaluationContext {
  userId: string;
  attributes?: Record<string, string>;
}

export interface EvaluationResult {
  key: string;
  enabled: boolean;
  reason: "FLAG_DISABLED" | "TARGETING_RULE" | "ROLLOUT_BUCKET";
  bucket?: number;
}

export function computeBucket(flagKey: string, userId: string): number {
  const hash = createHash("sha256").update(`${flagKey}:${userId}`).digest();
  return hash.readUInt32BE(0) % 100;
}

export function evaluateFlag(flag: FeatureFlag, context: EvaluationContext): EvaluationResult {
  if (!flag.enabled) {
    return { key: flag.key, enabled: false, reason: "FLAG_DISABLED" };
  }

  for (const rule of flag.rules) {
    if (context.attributes?.[rule.attribute] === rule.equals) {
      return { key: flag.key, enabled: rule.enabled, reason: "TARGETING_RULE" };
    }
  }

  const bucket = computeBucket(flag.key, context.userId);
  return {
    key: flag.key,
    enabled: bucket < flag.rolloutPercentage,
    reason: "ROLLOUT_BUCKET",
    bucket,
  };
}
