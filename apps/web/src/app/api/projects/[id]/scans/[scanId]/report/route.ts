import { NextResponse } from "next/server";
import { getDb, schema } from "@sentinel/db";
import { eq } from "drizzle-orm";
import type { SecurityFinding } from "@sentinel/findings";
import { generateHtmlReport } from "@sentinel/reporters";
import type { ScanScores } from "@sentinel/scoring";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; scanId: string }> }
) {
  const { scanId } = await params;
  const db = getDb();

  const [scan] = await db
    .select()
    .from(schema.scans)
    .where(eq(schema.scans.id, scanId))
    .limit(1);

  if (!scan) {
    return NextResponse.json({ error: "Scan not found" }, { status: 404 });
  }

  const findingsRows = await db
    .select()
    .from(schema.findings)
    .where(eq(schema.findings.scanId, scanId));

  const scoresRows = await db
    .select()
    .from(schema.scores)
    .where(eq(schema.scores.scanId, scanId));

  const [project] = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.id, scan.projectId))
    .limit(1);

  const findings = findingsRows.map((r) => r.data as SecurityFinding);
  const scores = Object.fromEntries(
    scoresRows.map((s) => [s.domain, s.value])
  ) as ScanScores;

  const html = generateHtmlReport({
    scanId,
    projectName: project?.name ?? "Unknown",
    completedAt: scan.completedAt ?? new Date(),
    findings,
    scores,
  });

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html" },
  });
}
