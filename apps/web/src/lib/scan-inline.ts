import type { ScanJobPayload, RawFinding } from "@sentinel/core";
import { getScanner } from "@sentinel/core";
import { getDb, schema } from "@sentinel/db";
import { eq } from "drizzle-orm";
import { initScanners } from "@sentinel/scanners";
import { normalizeFindings } from "@sentinel/findings";
import { prioritizeFindings, groupFindings } from "@sentinel/ai";
import { computeAllScores } from "@sentinel/scoring";
import { ensureDb } from "@/lib/db";
import { generateHtmlReport } from "@sentinel/reporters";
import { resolveScanSourcePath } from "@/lib/scan-path";

initScanners();

/**
 * Synchronous scan runner for local dev when Redis/worker is unavailable.
 */
export async function runScanInline(job: ScanJobPayload): Promise<void> {
  await ensureDb();
  const db = getDb();

  await db
    .update(schema.scans)
    .set({ status: "running", startedAt: new Date() })
    .where(eq(schema.scans.id, job.scanId));

  const ctx = {
    scanId: job.scanId,
    projectId: job.projectId,
    organizationId: job.organizationId,
    inputType: job.sourceStorageKey ? ("source_directory" as const) : ("url" as const),
    sourcePath: resolveScanSourcePath(job.sourceStorageKey),
    targetUrl: job.targetUrl,
    modules: job.modules,
    scopeToken: job.scopeToken,
  };

  const allRaw: RawFinding[] = [];
  const moduleResults = [];

  for (const moduleId of job.modules) {
    const scanner = getScanner(moduleId);
    if (!scanner) continue;
    const result = await scanner.run(ctx);
    moduleResults.push(result);
    if (result.status === "completed") allRaw.push(...result.findings);
  }

  let findings = normalizeFindings(allRaw, job.scanId);
  findings = await prioritizeFindings(findings);
  groupFindings(findings);
  const scores = computeAllScores(findings);

  for (const finding of findings) {
    await db.insert(schema.findings).values({
      id: finding.id,
      scanId: job.scanId,
      data: finding,
      severity: finding.severity,
      module: finding.module,
      status: finding.status,
      priorityScore: finding.priorityScore,
      groupId: finding.groupId,
    });
  }

  for (const [domain, value] of Object.entries(scores)) {
    await db.insert(schema.scores).values({ scanId: job.scanId, domain, value });
  }

  const [project] = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.id, job.projectId))
    .limit(1);

  const reportData = {
    scanId: job.scanId,
    projectName: project?.name ?? "Unknown",
    completedAt: new Date(),
    findings,
    scores,
    moduleResults: moduleResults.map((r) => ({
      module: r.module,
      status: r.status,
      count: r.findings.length,
    })),
  };

  await db.insert(schema.reports).values({
    scanId: job.scanId,
    format: "html",
    storageKey: null,
  });

  await db
    .update(schema.scans)
    .set({
      status: "completed",
      completedAt: new Date(),
      metadata: { moduleResults, inlineReport: generateHtmlReport(reportData) },
    })
    .where(eq(schema.scans.id, job.scanId));
}
