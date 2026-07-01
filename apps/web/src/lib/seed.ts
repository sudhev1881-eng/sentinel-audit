import { ensureDb } from "@/lib/db";
import { getDb, schema } from "@sentinel/db";
import { eq } from "drizzle-orm";

let cachedOrgId: string | null = null;

export async function ensureDemoOrg() {
  await ensureDb();
  const db = getDb();

  if (cachedOrgId) {
    const [org] = await db
      .select()
      .from(schema.organizations)
      .where(eq(schema.organizations.id, cachedOrgId))
      .limit(1);
    if (org) return org;
  }

  const [existing] = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.slug, "demo"))
    .limit(1);

  if (existing) {
    cachedOrgId = existing.id;
    return existing;
  }

  const [org] = await db
    .insert(schema.organizations)
    .values({
      name: "Demo Organization",
      slug: "demo",
      attestationAcceptedAt: new Date(),
    })
    .returning();

  const existingUsers = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, "demo@sentinel.local"))
    .limit(1);

  if (existingUsers.length === 0) {
    const [user] = await db
      .insert(schema.users)
      .values({
        email: "demo@sentinel.local",
        name: "Demo User",
      })
      .returning();

    if (user) {
      await db.insert(schema.memberships).values({
        organizationId: org!.id,
        userId: user.id,
        role: "admin",
      });
    }
  }

  cachedOrgId = org!.id;
  return org!;
}

export async function logAudit(entry: {
  organizationId?: string;
  userId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}) {
  const db = getDb();
  await db.insert(schema.auditLogs).values(entry);
}
