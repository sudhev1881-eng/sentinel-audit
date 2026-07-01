import { registerScanner } from "@sentinel/core";
import { sastScanner } from "@sentinel/scanner-sast";
import { secretsScanner } from "@sentinel/scanner-secrets";
import { scaScanner } from "@sentinel/scanner-sca";
import { dastScanner, iacScanner, containerScanner } from "@sentinel/scanner-dast";
import { frontendScanner } from "@sentinel/scanner-frontend";
import {
  apiSecurityScanner,
  infraScanner,
  cloudScanner,
  authReviewScanner,
  cicdScanner,
} from "@sentinel/scanner-stubs";

const ALL_SCANNERS = [
  sastScanner,
  secretsScanner,
  scaScanner,
  dastScanner,
  iacScanner,
  containerScanner,
  apiSecurityScanner,
  infraScanner,
  cloudScanner,
  authReviewScanner,
  frontendScanner,
  cicdScanner,
];

let initialized = false;

export function initScanners(): void {
  if (initialized) return;
  for (const scanner of ALL_SCANNERS) {
    registerScanner(scanner);
  }
  initialized = true;
}

export {
  sastScanner,
  secretsScanner,
  scaScanner,
  dastScanner,
  iacScanner,
  containerScanner,
  apiSecurityScanner,
  infraScanner,
  cloudScanner,
  authReviewScanner,
  frontendScanner,
  cicdScanner,
  ALL_SCANNERS,
};

export const DEFAULT_HTML_MODULES = [
  "frontend.client",
  "secrets.gitleaks",
  "sast.semgrep",
];

export const DEFAULT_SOURCE_MODULES = [
  "sast.semgrep",
  "secrets.gitleaks",
  "sca.osv",
  "iac.checkov",
  "container.trivy",
];

export const DEFAULT_URL_MODULES = ["dast.passive"];
