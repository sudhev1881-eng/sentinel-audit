# Scanner Capability Matrix

| Module | Package | Status | Engine | Phase |
|--------|---------|--------|--------|-------|
| SAST | scanners/sast | implemented | Semgrep + pattern rules | 1 |
| SCA | scanners/sca | implemented | OSV + lockfile parsers | 1 |
| Secrets | scanners/secrets | implemented | Pattern + Gitleaks-compatible | 1 |
| DAST (passive) | scanners/dast | implemented | Headers, TLS, crawl | 3 |
| API Security | scanners/api-security | stub | OpenAPI heuristics | 3 |
| Infra Config | scanners/infra | stub | Framework parsers | 3 |
| IaC | scanners/iac | implemented | Checkov patterns | 3 |
| Cloud Config | scanners/cloud | stub | Static config parsers | 5 |
| Auth Review | scanners/auth-review | stub | Code pattern rules | 5 |
| Frontend | scanners/frontend | stub | CSP/DOM analysis | 3 |
| Container/K8s | scanners/container | implemented | Trivy-compatible patterns | 3 |
| CI/CD | scanners/cicd | stub | GitHub Actions rules | 4 |
| Rate Limiting | scanners/api-security | stub | Heuristic detection | 5 |

Stubs return `status: not_implemented` with `plannedPhase` in scan metadata.
