# Authorization Model

Sentinel Audit performs **defensive security assessments only** on targets you own or are explicitly authorized to test.

## Requirements

### Source code uploads
- User must accept terms attestation before first scan
- All uploads are logged in the audit trail

### URL / domain targets
Before any active or passive URL testing, verify ownership via one of:

1. **DNS TXT** — Add `sentinel-verify=<token>` to `_sentinel-verify.<domain>`
2. **HTTP file** — Host token at `https://<domain>/.well-known/sentinel-verify.txt`
3. **Repository link** — Connect GitHub/GitLab repo under your organization

### Testing limits
- Passive reconnaissance only (GET/HEAD, no exploitation payloads)
- Rate-limited requests; `robots.txt` respected
- No brute force, fuzzing, or destructive verbs on production paths

## Audit trail

Every scan records: user ID, organization, target, modules executed, timestamp, and client IP.

## Prohibited use

Do not use Sentinel Audit against systems you do not own or lack written authorization to assess.
