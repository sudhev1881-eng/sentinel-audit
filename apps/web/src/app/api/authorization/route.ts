import { NextResponse } from "next/server";
import { getDb, schema } from "@sentinel/db";
import { eq } from "drizzle-orm";
import { ensureDemoOrg } from "@/lib/seed";
import { generateVerificationToken } from "@sentinel/authz";
import { z } from "zod";

const bodySchema = z.object({
  domain: z.string().min(1),
  method: z.enum(["dns_txt", "http_file"]),
});

export async function POST(request: Request) {
  try {
    const org = await ensureDemoOrg();
    const body = bodySchema.parse(await request.json());
    const db = getDb();
    const token = generateVerificationToken();

    const [proof] = await db
      .insert(schema.authorizationProofs)
      .values({
        organizationId: org.id,
        domain: body.domain,
        method: body.method,
        token,
      })
      .returning();

    return NextResponse.json({
      proof,
      instructions:
        body.method === "dns_txt"
          ? `Add TXT record: _sentinel-verify.${body.domain} = sentinel-verify=${token}`
          : `Host at https://${body.domain}/.well-known/sentinel-verify.txt: ${token}`,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed" },
      { status: 400 }
    );
  }
}

export async function GET() {
  const org = await ensureDemoOrg();
  const db = getDb();
  const proofs = await db
    .select()
    .from(schema.authorizationProofs)
    .where(eq(schema.authorizationProofs.organizationId, org.id));

  return NextResponse.json(proofs);
}
