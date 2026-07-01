import { randomBytes } from "node:crypto";
import { promises as dns } from "node:dns";

export type ProofMethod = "dns_txt" | "http_file" | "github_repo" | "attestation";

export interface AuthorizationResult {
  authorized: boolean;
  scopeToken?: string;
  reason?: string;
  verificationSteps?: string[];
}

export function generateVerificationToken(): string {
  return `sentinel_${randomBytes(16).toString("hex")}`;
}

export function generateScopeToken(scanId: string, organizationId: string): string {
  const payload = `${scanId}:${organizationId}:${Date.now()}`;
  return Buffer.from(payload).toString("base64url");
}

export async function verifyDnsTxt(
  domain: string,
  expectedToken: string
): Promise<boolean> {
  try {
    const records = await dns.resolveTxt(`_sentinel-verify.${domain}`);
    const flat = records.map((r) => r.join("")).join("");
    return flat.includes(`sentinel-verify=${expectedToken}`);
  } catch {
    return false;
  }
}

export async function verifyHttpFile(
  domain: string,
  expectedToken: string
): Promise<boolean> {
  try {
    const url = `https://${domain}/.well-known/sentinel-verify.txt`;
    const res = await fetch(url, {
      method: "GET",
      signal: AbortSignal.timeout(10000),
      headers: { "User-Agent": "SentinelAudit/1.0" },
    });
    if (!res.ok) return false;
    const body = await res.text();
    return body.trim() === expectedToken;
  } catch {
    return false;
  }
}

export function checkAttestation(
  attestationAcceptedAt: Date | null | undefined
): boolean {
  return attestationAcceptedAt != null;
}

export async function authorizeSourceScan(options: {
  attestationAcceptedAt?: Date | null;
}): Promise<AuthorizationResult> {
  if (!checkAttestation(options.attestationAcceptedAt)) {
    return {
      authorized: false,
      reason: "Terms attestation required before scanning source code.",
      verificationSteps: [
        "Accept the authorization terms in Settings → Authorization",
        "Confirm you own or are authorized to test the submitted source",
      ],
    };
  }
  return {
    authorized: true,
    scopeToken: generateScopeToken("source", "org"),
  };
}

export async function authorizeUrlScan(options: {
  domain: string;
  token: string;
  method: ProofMethod;
  verifiedAt?: Date | null;
  attestationAcceptedAt?: Date | null;
}): Promise<AuthorizationResult> {
  if (!checkAttestation(options.attestationAcceptedAt)) {
    return {
      authorized: false,
      reason: "Terms attestation required.",
      verificationSteps: ["Accept authorization terms in Settings"],
    };
  }

  if (options.verifiedAt) {
    return {
      authorized: true,
      scopeToken: generateScopeToken(options.domain, "url"),
    };
  }

  let verified = false;
  if (options.method === "dns_txt") {
    verified = await verifyDnsTxt(options.domain, options.token);
  } else if (options.method === "http_file") {
    verified = await verifyHttpFile(options.domain, options.token);
  }

  if (!verified) {
    return {
      authorized: false,
      reason: `Domain ownership not verified for ${options.domain}`,
      verificationSteps: [
        `DNS: Add TXT record _sentinel-verify.${options.domain} = sentinel-verify=${options.token}`,
        `HTTP: Host ${options.token} at https://${options.domain}/.well-known/sentinel-verify.txt`,
      ],
    };
  }

  return {
    authorized: true,
    scopeToken: generateScopeToken(options.domain, "url"),
  };
}

export interface AuditLogEntry {
  organizationId?: string;
  userId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

export function createAuditEntry(
  entry: AuditLogEntry
): AuditLogEntry & { createdAt: Date } {
  return { ...entry, createdAt: new Date() };
}
