"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Input, Select, Label } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";

interface Proof {
  id: string;
  domain: string | null;
  method: string;
  token: string;
  verifiedAt: string | null;
}

export default function AuthorizationSettingsPage() {
  const [proofs, setProofs] = useState<Proof[]>([]);
  const [domain, setDomain] = useState("");
  const [method, setMethod] = useState<"dns_txt" | "http_file">("dns_txt");
  const [instructions, setInstructions] = useState("");
  const [attested, setAttested] = useState(false);

  useEffect(() => {
    fetch("/api/authorization")
      .then((r) => r.json())
      .then(setProofs);
  }, []);

  async function acceptAttestation() {
    await fetch("/api/authorization/verify", { method: "PATCH" });
    setAttested(true);
  }

  async function createProof() {
    const res = await fetch("/api/authorization", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain, method }),
    });
    const data = await res.json();
    setInstructions(data.instructions);
    setProofs((p) => [...p, data.proof]);
  }

  async function verifyProof(proofId: string) {
    const res = await fetch("/api/authorization/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proofId }),
    });
    const data = await res.json();
    if (data.verified) {
      setProofs((prev) =>
        prev.map((p) =>
          p.id === proofId ? { ...p, verifiedAt: new Date().toISOString() } : p
        )
      );
    } else {
      alert("Verification failed. Ensure DNS/HTTP record is configured.");
    }
  }

  return (
    <AppShell title="Authorization">
      <div className="max-w-2xl space-y-6">
        <Card>
          <CardBody>
            <h2 className="font-medium mb-2">Terms attestation</h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-5">
              I confirm I own or have written authorization to test all targets submitted
              to Sentinel Audit. This platform performs defensive security assessments only.
            </p>
            <Button onClick={acceptAttestation} variant={attested ? "secondary" : "primary"}>
              {attested ? "Accepted ✓" : "Accept terms"}
            </Button>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h2 className="font-medium mb-4">Domain verification</h2>
            <div className="flex flex-col sm:flex-row gap-2 mb-4">
              <Input
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="example.com"
                className="flex-1"
              />
              <Select
                value={method}
                onChange={(e) => setMethod(e.target.value as typeof method)}
                className="sm:w-36"
              >
                <option value="dns_txt">DNS TXT</option>
                <option value="http_file">HTTP file</option>
              </Select>
              <Button onClick={createProof} variant="secondary">
                Add
              </Button>
            </div>
            {instructions && (
              <pre className="font-mono text-xs bg-[var(--surface-inset)] border border-[var(--border)] p-4 rounded-[var(--radius-md)] text-[var(--text-muted)] whitespace-pre-wrap">
                {instructions}
              </pre>
            )}
          </CardBody>
        </Card>

        <section>
          <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] mb-3">
            Verified domains
          </h2>
          <ul className="space-y-2">
            {proofs.map((p) => (
              <li key={p.id}>
                <Card className="px-4 py-3 flex justify-between items-center text-sm">
                  <span className="font-mono">{p.domain}</span>
                  {p.verifiedAt ? (
                    <Badge tone="active">Verified</Badge>
                  ) : (
                    <button
                      type="button"
                      onClick={() => verifyProof(p.id)}
                      className="text-sm text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors"
                    >
                      Verify now
                    </button>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
