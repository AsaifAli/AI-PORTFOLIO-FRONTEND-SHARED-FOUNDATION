# Coordinated Integration Remediation — 22 December 2026

## Status

The six scoped repositories have passing GitHub Actions workflows on their current `main` heads. The work below is source- and regression-tested, but it is **not a portfolio-wide production sign-off**: most Render services still report older live commits, and the Studio production Worker build remains blocked by its Cloudflare Build token.

All changes were committed directly to `main`. No paid model/provider calls or new hosted infrastructure were enabled.

## Implementation changes

### FlowPilot — `AI-Automation-Command-Center`

- Gateway status verification now fails closed if the active FlowPilot session does not carry a valid 64-character Gateway `owner_scope`. It no longer creates a substitute owner by hashing a bearer token.
- The incoming request correlation ID is carried separately from the workflow run ID through API creation, inline execution, RQ/QStash envelopes, worker execution and Harness events.
- The run ID remains the telemetry event/idempotency identity; the Studio request ID is the correlation value.
- Regression coverage includes missing/malformed Gateway owner scope, worker propagation, RQ dispatch and QStash validation.

### EvidenceFlow — `LangGraph-RAG`

- The local HttpOnly cookie is no longer treated as sufficient proof that the upstream Gateway child session remains valid. Protected requests verify active status, project audience, expiry and matching owner scope with the Gateway.
- Document ingestion writes an owner-scoped pending receipt before indexing. Only ready/legacy records are visible to the UI and retrieval. Failed commits are compensated; stale or failed cleanup receipts are hidden and reconciled on later owner requests.
- Deletion persists a hidden receipt before deleting indexed chunks and does not claim success while owner-scoped chunks remain.
- The Studio workspace assertion nonce is forwarded through the EvidenceFlow exchange adapter.
- Regression coverage includes revoked Gateway sessions, workspace isolation, metadata commit failure, compensation and pending-receipt reconciliation.

### QuoteSense — `quotation-analyzer`

- Field-level source evidence is retained in analysis results, rendered in the active React workspace's detailed `ProcurementComparison` panel and in the Streamlit fallback, and exported as a machine-readable CSV field plus a dedicated Excel `Field Evidence` sheet. The separate React `Source evidence` tab continues to show document-level excerpts.
- Analysis and SSE requests propagate the Studio request correlation ID into run and evaluation telemetry.
- The Studio proxy contract explicitly permits `POST /api/v1/analyses/stream`, preserving SSE behavior rather than restricting the React workspace to JSON analysis only.

### Portfolio LLM Gateway — `shared-Portfolio-LLM-Gateway`

- Added `studio-workspace-v2` HMAC assertions binding the workspace UUID, timestamp and fresh 192-bit nonce.
- The Gateway atomically consumes each v2 nonce using the existing session store (`SET NX` with bounded expiry); replay is rejected and store failures fail closed.
- Timestamp-only v1 assertions remain temporarily accepted for rollout compatibility. Remove v1 only after the deployed Studio Worker and Gateway are both confirmed on v2.
- Existing owner/session token-budget reservation and settlement remain available. Budget values stay disabled unless an explicit product policy is configured.

### Studio and Frontend Foundation

- The Studio producer now creates a fresh v2 nonce for each server-to-server Gateway assertion.
- The Studio proxy preserves bounded request correlation and allows QuoteSense SSE through the fixed route/method matrix.
- Session and deployment contracts document the v2 rollout and the QuoteSense streaming route.

## GitHub CI evidence

