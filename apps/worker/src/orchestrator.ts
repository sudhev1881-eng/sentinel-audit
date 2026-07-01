import { getScanner, type RawFinding, type ScanContext, type ScanJobPayload, type ScannerResult } from "@sentinel/core";
import { initScanners } from "@sentinel/scanners";
import { normalizeFindings } from "@sentinel/findings";
import { prioritizeFindings, groupFindings } from "@sentinel/ai";
import { computeAllScores } from "@sentinel/scoring";
import { prepareSourceDirectory, cleanupWorkDir, uploadBuffer } from "@sentinel/storage";
import { generateHtmlReport, generateJsonReport } from "@sentinel/reporters";
import { getDb, schema } from "@sentinel/db";
import { eq } from "drizzle-orm";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

initScanners();

export interface OrchestratorResult {
  findingsCount: number;
  moduleResults: ScannerResult[];
  scores: ReturnType<typeof computeAllScores>;
}

export async function runScanOrchestrator(
  job: ScanJobPayload
): Promise<OrchestratorResult> {
  const db = getDb();
  const workDir = join(tmpdir(), `sentinel-${job.scanId}`);
  await mkdir(workDir, { recursive: true });

  let sourcePath: string | undefined;
  if (job.sourceStorageKey) {
    try {
      sourcePath = await prepareSourceDirectory(job.sourceStorageKey, workDir);
    } catch {
      sourcePath = workDir;
    }
  }

  const ctx: ScanContext = {
    scanId: job.scanId,
    projectId: job.projectId,
    organizationId: job.organizationId,
    inputType: job.sourceStorageKey ? "source_directory" : "url",
    sourcePath,
    targetUrl: job.targetUrl,
    modules: job.modules,
    scopeToken: job.scopeToken,
  };

  const moduleResults: ScannerResult[] = [];
  const allRawFindings: RawFinding[] = [];

  for (const moduleId of job.modules) {
    const scanner = getScanner(moduleId);
    if (!scanner) {
      moduleResults.push({
        module: moduleId,
        status: "skipped",
        findings: [],
        durationMs: 0,
        error: "Scanner not found",
      });
      continue;
    }
    const result = await scanner.run(ctx);
    moduleResults.push(result);
    if (result.status === "completed") {
      allRawFindings.push(...result.findings);
    }
  }

  let findings = normalizeFindings(allRawFindings, job.scanId);
  findings = await prioritizeFindings(findings);
  const groups = groupFindings(findings);
  const scores = computeAllScores(findings);

  await db
    .update(schema.scans)
    .set({
      status: "enriching",
      metadata: { moduleResults },
    })
    .where(eq(schema.scans.id, job.scanId));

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

  for (const group of groups) {
    await db.insert(schema.findingGroups).values({
      id: group.id,
      scanId: job.scanId,
      title: group.title,
      description: group.description,
      findingCount: group.findingIds.length,
    });
  }

  for (const [domain, value] of Object.entries(scores)) {
    await db.insert(schema.scores).values({
      scanId: job.scanId,
      domain,
      value,
    });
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

  const html = generateHtmlReport(reportData);
  const json = generateJsonReport(reportData);
  const htmlKey = `reports/${job.scanId}/report.html`;
  const jsonKey = `reports/${job.scanId}/report.json`;

  try {
    await uploadBuffer(htmlKey, Buffer.from(html, "utf-8"), "text/html");
    await uploadBuffer(jsonKey, Buffer.from(json, "utf-8"), "application/json");
    await db.insert(schema.reports).values([
      { scanId: job.scanId, format: "html", storageKey: htmlKey },
      { scanId: job.scanId, format: "json", storageKey: jsonKey },
    ]);
  } catch {
    /* storage optional in dev */
  }

  await db
    .update(schema.scans)
    .set({
      status: "completed",
      completedAt: new Date(),
      metadata: { moduleResults },
    })
    .where(eq(schema.scans.id, job.scanId));

  await cleanupWorkDir(workDir);

  return {
    findingsCount: findings.length,
    moduleResults,
    scores,
  };
}
