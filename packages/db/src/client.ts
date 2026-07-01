import { mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import { drizzle as drizzleProxy } from "drizzle-orm/sqlite-proxy";
import postgres from "postgres";
import * as pgSchema from "./schema.js";
import * as sqliteSchema from "./schema.sqlite.js";
import { BOOTSTRAP_SQL } from "./bootstrap-sqlite.js";

export type DbClient =
  | ReturnType<typeof drizzlePg<typeof pgSchema>>
  | ReturnType<typeof drizzleProxy<typeof sqliteSchema>>;

let pgClient: ReturnType<typeof postgres> | null = null;
let sqliteDb: DatabaseSync | null = null;
let db: DbClient | null = null;
let activeSchema: typeof pgSchema | typeof sqliteSchema = pgSchema;

export function useSqlite(): boolean {
  if (process.env.SENTINEL_USE_SQLITE === "true") return true;
  if (process.env.SENTINEL_USE_SQLITE === "false") return false;
  if (process.env.DATABASE_URL?.startsWith("file:")) return true;
  if (process.env.DATABASE_URL?.includes("postgres")) return false;
  return true;
}

function findMonorepoRoot(): string {
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    if (existsSync(join(dir, "pnpm-workspace.yaml"))) return dir;
    dir = dirname(dir);
  }
  return process.cwd();
}

function sqlitePath(): string {
  const url = process.env.DATABASE_URL;
  if (url?.startsWith("file:")) {
    const p = url.replace("file:", "");
    if (/^[A-Za-z]:/.test(p) || p.startsWith("/")) return p;
    return join(process.cwd(), p);
  }
  return join(findMonorepoRoot(), "data", "sentinel.db");
}

export function getDb(): DbClient {
  if (db) return db;

  if (useSqlite()) {
    throw new Error("Database not initialized — call await initDb() first");
  }

  const url =
    process.env.DATABASE_URL ??
    "postgresql://sentinel:sentinel@localhost:5432/sentinel";
  pgClient = postgres(url, { max: 10 });
  activeSchema = pgSchema;
  db = drizzlePg(pgClient, { schema: pgSchema });
  return db;
}

export async function initDb(): Promise<DbClient> {
  if (db) return db;

  if (useSqlite()) {
    const path = sqlitePath();
    const dir = dirname(path);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

    sqliteDb = new DatabaseSync(path);
    for (const stmt of BOOTSTRAP_SQL.split(";").map((s) => s.trim()).filter(Boolean)) {
      sqliteDb.exec(stmt);
    }

    activeSchema = sqliteSchema;
    db = drizzleProxy(
      async (sql, params, method) => {
        const stmt = sqliteDb!.prepare(sql);
        // Drizzle sqlite-proxy maps rows by column index (array mode).
        stmt.setReturnArrays(true);
        if (method === "run") {
          stmt.run(...params);
          return { rows: [] };
        }
        if (method === "get") {
          const row = stmt.get(...params);
          return { rows: row as unknown[] };
        }
        if (method === "values") {
          return { rows: stmt.all(...params) as unknown[] };
        }
        return { rows: stmt.all(...params) as unknown[] };
      },
      { schema: sqliteSchema }
    );
    return db;
  }

  return getDb();
}

export async function closeDb() {
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  } else if (pgClient) {
    await pgClient.end();
    pgClient = null;
  }
  db = null;
}

export const schema = new Proxy({} as typeof pgSchema, {
  get(_target, prop) {
    if (!activeSchema) activeSchema = useSqlite() ? sqliteSchema : pgSchema;
    return (activeSchema as Record<string | symbol, unknown>)[prop];
  },
});

export { pgSchema, sqliteSchema };
