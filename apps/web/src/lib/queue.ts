import { Queue } from "bullmq";
import IORedis from "ioredis";
import type { ScanJobPayload } from "@sentinel/core";

const QUEUE_NAME = "sentinel-scans";

export async function enqueueScan(job: ScanJobPayload): Promise<string> {
  const connection = new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", {
    maxRetriesPerRequest: null,
  });
  const queue = new Queue<ScanJobPayload>(QUEUE_NAME, { connection });
  const bullJob = await queue.add("scan", job, {
    jobId: job.scanId,
    attempts: 2,
    backoff: { type: "exponential", delay: 5000 },
  });
  await queue.close();
  await connection.quit();
  return bullJob.id ?? job.scanId;
}
