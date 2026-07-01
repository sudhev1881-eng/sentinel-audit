import { z } from "zod";
import type { RawFinding } from "@sentinel/core";
import { randomUUID } from "node:crypto";

export const severitySchema = z.enum([
  "critical",
  "high",
  "medium",
  "low",
  "info",
]);

export const findingStatusSchema = z.enum([
  "open",
  "accepted",
  "false_positive",
  "fixed",
]);

export const scanLocationSchema = z.object({
  file: z.string().optional(),
  line: z.number().optional(),
  column: z.number().optional(),
  endpoint: z.string().optional(),
  resource: z.string().optional(),
});

export const securityFindingSchema = z.object({
  id: z.string().uuid(),
  scanId: z.string().uuid(),
  module: z.string(),
  title: z.string(),
  severity: severitySchema,
  confidence: z.number().min(0).max(1),
  location: scanLocationSchema,
  rootCause: z.string(),
  whyItMatters: z.string(),
  attackerDiscovery: z.string(),
  impact: z.string(),
  remediation: z.string(),
  secureExample: z.string().optional(),
  references: z.array(z.string()),
  cweIds: z.array(z.string()).optional(),
  owaspCategories: z.array(z.string()).optional(),
  status: findingStatusSchema,
  enrichedByAi: z.boolean(),
  priorityScore: z.number().optional(),
  groupId: z.string().uuid().optional(),
});

export type SecurityFinding = z.infer<typeof securityFindingSchema>;

const DEFAULT_NARRATIVES: Record<string, Partial<SecurityFinding>> = {
  critical: {
    whyItMatters:
      "Critical vulnerabilities can lead to full system compromise, data breach, or service disruption.",
    impact: "Attackers may gain unauthorized access, exfiltrate data, or disrupt operations.",
  },
  high: {
    whyItMatters:
      "High-severity issues significantly increase attack surface and may be chained with other flaws.",
    impact: "Could result in partial data exposure or privilege escalation.",
  },
};

export function normalizeRawFinding(
  raw: RawFinding,
  scanId: string
): SecurityFinding {
  const defaults = DEFAULT_NARRATIVES[raw.severity] ?? {};
  return securityFindingSchema.parse({
    id: randomUUID(),
    scanId,
    module: raw.module,
    title: raw.title,
    severity: raw.severity,
    confidence: raw.confidence,
    location: raw.location,
    rootCause: raw.rootCause,
    whyItMatters:
      defaults.whyItMatters ??
      "This weakness may be exploited under certain conditions.",
    attackerDiscovery:
      "Automated scanners, source code review, or traffic analysis may reveal this issue.",
    impact:
      defaults.impact ??
      "Potential security impact depends on deployment context and adjacent controls.",
    remediation: "Review the flagged code or configuration and apply secure coding best practices.",
    references: ["https://owasp.org/www-project-top-ten/"],
    status: "open",
    enrichedByAi: false,
  });
}

export function normalizeFindings(
  raws: RawFinding[],
  scanId: string
): SecurityFinding[] {
  return raws.map((r) => normalizeRawFinding(r, scanId));
}
