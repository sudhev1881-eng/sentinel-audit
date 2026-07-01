export type ScanCategory =
  | "SAST"
  | "SCA"
  | "SECRETS"
  | "DAST"
  | "API"
  | "INFRA"
  | "IAC"
  | "CLOUD"
  | "AUTH"
  | "FRONTEND"
  | "CONTAINER"
  | "CICD";

export type InputType =
  | "source_archive"
  | "source_directory"
  | "url"
  | "iac_files"
  | "container_manifest"
  | "openapi_spec"
  | "cloud_config";

export type ProjectType = "source" | "repo" | "url";

export type ScanStatus =
  | "pending"
  | "queued"
  | "running"
  | "enriching"
  | "completed"
  | "failed"
  | "cancelled";

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export type FindingStatus = "open" | "accepted" | "false_positive" | "fixed";

export type ScoreDomain =
  | "overall"
  | "authentication"
  | "api"
  | "infrastructure"
  | "cloud"
  | "dependencies"
  | "secure_coding"
  | "application_maturity";

export interface ScanLocation {
  file?: string;
  line?: number;
  column?: number;
  endpoint?: string;
  resource?: string;
}

export interface RawFinding {
  module: string;
  title: string;
  severity: Severity;
  confidence: number;
  location: ScanLocation;
  rootCause: string;
  ruleId?: string;
  rawData?: Record<string, unknown>;
}

export interface ScanContext {
  scanId: string;
  projectId: string;
  organizationId: string;
  inputType: InputType;
  sourcePath?: string;
  targetUrl?: string;
  modules: string[];
  scopeToken?: string;
}

export interface ScannerHealth {
  status: "healthy" | "degraded" | "unavailable";
  message?: string;
  lastChecked: Date;
}

export interface ScannerResult {
  module: string;
  status: "completed" | "not_implemented" | "failed" | "skipped";
  plannedPhase?: number;
  findings: RawFinding[];
  error?: string;
  durationMs: number;
}

export interface ScannerModule {
  id: string;
  name: string;
  category: ScanCategory;
  supportedInputs: InputType[];
  plannedPhase?: number;
  run(ctx: ScanContext): Promise<ScannerResult>;
  healthCheck(): Promise<ScannerHealth>;
}

export interface ScanJobPayload {
  scanId: string;
  projectId: string;
  organizationId: string;
  userId: string;
  inputType: InputType;
  sourceStorageKey?: string;
  targetUrl?: string;
  modules: string[];
  scopeToken?: string;
}

export const SEVERITY_WEIGHTS: Record<Severity, number> = {
  critical: 25,
  high: 15,
  medium: 8,
  low: 3,
  info: 1,
};

export const DOMAIN_MODULE_MAP: Record<ScoreDomain, ScanCategory[]> = {
  overall: [],
  authentication: ["AUTH"],
  api: ["API", "DAST"],
  infrastructure: ["INFRA", "IAC"],
  cloud: ["CLOUD"],
  dependencies: ["SCA"],
  secure_coding: ["SAST", "SECRETS", "FRONTEND"],
  application_maturity: ["SAST", "API", "AUTH", "CICD"],
};
