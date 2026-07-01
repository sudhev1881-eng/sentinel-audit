/**
 * GitHub App integration for Sentinel Audit
 * Phase 4: PR checks, inline review comments, webhook handling
 */

import { createHmac, timingSafeEqual } from "node:crypto";

export interface GitHubAppConfig {
  appId: string;
  privateKey: string;
  webhookSecret: string;
}

export interface PullRequestComment {
  path: string;
  line: number;
  body: string;
  side?: "LEFT" | "RIGHT";
}

export function formatFindingComment(finding: {
  title: string;
  severity: string;
  remediation: string;
  whyItMatters: string;
}): string {
  return `**Sentinel Audit — ${finding.severity.toUpperCase()}**

${finding.title}

**Why it matters:** ${finding.whyItMatters}

**Remediation:** ${finding.remediation}

---
*Authorized defensive security assessment*`;
}

export async function createCheckRun(options: {
  owner: string;
  repo: string;
  headSha: string;
  conclusion: "success" | "failure" | "neutral";
  output: { title: string; summary: string };
  token: string;
}): Promise<void> {
  const url = `https://api.github.com/repos/${options.owner}/${options.repo}/check-runs`;
  await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${options.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: "Sentinel Security Assessment",
      head_sha: options.headSha,
      status: "completed",
      conclusion: options.conclusion,
      output: options.output,
    }),
  });
}

export async function postReviewComments(options: {
  owner: string;
  repo: string;
  pullNumber: number;
  comments: PullRequestComment[];
  token: string;
}): Promise<void> {
  const url = `https://api.github.com/repos/${options.owner}/${options.repo}/pulls/${options.pullNumber}/reviews`;
  await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${options.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      event: "COMMENT",
      comments: options.comments,
    }),
  });
}

export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  const hmac = createHmac("sha256", secret);
  const digest = `sha256=${hmac.update(payload).digest("hex")}`;
  try {
    return timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
  } catch {
    return false;
  }
}
