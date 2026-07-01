"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { AppShell, PageBack } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Upload } from "lucide-react";

type UploadType = "html" | "archive" | null;

export default function NewScanPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [uploadType, setUploadType] = useState<UploadType>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`/api/projects/${projectId}/upload`, {
      method: "POST",
      body: form,
    });
    const data = await res.json();
    if (res.ok) {
      setStorageKey(data.storageKey);
      setUploadType(data.uploadType);
      setFileName(data.fileName);
    } else {
      setError(data.error);
    }
  }

  async function startScan() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/projects/${projectId}/scans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceStorageKey: storageKey ?? undefined,
          uploadType: uploadType ?? undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.verificationSteps) {
          throw new Error(`${data.error}\n${data.verificationSteps.join("\n")}`);
        }
        throw new Error(data.error);
      }
      router.push(`/projects/${projectId}/scans/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setLoading(false);
    }
  }

  const modulesLabel =
    uploadType === "html"
      ? "HTML analysis, secret detection, inline script checks"
      : "SAST, Secret Detection, SCA, IaC, Container scanning";

  return (
    <AppShell>
      <PageBack href={`/projects/${projectId}`}>Project</PageBack>
      <div className="max-w-lg">
        <h1 className="text-2xl font-semibold tracking-tight mb-1">Start assessment</h1>
        <p className="text-sm text-[var(--text-muted)] mb-8">
          Upload an HTML file or source archive for a defensive security scan.
        </p>

        <Card className="mb-6">
          <CardBody>
            <label className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] bg-[var(--surface-inset)] px-6 py-10 cursor-pointer hover:border-[var(--accent)] hover:bg-[var(--accent-muted)]/30 transition-colors duration-150">
              <Upload className="h-8 w-8 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span className="text-sm font-medium text-[var(--text-secondary)]">
                Choose file to upload
              </span>
              <span className="text-xs text-[var(--text-muted)] text-center">
                .html, .htm, .zip, .tar.gz
              </span>
              <input
                type="file"
                accept=".html,.htm,.zip,.tar,.gz,.tgz,application/zip,text/html"
                onChange={handleUpload}
                className="sr-only"
              />
            </label>

            {storageKey && fileName && (
              <div className="mt-4 flex items-center gap-2 text-sm">
                <Badge tone="active">Ready</Badge>
                <span className="font-mono text-xs text-[var(--text-secondary)] truncate">
                  {fileName}
                </span>
                {uploadType === "html" && <Badge tone="neutral">HTML</Badge>}
              </div>
            )}
          </CardBody>
        </Card>

        <p className="text-xs text-[var(--text-muted)] mb-5 font-mono">{modulesLabel}</p>

        {error && (
          <pre className="text-sm text-[var(--critical)] bg-[rgba(232,93,76,0.08)] border border-[rgba(232,93,76,0.2)] rounded-[var(--radius-md)] px-4 py-3 mb-4 whitespace-pre-wrap">
            {error}
          </pre>
        )}

        <Button onClick={startScan} disabled={loading} className="w-full py-3">
          {loading ? "Starting scan…" : "Run defensive assessment"}
        </Button>
      </div>
    </AppShell>
  );
}
