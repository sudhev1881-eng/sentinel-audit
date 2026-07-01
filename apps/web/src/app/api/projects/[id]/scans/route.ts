import { NextResponse } from "next/server";
import { getDb, schema } from "@sentinel/db";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { ensureDemoOrg, logAudit } from "@/lib/seed";
import { ensureDb } from "@/lib/db";
import { enqueueScan } from "@/lib/queue";
import { runScanInline } from "@/lib/scan-inline";
import { useSqlite } from "@sentinel/db";
import {
  authorizeSourceScan,
  authorizeUrlScan,
  generateScopeToken,
} from "@sentinel/authz";
import {
  DEFAULT_SOURCE_MODULES,
  DEFAULT_URL_MODULES,
  DEFAULT_HTML_MODULES,
} from "@sentinel/scanners";
import { getUploadManifest } from "@/lib/scan-path";
import { z } from "zod";

const bodySchema = z.object({
  modules: z.array(z.string()).optional(),
  targetUrl: z.string().url().optional(),
  sourceStorageKey: z.string().optional(),
  uploadType: z.enum(["html", "archive"]).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id: projectId } = await params;
    const org = await ensureDemoOrg();
    const db = getDb();
    const body = bodySchema.parse(await request.json());

    const [project] = await db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.id, projectId))
      .limit(1);

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    let scopeToken: string | undefined;
    const targetUrl = body.targetUrl ?? project.targetUrl ?? undefined;

    if (project.type === "url" && targetUrl) {
      const domain = new URL(targetUrl).hostname;
      const [proof] = await db
        .select()
        .from(schema.authorizationProofs)
        .where(eq(schema.authorizationProofs.domain, domain))
        .limit(1);

      const auth = await authorizeUrlScan({
        domain,
        token: proof?.token ?? "",
        method: proof?.method ?? "dns_txt",
        verifiedAt: proof?.verifiedAt,
        attestationAcceptedAt: org.attestationAcceptedAt,
      });

      if (!auth.authorized) {
        return NextResponse.json(
          { error: auth.reason, verificationSteps: auth.verificationSteps },
          { status: 403 }
        );
      }
      scopeToken = auth.scopeToken;
    } else {
      const auth = await authorizeSourceScan({
        attestationAcceptedAt: org.attestationAcceptedAt,
      });
      if (!auth.authorized) {
        return NextResponse.json({ error: auth.reason }, { status: 403 });
      }
      scopeToken = auth.scopeToken ?? generateScopeToken(projectId, org.id);
    }

    const manifest = body.sourceStorageKey
      ? getUploadManifest(body.sourceStorageKey)
      : null;
    const uploadType = body.uploadType ?? manifest?.uploadType;

    const modules =
      body.modules ??
      (project.type === "url"
        ? DEFAULT_URL_MODULES
        : uploadType === "html"
          ? DEFAULT_HTML_MODULES
          : DEFAULT_SOURCE_MODULES);

    const scanId = randomUUID();

    const [scan] = await db
      .insert(schema.scans)
      .values({
        id: scanId,
        projectId,
        organizationId: org.id,
        status: "queued",
        modules,
        targetUrl,
        scopeToken,
        sourceStorageKey: body.sourceStorageKey,
      })
      .returning();

    const job = {
      scanId,
      projectId,
      organizationId: org.id,
      userId: "demo",
      inputType: body.sourceStorageKey ? ("source_directory" as const) : ("url" as const),
      sourceStorageKey: body.sourceStorageKey,
      targetUrl,
      modules,
      scopeToken,
    };

    if (useSqlite()) {
      await runScanInline(job);
    } else {
      try {
        await enqueueScan(job);
      } catch {
        await runScanInline(job);
      }
    }

    await logAudit({
      organizationId: org.id,
      action: "scan.create",
      resourceType: "scan",
      resourceId: scanId,
      metadata: { modules, targetUrl },
    });

    return NextResponse.json(scan);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to start scan" },
      { status: 400 }
    );
  }
}
