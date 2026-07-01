#!/usr/bin/env node
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { initScanners, DEFAULT_SOURCE_MODULES } from "@sentinel/scanners";
import { getScanner } from "@sentinel/core";
import { normalizeFindings } from "@sentinel/findings";
import { prioritizeFindings, groupFindings } from "@sentinel/ai";
import { computeAllScores } from "@sentinel/scoring";
import { generateJsonReport } from "@sentinel/reporters";
import { writeFile } from "node:fs/promises";

initScanners();

async function main() {
  const args = process.argv.slice(2);
  const pathArg = args.find((a) => !a.startsWith("-"));
  const outFlag = args.indexOf("--output");
  const outputPath = outFlag >= 0 ? args[outFlag + 1] : "sentinel-report.json";
  const failOnCritical = args.includes("--fail-on-critical");

  if (!pathArg) {
    console.log(`Sentinel Audit CLI — defensive security assessment

Usage:
  sentinel scan <directory> [--output report.json] [--fail-on-critical]

Examples:
  sentinel scan ./my-app
  sentinel scan . --output results.json --fail-on-critical
`);
    process.exit(1);
  }

  const sourcePath = resolve(pathArg);
  const scanId = randomUUID();
  const ctx = {
    scanId,
    projectId: "cli",
    organizationId: "cli",
    inputType: "source_directory" as const,
    sourcePath,
    modules: DEFAULT_SOURCE_MODULES,
  };

  console.log(`Scanning ${sourcePath}...`);
  const allRaw: import("@sentinel/core").RawFinding[] = [];

  for (const moduleId of DEFAULT_SOURCE_MODULES) {
    const scanner = getScanner(moduleId);
    if (!scanner) continue;
    const result = await scanner.run(ctx);
    console.log(`  ${moduleId}: ${result.status} (${result.findings.length} findings)`);
    if (result.status === "completed") {
      allRaw.push(...result.findings);
    }
  }

  let findings = normalizeFindings(allRaw, scanId);
  findings = await prioritizeFindings(findings);
  groupFindings(findings);
  const scores = computeAllScores(findings);

  const report = generateJsonReport({
    scanId,
    projectName: sourcePath,
    completedAt: new Date(),
    findings,
    scores,
  });

  await writeFile(outputPath!, report);
  console.log(`\nOverall score: ${scores.overall}/100`);
  console.log(`Findings: ${findings.length}`);
  console.log(`Report: ${outputPath}`);

  const critical = findings.filter((f) => f.severity === "critical").length;
  if (failOnCritical && critical > 0) {
    console.error(`\n${critical} critical finding(s) — exiting with code 1`);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
