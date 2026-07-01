import { defineConfig } from "drizzle-kit";

const sqlite =
  process.env.SENTINEL_USE_SQLITE === "true" ||
  process.env.DATABASE_URL?.startsWith("file:") ||
  !process.env.DATABASE_URL?.includes("postgres");

export default defineConfig({
  schema: sqlite ? "./src/schema.sqlite.ts" : "./src/schema.ts",
  out: sqlite ? "./drizzle-sqlite" : "./drizzle",
  dialect: sqlite ? "sqlite" : "postgresql",
  dbCredentials: sqlite
    ? { url: process.env.DATABASE_URL ?? "file:./data/sentinel.db" }
    : {
        url:
          process.env.DATABASE_URL ??
          "postgresql://sentinel:sentinel@localhost:5432/sentinel",
      },
});
