import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@sentinel/github-app";

export async function POST(request: Request) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 501 });
  }

  const payload = await request.text();
  const signature = request.headers.get("x-hub-signature-256") ?? "";

  if (!verifyWebhookSignature(payload, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = JSON.parse(payload) as { action?: string; pull_request?: { number: number } };

  if (event.action === "opened" || event.action === "synchronize") {
    // Trigger scan via CI — integration point for GitHub App
    return NextResponse.json({ received: true, action: "scan_queued" });
  }

  return NextResponse.json({ received: true });
}
