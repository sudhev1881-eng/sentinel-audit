import { initDb, useSqlite, closeDb } from "./client.js";

async function main() {
  if (!useSqlite()) {
    console.log("Postgres mode — run: corepack pnpm db:push");
    process.exit(0);
  }
  await initDb();
  console.log("SQLite database ready (sql.js — no native build required)");
  await closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
