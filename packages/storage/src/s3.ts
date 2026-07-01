import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { createWriteStream } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { extract } from "tar";

let s3: S3Client | null = null;

function getS3(): S3Client {
  if (!s3) {
    s3 = new S3Client({
      endpoint: process.env.S3_ENDPOINT,
      region: process.env.S3_REGION ?? "us-east-1",
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY ?? "sentinel",
        secretAccessKey: process.env.S3_SECRET_KEY ?? "sentinelsecret",
      },
      forcePathStyle: true,
    });
  }
  return s3;
}

export async function uploadBuffer(
  key: string,
  body: Buffer,
  contentType = "application/octet-stream"
): Promise<string> {
  await getS3().send(
    new PutObjectCommand({
      Bucket: process.env.S3_BUCKET ?? "sentinel-uploads",
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
  return key;
}

export async function downloadToPath(key: string, destPath: string): Promise<void> {
  const res = await getS3().send(
    new GetObjectCommand({
      Bucket: process.env.S3_BUCKET ?? "sentinel-uploads",
      Key: key,
    })
  );
  const body = res.Body;
  if (!body) throw new Error("Empty S3 response");
  await pipeline(body as NodeJS.ReadableStream, createWriteStream(destPath));
}

export async function extractSourceArchive(
  archivePath: string,
  destDir: string
): Promise<string> {
  await mkdir(destDir, { recursive: true });
  if (archivePath.endsWith(".tar.gz") || archivePath.endsWith(".tgz")) {
    await extract({ file: archivePath, cwd: destDir });
  } else {
    // For zip or directory, copy as-is (directory scan)
    return archivePath;
  }
  return destDir;
}

export async function prepareSourceDirectory(
  storageKey: string,
  workDir: string
): Promise<string> {
  const extractDir = join(workDir, "source");
  await mkdir(extractDir, { recursive: true });
  const archivePath = join(workDir, "archive");
  await downloadToPath(storageKey, archivePath);
  return extractSourceArchive(archivePath, extractDir);
}

export async function cleanupWorkDir(workDir: string): Promise<void> {
  await rm(workDir, { recursive: true, force: true });
}
