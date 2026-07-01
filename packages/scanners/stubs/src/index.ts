import { createStubScanner } from "@sentinel/core";

export const apiSecurityScanner = createStubScanner({
  id: "api-security.openapi",
  name: "API Security Analysis",
  category: "API",
  supportedInputs: ["source_archive", "source_directory", "openapi_spec", "url"],
  plannedPhase: 3,
});

export const infraScanner = createStubScanner({
  id: "infra.config",
  name: "Infrastructure Configuration Review",
  category: "INFRA",
  supportedInputs: ["source_archive", "source_directory"],
  plannedPhase: 3,
});

export const cloudScanner = createStubScanner({
  id: "cloud.config",
  name: "Cloud Security Configuration",
  category: "CLOUD",
  supportedInputs: ["source_archive", "source_directory", "cloud_config"],
  plannedPhase: 5,
});

export const authReviewScanner = createStubScanner({
  id: "auth-review.flows",
  name: "Authentication & Authorization Review",
  category: "AUTH",
  supportedInputs: ["source_archive", "source_directory", "url"],
  plannedPhase: 5,
});

export const cicdScanner = createStubScanner({
  id: "cicd.pipeline",
  name: "CI/CD Security Review",
  category: "CICD",
  supportedInputs: ["source_archive", "source_directory"],
  plannedPhase: 4,
});
