import {
  sqliteTable,
  text,
  integer,
  real,
} from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

const uuid = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const ts = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date());

export const organizations = sqliteTable("organizations", {
  id: uuid(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  attestationAcceptedAt: integer("attestation_accepted_at", { mode: "timestamp" }),
  createdAt: ts(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const users = sqliteTable("users", {
  id: uuid(),
  email: text("email").notNull().unique(),
  name: text("name"),
  image: text("image"),
  githubId: text("github_id").unique(),
  createdAt: ts(),
});

export const memberships = sqliteTable("memberships", {
  id: uuid(),
  organizationId: text("organization_id").notNull(),
  userId: text("user_id").notNull(),
  role: text("role").notNull().default("member"),
  createdAt: ts(),
});

export const projects = sqliteTable("projects", {
  id: uuid(),
  organizationId: text("organization_id").notNull(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  targetUrl: text("target_url"),
  repoUrl: text("repo_url"),
  description: text("description"),
  createdAt: ts(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const authorizationProofs = sqliteTable("authorization_proofs", {
  id: uuid(),
  organizationId: text("organization_id").notNull(),
  projectId: text("project_id"),
  domain: text("domain"),
  method: text("method").notNull(),
  token: text("token").notNull(),
  verifiedAt: integer("verified_at", { mode: "timestamp" }),
  expiresAt: integer("expires_at", { mode: "timestamp" }),
  createdAt: ts(),
});

export const scans = sqliteTable("scans", {
  id: uuid(),
  projectId: text("project_id").notNull(),
  organizationId: text("organization_id").notNull(),
  createdById: text("created_by_id"),
  status: text("status").notNull().default("pending"),
  modules: text("modules", { mode: "json" }).$type<string[]>().notNull().default([]),
  sourceStorageKey: text("source_storage_key"),
  targetUrl: text("target_url"),
  scopeToken: text("scope_token"),
  metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>(),
  error: text("error"),
  startedAt: integer("started_at", { mode: "timestamp" }),
  completedAt: integer("completed_at", { mode: "timestamp" }),
  createdAt: ts(),
});

export const findings = sqliteTable("findings", {
  id: uuid(),
  scanId: text("scan_id").notNull(),
  data: text("data", { mode: "json" }).notNull(),
  severity: text("severity").notNull(),
  module: text("module").notNull(),
  status: text("status").notNull().default("open"),
  priorityScore: real("priority_score"),
  groupId: text("group_id"),
  createdAt: ts(),
});

export const findingGroups = sqliteTable("finding_groups", {
  id: uuid(),
  scanId: text("scan_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  findingCount: integer("finding_count").notNull().default(0),
  createdAt: ts(),
});

export const scores = sqliteTable("scores", {
  id: uuid(),
  scanId: text("scan_id").notNull(),
  domain: text("domain").notNull(),
  value: real("value").notNull(),
  createdAt: ts(),
});

export const reports = sqliteTable("reports", {
  id: uuid(),
  scanId: text("scan_id").notNull(),
  format: text("format").notNull(),
  storageKey: text("storage_key"),
  createdAt: ts(),
});

export const integrations = sqliteTable("integrations", {
  id: uuid(),
  organizationId: text("organization_id").notNull(),
  provider: text("provider").notNull(),
  config: text("config", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  createdAt: ts(),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: uuid(),
  organizationId: text("organization_id"),
  userId: text("user_id"),
  action: text("action").notNull(),
  resourceType: text("resource_type").notNull(),
  resourceId: text("resource_id"),
  metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>(),
  ipAddress: text("ip_address"),
  createdAt: ts(),
});

export const organizationsRelations = relations(organizations, ({ many }) => ({
  memberships: many(memberships),
  projects: many(projects),
  authorizationProofs: many(authorizationProofs),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [projects.organizationId],
    references: [organizations.id],
  }),
  scans: many(scans),
}));

export const scansRelations = relations(scans, ({ one, many }) => ({
  project: one(projects, {
    fields: [scans.projectId],
    references: [projects.id],
  }),
  findings: many(findings),
  scores: many(scores),
  reports: many(reports),
}));
