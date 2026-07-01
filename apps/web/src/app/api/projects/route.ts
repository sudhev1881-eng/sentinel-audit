import { NextResponse } from "next/server";
import { getDb, schema } from "@sentinel/db";
import { eq } from "drizzle-orm";
import { ensureDemoOrg, logAudit } from "@/lib/seed";
import { ensureDb } from "@/lib/db";
import { z } from "zod";

const bodySchema = z.object({
  name: z.string().min(1),
  type: z.enum(["source", "repo", "url"]),
  targetUrl: z.string().url().optional(),
  description: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    await ensureDb();
    const org = await ensureDemoOrg();
    const body = bodySchema.parse(await request.json());
    const db = getDb();

    const [project] = await db
      .insert(schema.projects)
      .values({
        organizationId: org.id,
        name: body.name,
        type: body.type,
        targetUrl: body.targetUrl,
        description: body.description,
      })
      .returning();

    await logAudit({
      organizationId: org.id,
      action: "project.create",
      resourceType: "project",
      resourceId: project!.id,
    });

    return NextResponse.json(project);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to create project" },
      { status: 400 }
    );
  }
}

export async function GET() {
  await ensureDb();
  const org = await ensureDemoOrg();
  const db = getDb();
  const projects = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.organizationId, org.id));

  return NextResponse.json(projects);
}
