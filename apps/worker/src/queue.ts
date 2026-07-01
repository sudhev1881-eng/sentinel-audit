import { Worker, Queue } from "bullmq";
import IORedis from "ioredis";
import type { ScanJobPayload } from "@sentinel/core";
import { runScanOrchestrator } from "./orchestrator.js";
import { getDb, schema } from "@sentinel/db";
import { eq } from "drizzle-orm";

const QUEUE_NAME = "sentinel-scans";

function getRedisUrl(): string {
  return process.env.REDIS_URL ?? "redis://localhost:6379";
}

export function createScanQueue(): Queue<ScanJobPayload> {
  const connection = new IORedis(getRedisUrl(), { maxRetriesPerRequest: null });
  return new Queue<ScanJobPayload>(QUEUE_NAME, { connection });
}

export async function enqueueScan(job: ScanJobPayload): Promise<string> {
  const queue = createScanQueue();
  const bullJob = await queue.add("scan", job, {
    jobId: job.scanId,
    attempts: 2,
    backoff: { type: "exponential", delay: 5000 },
  });
  return bullJob.id ?? job.scanId;
}

export function startWorker(): Worker<ScanJobPayload> {
  const connection = new IORedis(getRedisUrl(), { maxRetriesPerRequest: null });
  const concurrency = Number(process.env.WORKER_CONCURRENCY ?? 2);

  const worker = new Worker<ScanJobPayload>(
    QUEUE_NAME,
    async (job) => {
      const db = getDb();
      await db
        .update(schema.scans)
        .set({ status: "running", startedAt: new Date() })
        .where(eq(schema.scans.id, job.data.scanId));

      try {
        const result = await runScanOrchestrator(job.data);
        console.log(
          `[scan:${job.data.scanId}] completed — ${result.findingsCount} findings, score ${result.scores.overall}`
        );
        return result;
      } catch (error) {
        await db
          .update(schema.scans)
          .set({
            status: "failed",
            error: error instanceof Error ? error.message : "Unknown error",
            completedAt: new Date(),
          })
          .where(eq(schema.scans.id, job.data.scanId));
        throw error;
      }
    },
    { connection, concurrency }
  );

  worker.on("failed", (job, err) => {
    console.error(`[scan:${job?.data.scanId}] failed:`, err.message);
  });

  console.log(`Sentinel worker started (concurrency: ${concurrency})`);
  return worker;
}
