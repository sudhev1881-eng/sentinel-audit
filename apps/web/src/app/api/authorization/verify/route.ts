import { NextResponse } from "next/server";
import { getDb, schema } from "@sentinel/db";
import { eq } from "drizzle-orm";
import { ensureDemoOrg } from "@/lib/seed";
import { verifyDnsTxt, verifyHttpFile } from "@sentinel/authz";

export async function POST(request: Request) {
  const { proofId } = await request.json();
  const db = getDb();

  const [proof] = await db
    .select()
    .from(schema.authorizationProofs)
    .where(eq(schema.authorizationProofs.id, proofId))
    .limit(1);

  if (!proof || !proof.domain) {
    return NextResponse.json({ error: "Proof not found" }, { status: 404 });
  }

  let verified = false;
  if (proof.method === "dns_txt") {
    verified = await verifyDnsTxt(proof.domain, proof.token);
  } else if (proof.method === "http_file") {
    verified = await verifyHttpFile(proof.domain, proof.token);
  }

  if (verified) {
    await db
      .update(schema.authorizationProofs)
      .set({ verifiedAt: new Date() })
      .where(eq(schema.authorizationProofs.id, proofId));
  }

  return NextResponse.json({ verified });
}

export async function PATCH() {
  const org = await ensureDemoOrg();
  const db = getDb();
  await db
    .update(schema.organizations)
    .set({ attestationAcceptedAt: new Date() })
    .where(eq(schema.organizations.id, org.id));
  return NextResponse.json({ accepted: true });
}