| Repository | Code SHA exercised by CI | Result |
|---|---|---|
| Evaluation Harness | `31f46cdd87175b59e62f6ea5af96fb504acb223a` | [CI passed](https://github.com/AsaifAli/ai-engineering-evaluation-harness/actions/runs/50878193140); 79 tests and deterministic replay evaluation passed |
| FlowPilot | `5f4ea63f691471745c374c61553b37d4a76e05e3` | [CI passed](https://github.com/AsaifAli/AI-Automation-Command-Center/actions/runs/50972644884); 260 passed, 6 warnings; Ruff, workflow evaluation, compile, Compose validation and image build passed |
| EvidenceFlow | `f553ccf4068460a78c7f891786264bd977e736b4` | [CI passed](https://github.com/AsaifAli/LangGraph-RAG/actions/runs/50973564818); 234 passed, 22 warnings; compile passed |
| QuoteSense | `6fd12c213f7015992fcaa5257b46596b9507c678` | [CI passed](https://github.com/AsaifAli/quotation-analyzer/actions/runs/50888687573); 120 passed |
| Portfolio LLM Gateway | `ed7ba5be6a5fb115d7bca1fbc3107115abe67c7e` | [Quality passed](https://github.com/AsaifAli/shared-Portfolio-LLM-Gateway/actions/runs/50974201518); 122 passed, 1 skipped; compile passed |
| Frontend Foundation | `f241ae37cef092b84ec22f73011318a02e20ce55` | [Frontend CI passed](https://github.com/AsaifAli/AI-PORTFOLIO-FRONTEND-SHARED-FOUNDATION/actions/runs/50973788605); 77 workspace tests passed; lint, high/critical dependency gate, typecheck and production build passed |

The Frontend workflow reported 8 moderate npm advisories. Its configured gate blocks high/critical advisories; the moderate findings remain visible and are not being represented as zero vulnerabilities.

## Deployment evidence and remaining blockers

### Cloudflare Studio production Worker

- The `studio` Worker preview build succeeded for the current Studio source commit.
- The production Worker build for `design-engineering-atelier-2026-11-27-main` failed before deployment because its selected Workers Build token belongs to a user who has left the Cloudflare organization.
- The production trigger was updated to use another existing token and a build was retried for the current commit; Cloudflare returned the same owner-membership error. This does not establish that the production Worker is on the v2 producer.
- **Required action:** an active organization member must create a fresh Workers Builds API token and select it in the production Worker's Settings → Builds → API token (both production build settings and trigger). Then rebuild the exact current `main` commit. Do not reuse a token owned by a former organization member.

### Studio GitHub quality workflow

The Studio repository's [quality workflow](https://github.com/AsaifAli/asaifali-ai-service-agency/actions/runs/50973822995) failed on two attempts before any step started (`runner_id=0`, no steps returned). This is not evidence of a lint/test/build failure; the job did not execute. Its own CI result remains unverified until GitHub assigns a runner and the workflow runs.

### Render deployments

The Render service inventory still showed older live commits for Gateway (`66cfea98990b378f45984574c23f95c7b31b8a09`), Harness (`311c8f3276c2bed41ddab24d0761bacab2f5d1ad`), EvidenceFlow (`e6a1591399a92b6cf2a181c68b839e0cac182a5c`) and FlowPilot (`acfa34edd405121707198fe01f2224d665eb4ace`) despite their new CI passes. Their Render services are configured for auto-deploy after checks pass, but no new live deploy was present in the deployment listings at the time of this check. The QuoteSense FastAPI service had deployed `6fd12c213f7015992fcaa5257b46596b9507c678`; its legacy Streamlit service remains suspended.

Consequently, the Gateway nonce consumer, EvidenceFlow revocation/receipt logic and FlowPilot owner-scope/correlation changes are CI-verified in source but **not yet confirmed live on Render**. Do not treat a passing GitHub workflow or a health endpoint as production acceptance.

### External acceptance still required

1. Verify the new Render deployments after the current commits are actually live.
2. Configure/confirm the three Harness project ingest secrets and send a synthetic event from each producer; check dashboard hydration in an authenticated browser.
3. Complete the real Studio-to-Gateway session/handoff/revoke journey after v2 is deployed on both sides.
4. Complete the authenticated browser journey for QuoteSense SSE, FlowPilot create/approve/stop and EvidenceFlow upload/retrieve/citation/delete.
5. Verify QStash delivery reconciliation against authoritative delivery state; do not blindly replay claimed work.
6. Run the isolated OpenSearch partial-write/delete recovery drill and database/queue restore drill.
7. Keep provider calls, production key rotation, accounting decisions and external infrastructure changes disabled until their respective owners approve them.

The previous dated readiness evidence remains historical. This ledger records code/CI evidence and the currently observed deployment blockers; it does not convert those external gates into completed work.
