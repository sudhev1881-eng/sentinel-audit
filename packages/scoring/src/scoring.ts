import type { ScoreDomain, Severity } from "@sentinel/core";
import { SEVERITY_WEIGHTS } from "@sentinel/core";
import type { SecurityFinding } from "@sentinel/findings";

const DOMAIN_WEIGHTS: Record<ScoreDomain, number> = {
  overall: 0,
  authentication: 0.15,
  api: 0.15,
  infrastructure: 0.1,
  cloud: 0.1,
  dependencies: 0.2,
  secure_coding: 0.2,
  application_maturity: 0.1,
};

const MODULE_DOMAIN_MAP: Record<string, ScoreDomain> = {
  "auth-review": "authentication",
  "api-security": "api",
  dast: "api",
  infra: "infrastructure",
  iac: "infrastructure",
  cloud: "cloud",
  sca: "dependencies",
  sast: "secure_coding",
  secrets: "secure_coding",
  frontend: "secure_coding",
  cicd: "application_maturity",
};

function penaltyForFinding(finding: SecurityFinding): number {
  const weight = SEVERITY_WEIGHTS[finding.severity as Severity] ?? 1;
  return weight * finding.confidence;
}

export function computeDomainScore(
  findings: SecurityFinding[],
  domain: ScoreDomain
): number {
  if (domain === "overall") {
    const subDomains = Object.keys(DOMAIN_WEIGHTS).filter(
      (d) => d !== "overall"
    ) as ScoreDomain[];
    const scores = subDomains.map((d) => computeDomainScore(findings, d));
    const totalWeight = subDomains.reduce(
      (sum, d) => sum + DOMAIN_WEIGHTS[d],
      0
    );
    const weighted = subDomains.reduce(
      (sum, d, i) => sum + scores[i]! * DOMAIN_WEIGHTS[d],
      0
    );
    return Math.round(weighted / totalWeight);
  }

  const domainFindings = findings.filter((f) => {
    const prefix = f.module.split(".")[0] ?? f.module;
    return MODULE_DOMAIN_MAP[prefix] === domain;
  });

  const penalty = domainFindings.reduce(
    (sum, f) => sum + penaltyForFinding(f),
    0
  );
  return Math.max(0, Math.round(100 - Math.min(100, penalty)));
}

export interface ScanScores {
  overall: number;
  authentication: number;
  api: number;
  infrastructure: number;
  cloud: number;
  dependencies: number;
  secure_coding: number;
  application_maturity: number;
}

export function computeAllScores(findings: SecurityFinding[]): ScanScores {
  return {
    overall: computeDomainScore(findings, "overall"),
    authentication: computeDomainScore(findings, "authentication"),
    api: computeDomainScore(findings, "api"),
    infrastructure: computeDomainScore(findings, "infrastructure"),
    cloud: computeDomainScore(findings, "cloud"),
    dependencies: computeDomainScore(findings, "dependencies"),
    secure_coding: computeDomainScore(findings, "secure_coding"),
    application_maturity: computeDomainScore(findings, "application_maturity"),
  };
}

export function getSeverityDistribution(
  findings: SecurityFinding[]
): Record<Severity, number> {
  const dist: Record<Severity, number> = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
  };
  for (const f of findings) {
    dist[f.severity as Severity]++;
  }
  return dist;
}
