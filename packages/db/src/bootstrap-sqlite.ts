export const BOOTSTRAP_SQL = `
CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
  attestation_accepted_at INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT, image TEXT,
  github_id TEXT UNIQUE, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS memberships (
  id TEXT PRIMARY KEY, organization_id TEXT NOT NULL, user_id TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member', created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY, organization_id TEXT NOT NULL, name TEXT NOT NULL, type TEXT NOT NULL,
  target_url TEXT, repo_url TEXT, description TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS authorization_proofs (
  id TEXT PRIMARY KEY, organization_id TEXT NOT NULL, project_id TEXT, domain TEXT,
  method TEXT NOT NULL, token TEXT NOT NULL, verified_at INTEGER, expires_at INTEGER, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS scans (
  id TEXT PRIMARY KEY, project_id TEXT NOT NULL, organization_id TEXT NOT NULL, created_by_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending', modules TEXT NOT NULL DEFAULT '[]', source_storage_key TEXT,
  target_url TEXT, scope_token TEXT, metadata TEXT, error TEXT,
  started_at INTEGER, completed_at INTEGER, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS findings (
  id TEXT PRIMARY KEY, scan_id TEXT NOT NULL, data TEXT NOT NULL, severity TEXT NOT NULL,
  module TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', priority_score REAL,
  group_id TEXT, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS finding_groups (
  id TEXT PRIMARY KEY, scan_id TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL,
  finding_count INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS scores (
  id TEXT PRIMARY KEY, scan_id TEXT NOT NULL, domain TEXT NOT NULL, value REAL NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY, scan_id TEXT NOT NULL, format TEXT NOT NULL, storage_key TEXT, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS integrations (
  id TEXT PRIMARY KEY, organization_id TEXT NOT NULL, provider TEXT NOT NULL,
  config TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY, organization_id TEXT, user_id TEXT, action TEXT NOT NULL,
  resource_type TEXT NOT NULL, resource_id TEXT, metadata TEXT, ip_address TEXT, created_at INTEGER NOT NULL
);
`;
