import { NextResponse } from "next/server";
import { getDb, schema } from "@sentinel/db";
import { eq } from "drizzle-orm";
import { ensureDemoOrg } from "@/lib/seed";
import { randomUUID } from "node:crypto";
import { writeFile, mkdir } from "node:fs/promises";
import { join, extname } from "node:path";

const HTML_EXTENSIONS = new Set([".html", ".htm"]);
const ARCHIVE_EXTENSIONS = new Set([".zip", ".tar", ".gz", ".tgz"]);

function getUploadsRoot(): string {
  return join(process.cwd(), "data", "uploads");
}

function detectUploadType(fileName: string): "html" | "archive" | "unknown" {
  const ext = extname(fileName).toLowerCase();
  if (HTML_EXTENSIONS.has(ext)) return "html";
  if (ARCHIVE_EXTENSIONS.has(ext) || fileName.endsWith(".tar.gz")) return "archive";
  return "unknown";
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;
    await ensureDemoOrg();
    const db = getDb();

    const [project] = await db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.id, projectId))
      .limit(1);

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const uploadType = detectUploadType(file.name);
    if (uploadType === "unknown") {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Upload .html, .htm, or an archive (.zip, .tar, .tar.gz, .tgz).",
        },
        { status: 400 }
      );
    }

    const storageKey = randomUUID();
    const uploadDir = join(getUploadsRoot(), storageKey);
    await mkdir(uploadDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = join(uploadDir, safeName);
    await writeFile(filePath, buffer);

    const manifest = {
      uploadType,
      fileName: safeName,
      originalName: file.name,
      uploadedAt: new Date().toISOString(),
      projectId,
    };
    await writeFile(join(uploadDir, "manifest.json"), JSON.stringify(manifest, null, 2));

    await db
      .update(schema.projects)
      .set({ updatedAt: new Date() })
      .where(eq(schema.projects.id, projectId));

    return NextResponse.json({
      storageKey,
      projectId,
      uploadType,
      fileName: safeName,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Upload failed" },
      { status: 400 }
    );
  }
}
