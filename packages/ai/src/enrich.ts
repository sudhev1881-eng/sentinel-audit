import type { SecurityFinding } from "@sentinel/findings";
import { randomUUID } from "node:crypto";

const OWASP_MAP: Record<string, string[]> = {
  "sql-injection": ["A03:2021-Injection"],
  "xss-innerhtml": ["A03:2021-Injection"],
  "dangerous-eval": ["A03:2021-Injection"],
  "command-injection": ["A03:2021-Injection"],
  "aws-access-key": ["A07:2021-Identification and Authentication Failures"],
  "github-token": ["A07:2021-Identification and Authentication Failures"],
  "jwt-none-alg": ["A02:2021-Cryptographic Failures"],
  "missing-csrf": ["A01:2021-Broken Access Control"],
};

const REMEDIATION_TEMPLATES: Record<string, { remediation: string; secureExample: string; attackerDiscovery: string }> = {
  "sql-injection": {
    remediation: "Use parameterized queries or an ORM with bound parameters. Never concatenate user input into SQL.",
    secureExample: "const result = await db.query('SELECT * FROM users WHERE id = $1', [userId]);",
    attackerDiscovery: "Attackers can discover this via error messages, timing analysis, or automated SQL injection scanners on input fields.",
  },
  "xss-innerhtml": {
    remediation: "Use textContent for plain text or a sanitization library (DOMPurify) before assigning HTML.",
    secureExample: "element.textContent = userInput;",
    attackerDiscovery: "Reflected or stored XSS is found by submitting script payloads in form fields and URL parameters.",
  },
  "dangerous-eval": {
    remediation: "Remove eval() entirely. Use JSON.parse for data or a safe expression parser for dynamic logic.",
    secureExample: "const data = JSON.parse(jsonString);",
    attackerDiscovery: "Attackers target endpoints that pass user input to eval or similar dynamic code execution.",
  },
  "aws-access-key": {
    remediation: "Rotate the exposed key immediately. Use IAM roles, environment variables, or a secrets manager.",
    secureExample: "const client = new S3Client({ credentials: fromEnv() });",
    attackerDiscovery: "Credentials in public repos are harvested within minutes by automated bots scanning GitHub.",
  },
};

export async function enrichFinding(finding: SecurityFinding): Promise<SecurityFinding> {
  const ruleId = finding.module.split(".").pop() ?? "";
  const template = REMEDIATION_TEMPLATES[ruleId];
  const owasp = OWASP_MAP[ruleId] ?? ["https://owasp.org/www-project-top-ten/"];

  const enriched: SecurityFinding = {
    ...finding,
    whyItMatters: finding.whyItMatters || "This weakness increases the application's attack surface.",
    attackerDiscovery: template?.attackerDiscovery ?? finding.attackerDiscovery,
    impact: finding.impact || `A successful exploit of "${finding.title}" could compromise confidentiality, integrity, or availability.`,
    remediation: template?.remediation ?? finding.remediation,
    secureExample: template?.secureExample ?? finding.secureExample,
    references: [
      ...finding.references,
      "https://owasp.org/www-project-top-ten/",
      "https://cwe.mitre.org/",
    ],
    owaspCategories: owasp,
    enrichedByAi: true,
    priorityScore: computePriority(finding),
  };

  if (process.env.OPENAI_API_KEY) {
    try {
      const llmEnriched = await enrichWithLlm(enriched);
      return llmEnriched;
    } catch {
      /* fallback to rule-based enrichment */
    }
  }

  return enriched;
}

function computePriority(finding: SecurityFinding): number {
  const severityScore: Record<string, number> = {
    critical: 100, high: 75, medium: 50, low: 25, info: 10,
  };
  return (severityScore[finding.severity] ?? 10) * finding.confidence;
}

export async function enrichFindings(findings: SecurityFinding[]): Promise<SecurityFinding[]> {
  return Promise.all(findings.map(enrichFinding));
}

export async function prioritizeFindings(findings: SecurityFinding[]): Promise<SecurityFinding[]> {
  const enriched = await enrichFindings(findings);
  return enriched.sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0));
}

export interface FindingGroup {
  id: string;
  title: string;
  description: string;
  findingIds: string[];
}

export function groupFindings(findings: SecurityFinding[]): FindingGroup[] {
  const byRootCause = new Map<string, SecurityFinding[]>();

  for (const f of findings) {
    const key = f.rootCause.slice(0, 80);
    const group = byRootCause.get(key) ?? [];
    group.push(f);
    byRootCause.set(key, group);
  }

  const groups: FindingGroup[] = [];
  for (const [cause, items] of byRootCause) {
    if (items.length < 2) continue;
    const id = randomUUID();
    groups.push({
      id,
      title: `Recurring: ${items[0]!.title}`,
      description: `${items.length} findings share root cause: ${cause}`,
      findingIds: items.map((i) => i.id),
    });
    for (const item of items) {
      item.groupId = id;
    }
  }
  return groups;
}

async function enrichWithLlm(finding: SecurityFinding): Promise<SecurityFinding> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a defensive security engineer. Explain vulnerabilities for remediation only.
Never provide exploitation steps or attack payloads.
Respond with JSON: { "whyItMatters", "attackerDiscovery", "impact", "remediation", "secureExample", "references" }`,
        },
        {
          role: "user",
          content: JSON.stringify({
            title: finding.title,
            severity: finding.severity,
            rootCause: finding.rootCause,
            location: finding.location,
          }),
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    }),
  });

  if (!response.ok) return finding;
  const data = await response.json() as { choices: Array<{ message: { content: string } }> };
  const parsed = JSON.parse(data.choices[0]!.message.content) as Partial<SecurityFinding>;

  return {
    ...finding,
    whyItMatters: parsed.whyItMatters ?? finding.whyItMatters,
    attackerDiscovery: parsed.attackerDiscovery ?? finding.attackerDiscovery,
    impact: parsed.impact ?? finding.impact,
    remediation: parsed.remediation ?? finding.remediation,
    secureExample: parsed.secureExample ?? finding.secureExample,
    references: parsed.references ?? finding.references,
    enrichedByAi: true,
  };
}
