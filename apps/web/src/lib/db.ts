import { initDb } from "@sentinel/db";

let ready: Promise<void> | null = null;

export async function ensureDb() {
  if (!ready) {
    ready = initDb().then(() => undefined);
  }
  await ready;
}
