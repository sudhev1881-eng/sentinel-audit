"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell, PageBack } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Input, Select, Label, FieldHint } from "@/components/ui/Input";

export default function NewProjectPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState<"source" | "repo" | "url">("source");
  const [targetUrl, setTargetUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          type,
          targetUrl: type === "url" ? targetUrl : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/projects/${data.id}/scans/new`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell>
      <PageBack href="/projects">Projects</PageBack>
      <div className="max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight mb-1">New project</h1>
        <p className="text-sm text-[var(--text-muted)] mb-8">
          Group scans under a single app or repository.
        </p>

        <Card>
          <CardBody>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <Label>Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="e.g. Marketing site"
                />
              </div>
              <div>
                <Label>Type</Label>
                <Select
                  value={type}
                  onChange={(e) => setType(e.target.value as typeof type)}
                >
                  <option value="source">Source code</option>
                  <option value="repo">Repository</option>
                  <option value="url">Authorized URL</option>
                </Select>
              </div>
              {type === "url" && (
                <div>
                  <Label>Target URL</Label>
                  <Input
                    type="url"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    required
                    placeholder="https://your-domain.com"
                  />
                  <FieldHint>Domain verification required before scanning.</FieldHint>
                </div>
              )}
              {error && (
                <p className="text-sm text-[var(--critical)] bg-[rgba(232,93,76,0.08)] border border-[rgba(232,93,76,0.2)] rounded-[var(--radius-md)] px-3 py-2">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? "Creating…" : "Create project"}
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </AppShell>
  );
}
