# Coordinated Integration Remediation — 22 December 2026

## Status

The six scoped repositories have passing GitHub Actions workflows on their latest `main` heads as of the final 22 December check. Source-level P1 remediations and the Gateway key-rotation hardening are CI-verified. This is **not a portfolio-wide production sign-off**: the Studio v2 Worker has deployed, but the Render Gateway still serves its pre-v2 v1-only build; three other Render services also remain on November commits, and authenticated browser/live telemetry acceptance remains open.

All six scoped-repository changes were committed directly to `main`. The Studio v2 source was also deployed to the existing Cloudflare Worker through the CLI. No paid model/provider calls or new hosted infrastructure were enabled.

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

| Repository | Current `main` SHA | Latest workflow on that SHA | Result |
|---|---|---|---|
| Evaluation Harness | `0e2c0b288b899f082896b20bc55a655f60dbafcb` | [50976387048](https://github.com/AsaifAli/ai-engineering-evaluation-harness/actions/runs/50976387048) | **79 passed**, 0 failed; 2 warnings; deterministic replay evaluation passed |
| FlowPilot | `7c67535ea6f4a34ec73c89ff8e008a9e6a2a49f8` | [50976393030](https://github.com/AsaifAli/AI-Automation-Command-Center/actions/runs/50976393030) | **260 passed**, 0 failed; 6 warnings; Ruff and configured quality/build checks passed |
| EvidenceFlow | `dccc86e0e50dafeb5b9815f54eafa4209e967e07` | [50976401187](https://github.com/AsaifAli/LangGraph-RAG/actions/runs/50976401187) | **234 passed**, 0 failed; 22 warnings |
| QuoteSense | `0e51cea0b722673c230f1e510a425f139fadf386` | [50976840085](https://github.com/AsaifAli/quotation-analyzer/actions/runs/50976840085) | **120 passed**, 0 failed |
| Portfolio LLM Gateway | `97c19584ac21c1d021bdd0b3291130707dbaff4d` | [50976341377](https://github.com/AsaifAli/shared-Portfolio-LLM-Gateway/actions/runs/50976341377) | **130 passed**, 0 failed, 1 skipped; keyed JWT rotation and legacy compatibility tests pass |
| Frontend Foundation | `4e1483fdf2ae1c942eb8089b8837347273ab2add` | [50980654664](https://github.com/AsaifAli/AI-PORTFOLIO-FRONTEND-SHARED-FOUNDATION/actions/runs/50980654664) | **77 workspace tests passed**, 0 failed; lint, typecheck and production build passed; 8 moderate npm advisories remain |

The Frontend workflow reported 8 moderate npm advisories. Its configured gate blocks high/critical advisories; the moderate findings remain visible and are not being represented as zero vulnerabilities.

## Deployment evidence and remaining blockers

### Cloudflare Studio Worker

- Cloudflare's Workers API reports the latest `studio` deployment as `1f377ddf-7069-41c5-bcbb-1a52523d5e05`, created 22 December 2026 at 04:41:20 UTC, with 100% traffic on Worker version `d5f2dea3-370b-4127-9887-861f9d89e020`. Its deployment annotation is `docs(studio): describe nonce-bound Gateway workspace identity`, matching Studio `main` commit `dd327504080de4d4cfb22acf3df7b5bc01bf239b`.
- The deployed source therefore includes `studio-workspace-v2`: HMAC binds the workspace UUID, timestamp and fresh 192-bit nonce, sent server-to-server in `X-Studio-Workspace-Nonce`.
- The earlier Git-integrated Workers Build token failure remains a blocker for that build automation path, but it did not prevent the observed CLI deployment. Do not confuse a failed Git build with the current deployed Worker version.
- This deployment proves the producer-side v2 code is on the Worker. It does **not** prove the cross-service identity journey is working: the live Render Gateway remains on a v1-only build (see below).

### Studio GitHub quality workflow

The Studio repository's [quality workflow](https://github.com/AsaifAli/asaifali-ai-service-agency/actions/runs/50973822995) failed on two attempts before any step started (`runner_id=0`, no steps returned). This is not evidence of a lint/test/build failure; the job did not execute. Its own CI result remains unverified until GitHub assigns a runner and the workflow runs.

### Render deployments and production contract mismatch

Fresh Render reads after the latest CI runs show:

- **Gateway** (`srv-d9vljt7mal7c73fs3glg`) is still live on `66cfea98990b378f45984574c23f95c7b31b8a09`. Fetching `app/security.py` at that exact deployed SHA confirms it only implements `studio-workspace-v1`; there is no v2 nonce support.
- **Studio Worker** is deployed with v2 (above). Its current source signs `studio-workspace-v2\n<client-id>\n<timestamp>\n<nonce>` and sends the v2 nonce header. Therefore the deployed producer and deployed Gateway consumer are **not protocol-compatible for new workspace identity assertions** until the Render Gateway is updated to the current Gateway `main` code. Do not claim the live Studio→Gateway session/handoff path is accepted; new workspace session creation is at risk of failing at this boundary.
- **Evaluation Harness** (`srv-daoh9nqd0e5s73899tdg`) remains live on `311c8f3276c2bed41ddab24d0761bacab2f5d1ad`.
- **EvidenceFlow** (`srv-da1np0jl550s739bfubg`) remains live on `e6a1591399a92b6cf2a181c68b839e0cac182a5c`.
- **FlowPilot** (`srv-d9ut4m2jobas73bnlk2g`) remains live on `acfa34edd405121707198fe01f2224d665eb4ace`.
- **QuoteSense FastAPI** (`srv-dc4ds17f3r2c73b2u59g`) is live on current `main` SHA `0e51cea0b722673c230f1e510a425f139fadf386`; the latest deploy completed successfully. Its service-level `autoDeployTrigger` still reports `commit`, although `render.yaml` now requests `checksPass`. The Blueprint change has not been applied to the live service.
- The legacy QuoteSense Streamlit service remains suspended.

The Harness, EvidenceFlow, Gateway and FlowPilot services report `autoDeployTrigger=checksPass`, but no deployment for their new main commits had appeared despite successful GitHub Actions. The relevant source is CI-verified but not live. No manual deployment was forced because these services are configured for automatic deployment after checks; investigate the Render/GitHub delivery or service sync rather than bypassing that gate.

### External acceptance still required

1. Verify the new Render deployments after the current commits are actually live.
2. Configure/confirm the three Harness project ingest secrets and send a synthetic event from each producer; check dashboard hydration in an authenticated browser.
3. Complete the real Studio-to-Gateway session/handoff/revoke journey after v2 is deployed on both sides.
4. Complete the authenticated browser journey for QuoteSense SSE, FlowPilot create/approve/stop and EvidenceFlow upload/retrieve/citation/delete.
5. Verify QStash delivery reconciliation against authoritative delivery state; do not blindly replay claimed work.
6. Run the isolated OpenSearch partial-write/delete recovery drill and database/queue restore drill.
7. Keep provider calls, production key rotation, accounting decisions and external infrastructure changes disabled until their respective owners approve them.

The previous dated readiness evidence remains historical. This ledger records code/CI evidence and the currently observed deployment blockers; it does not convert those external gates into completed work.


## Final P1/P2 disposition — 22 December 2026

This table is the current acceptance register and supersedes earlier provisional wording above.

| Finding | Current disposition | Evidence / remaining acceptance |
|---|---|---|
| P1-01 EvidenceFlow unsupported citation excerpt marked VERIFIED | `CI_VERIFIED` | Current verifier requires positive excerpt support; short/empty/fabricated vectors and finalization behavior are covered. |
| P1-02 FlowPilot dispatch crash windows | `PARTIAL` | Existing dispatch generations and startup recovery are reused. Lost RQ jobs are conservatively re-enqueued or failed for review; QStash claimed delivery is not replayed without authoritative remote delivery state. DB write + queue publish is not atomic and exactly-once external effects are not claimed. |
| P1-03 FlowPilot create-run idempotency | `CI_VERIFIED` | Owner-scoped bounded `Idempotency-Key`, same-payload replay returns same run, changed payload is rejected, Redis atomic/concurrent tests pass. |
| P1-04 Gateway identity/handoff contract | `CODE_AND_CI_VERIFIED; PRODUCTION_BLOCKED` | Studio v2 source is deployed and Gateway current source verifies/consumes nonce. The live Render Gateway is still v1-only, so live producer/consumer are mismatched until deploy. |
| P1-05 Three-project telemetry/dashboard | `PARTIAL` | Harness accepts EvidenceFlow, QuoteSense and FlowPilot project credentials; producers have content-free schemas and CI tests. Hosted synthetic events from all three apps, authenticated dashboard hydration, PostgreSQL durability and restore remain unverified. |
| P1-06 Authenticated browser E2E | `BLOCKED_EXTERNAL` | No complete six-service/Studio browser test topology was available. The Foundation CI remains unit/contract/build checks; no mocked test is claimed as real browser acceptance. |
| P1-07 Usage budget | `PARTIAL` | Gateway owner/session UTC-day token reservations are implemented and tested but disabled by default. Token quota is not a USD spend ceiling or invoice cap. |
| P1-08 QuoteSense procurement evidence/arithmetic | `PARTIAL` | Field provenance is carried into API/React/Streamlit and CSV/XLSX exports; deterministic reconciliation/currency/zero-value tests pass. Page/cell-level validation on synthetic multi-document end-to-end files and tax-included business semantics remain open. |
| P1-09 EvidenceFlow ingest/delete/tenant scope | `PARTIAL` | Owner-scoped pending receipts, compensation, hidden deletion receipts and retrieval scoping have CI coverage. Real OpenSearch partial-bulk failure, cross-process concurrency and DB/index restore remain unverified. |
| P1-10 CI/release governance | `PARTIAL / BLOCKED_EXTERNAL` | Latest six repository workflows pass. All six `main` branches still report `protected=false`; direct pushes can bypass checks. Render deployment automation is stale for four services and QuoteSense live trigger differs from its manifest. |
| P2-01 Gateway JWT key rotation | `CI_VERIFIED` | New JWTs include `kid`; keyed previous-verification set is bounded to five and exact-match selected; unknown/mismatched `kid` fails. RED baseline: 4 failed, 123 passed, 1 skipped. GREEN: 130 passed, 1 skipped. No production secret rotation was performed. |
| P2-02 Workspace assertion replay | `PRODUCER_DEPLOYED; CONSUMER_DEPLOYMENT_BLOCKED` | Studio v2 nonce producer is deployed; Gateway current source atomically consumes nonce and keeps v1 only for overlap. Live Render Gateway remains old v1-only. |
| P2-03 QuoteSense provider duplicate | `RESOLVED` | Root `llm_provider.py` is a backward-compatible re-export; `modules/llm_provider.py` is the sole implementation used by active application code. |
| P2-04 QuoteSense routing documentation | `CODE/DOCS_COMPLETE; LIVE_TRIGGER_PARTIAL` | `docs/LLM_GATEWAY.md` now distinguishes BYOK Gateway, direct OpenRouter fallback, and local LiteLLM; Render manifest requests `checksPass`, but live API service still says `commit`. |
| P2-05 Frontend workspace inventory | `DOCS_VERIFIED` | QuoteSense, FlowPilot and Harness are active workspaces; EvidenceFlow is API-only; LegacyLens and WebQA remain parked/unwired prototypes. |
| P2-06 Harness durable DB/backup | `BLOCKED_EXTERNAL` | Hosted persistent PostgreSQL and isolated backup/restore not present in this pass; SQLite fallback must not be described as durable. |
| P2-07 Readiness documents | `UPDATED` | Harness, FlowPilot, EvidenceFlow and QuoteSense readiness docs have dated current-state appendices; Gateway docs updated. |
| P2-08 Correlation/logging | `PARTIAL` | Correlation ID is carried through Studio→FlowPilot dispatch/workers and QuoteSense telemetry. Hosted log/APM redaction and Gateway-wide correlation propagation still need live verification. |

### Release gates still open

1. Update the **existing Render Gateway service** to current Gateway `main` and verify its deployed SHA before considering Studio v2 session creation safe. The current service is configured for `checksPass` but has not deployed the passing main head. Do not solve this by silently bypassing the configured gate.
2. Deploy current FlowPilot, EvidenceFlow and Harness commits to their existing Render services after diagnosing why their `checksPass` integrations did not deploy following green Actions. Confirm each deployed SHA and then run synthetic end-to-end workflows.
3. Apply/verify QuoteSense Render Blueprint's `checksPass` trigger; the live API service still reports `commit`.
4. Run authenticated browser workflows against the real Studio Worker and deployed APIs: app switch/revoke; FlowPilot create/approve/stop; EvidenceFlow upload/retrieve/citation/delete; QuoteSense multipart/SSE; Harness dashboard hydration.
5. Send content-free synthetic telemetry from all three apps, validate PostgreSQL persistence across restart, and perform isolated OpenSearch/Postgres/queue backup and restore.
6. Resolve the Studio GitHub quality workflow runner availability. The latest Studio quality run `50973822995` failed before any job step began; this is runner execution, not a demonstrated code-test failure.
7. All six repositories have unprotected `main` branches. The owner must decide whether to configure required checks; no branch protection was changed in this pass.

No repository or service is `PRODUCTION_ACCEPTED` by this evidence. CI green is not equivalent to deployed integration acceptance.

## Post-deployment verification update — 22 December 2026, 05:23 UTC

This section supersedes the pre-deployment blockers in the earlier Render and Gateway paragraphs above. All five active Render API services have now been deployed to the exact current repository `main` SHAs. The legacy QuoteSense Streamlit service was deliberately left suspended.

### Render deployed SHA confirmation

| Service | Render service ID | Live commit SHA | Deploy ID | Health result |
|---|---|---|---|---|
| Portfolio LLM Gateway | `srv-d9vljt7mal7c73fs3glg` | `97c19584ac21c1d021bdd0b3291130707dbaff4d` | `dep-dcl0fa29lscs73aqukqg` | HTTP 200, `{"status":"ok","service":"Portfolio LLM Gateway"}` |
| FlowPilot | `srv-d9ut4m2jobas73bnlk2g` | `7c67535ea6f4a34ec73c89ff8e008a9e6a2a49f8` | `dep-dcl0fpa9lscs73ar0f3g` | HTTP 200, `demo_mode=false`, `execution_mode=embedded_rq_worker` |
| EvidenceFlow | `srv-da1np0jl550s739bfubg` | `dccc86e0e50dafeb5b9815f54eafa4209e967e07` | `dep-dcl0fpq9lscs73ar0ibg` | HTTP 200, workspace store and checkpointer ready |
| Evaluation Harness | `srv-daoh9nqd0e5s73899tdg` | `0e2c0b288b899f082896b20bc55a655f60dbafcb` | `dep-dcl0fqi9lscs73ar0li0` | HTTP 200, version 4.0.0 |
| QuoteSense FastAPI | `srv-dc4ds17f3r2c73b2u59g` | `0e51cea0b722673c230f1e510a425f139fadf386` | `dep-dcl07aka7nms73dq1g20` | HTTP 200, provider `openai` |

The QuoteSense endpoint initially returned a Render startup page/503 while its free instance was waking; a later live fetch returned HTTP 200. All deploy IDs above were re-read from Render and had terminal status `live` on the expected SHA.

### Studio v2 ↔ Gateway v2 deployment compatibility

- Cloudflare's active `studio` Worker remains on deployment `1f377ddf-7069-41c5-bcbb-1a52523d5e05`, 100% on version `d5f2dea3-370b-4127-9887-861f9d89e020`, corresponding to the Studio source that emits v2 nonce-bound workspace identity assertions.
- The Render Gateway is now live on current `main` commit `97c19584ac21c1d021bdd0b3291130707dbaff4d`, which implements the v2 nonce consumer and retains v1 only for the compatibility overlap.
- The former producer/consumer version mismatch is therefore resolved at the deployment-SHA level. A successful authenticated Studio sign-in → Gateway exchange → app cookie → revocation journey has **not** been executed in this pass; source/deployment compatibility is not equivalent to positive authenticated E2E acceptance.

### Live unauthenticated boundary checks

A read-only live fetch of `/workspace` redirected to the Studio sign-in page. Unauthenticated calls to the Studio BFF routes for FlowPilot run listing, EvidenceFlow documents and QuoteSense health each returned HTTP 401 with `A valid client workspace session is required.` This verifies the unauthenticated boundary for those routes. It does not test valid credentials, workspace switching, per-app cookie isolation, session expiry or revocation.

### Harness Supabase persistence inspection

The connected Supabase project `ai-engineering-evaluation-harness` (`dmickfhrogvmpzigxwqn`) reports `ACTIVE_HEALTHY` on PostgreSQL 17.6.1.166 in `ap-south-1`. It contains the `harness` schema and the expected event/evaluation tables, including `application_events`, `ai_quality_runs`, `evaluation_runs`, `approvals`, `audit_events`, `traces`, and related registry tables.

Read-only inspection found:
- `harness.application_events`: 43 estimated live rows.
- `harness.ai_quality_runs`, `evaluation_runs`, `experiment_runs`, `audit_events` and other Harness tables had zero estimated live rows at the time of inspection.
- All 43 event records were historical (latest observed event timestamp was 28 November 2026); no new synthetic event from the post-deployment services was found on 22 December.
- Supabase security and health critical-severity issue queries returned no findings. The broader performance inspection also exposed informational findings in the separate `n8n` schema; those were not altered because they are not Harness tables and changing them would be unrelated and potentially disruptive.

The Supabase project is a real durable database target; the previous wording that implied there was no hosted PostgreSQL anywhere was inaccurate. However, the Render workspace has no Render Postgres instance, and no backup/restore drill was performed. The connected Supabase toolset does not expose a backup-export/restore validation workflow in this pass. An active project and existing rows do not prove PITR/backup restoration or application-level recovery. Do not mark restore accepted until an isolated recoverable backup/branch and a restore test are completed.

### QStash / queue evidence

Both connected QStash regions (`eu` and `us`) are on the free plan, have no paid Prod Pack enabled, zero daily QStash requests/billing for the dates returned, empty QStash delivery logs, and empty DLQs. FlowPilot's live health response explicitly reports `execution_mode=embedded_rq_worker`; the current live path is embedded RQ, not an exercised QStash queue. QStash delivery recovery therefore remains code-tested but not live-acceptance-tested. No message replay or QStash schedule mutation was performed.

### Remaining release gates after deployment

1. **Authenticated positive E2E:** sign in with an authorized client account, connect the user's BYOK provider session, and verify app switching/revocation, FlowPilot create/approve/stop, EvidenceFlow upload/retrieve/citations/delete, QuoteSense multipart/SSE and Harness dashboard hydration. Only the unauthenticated 401 boundary was tested. The browser automation session was unavailable due to its concurrent-job limit, and no user credentials/session were supplied to the tools.
2. **Synthetic telemetry:** send one content-free, authenticated synthetic event from each live producer and confirm new rows in Supabase plus authenticated dashboard hydration. Current stored data is historical and does not meet this acceptance.
3. **Backup/restore:** verify the Supabase project's configured backup/PITR coverage with the owner, create or use an isolated restore target, restore it, and validate Harness application queries. No new database/branch was created because the available option may incur cost and a restore operation must not risk the active project.
4. **QuoteSense deploy policy:** the repository `render.yaml` requests `autoDeployTrigger: checksPass`, but the existing Render FastAPI service still reports `autoDeployTrigger=commit`. Its current commit was deployed successfully after CI was green, but the live auto-deploy policy remains out of sync. The connected Render actions did not expose an update-service setting for this property; the existing service's Settings/Blueprint configuration must be updated by an account operator.
5. **GitHub branch protection:** all six scoped repositories still report `main.protected=false`. The available GitHub connector exposes branch-protection reads but no ruleset/branch-protection write action. Required checks must be enabled by an account owner with GitHub administration rights. Direct-to-main remains the current working model until the owner makes that governance change.
6. **Studio CI runner:** Studio workflow `50973822995` was retried (attempt 3) and still ended as failure with no step records returned. The job logs endpoint returned a missing blob and the step endpoint returned an empty step list. No lint/typecheck/build failure can be asserted from this evidence; runner/workflow execution is still unresolved.
7. **QStash and external side effects:** QStash is not currently exercised in production (zero usage in both connected regions). Keep the conservative rule that claimed messages are not blindly replayed until authoritative delivery reconciliation is available.

### Final disposition update

- P1-04 Gateway identity/handoff: **CURRENT CODE DEPLOYED ON BOTH SIDES; AUTHENTICATED E2E STILL OPEN**.
- P1-05 telemetry: **PARTIAL** — persistent Harness Supabase project exists and old telemetry rows are present; fresh producer events and dashboard hydration still need acceptance.
- P1-06 authenticated browser E2E: **PARTIAL / EXTERNAL** — unauthenticated protection verified, positive sign-in/application journeys not run.
- P1-10 release governance: **PARTIAL** — all services deployed on current heads; GitHub `main` unprotected and QuoteSense's live auto-deploy trigger is still `commit`.
- P2-02 workspace assertion replay: **PRODUCER AND CONSUMER DEPLOYED; POSITIVE AUTHENTICATED REPLAY TEST STILL OPEN**.
- P2-06 durable DB/backup: **DATABASE EXISTS; RESTORE NOT VERIFIED** — Supabase project is healthy and contains Harness data, but no isolated backup/restore drill has been completed.

No paid model/provider calls, new paid database, new hosted infrastructure or production secret rotation were enabled. The portfolio now has current code deployed across all five active Render APIs and a v2-compatible Studio/Gateway deployment pair, but remains **not production-accepted** until the positive authenticated journeys, fresh telemetry, restore drill, QuoteSense deployment policy, GitHub release governance and Studio CI runner are resolved.


## Harness schema privilege and migration-registry follow-up — 22 December 2026

Additional read-only checks against Supabase project `dmickfhrogvmpzigxwqn` confirmed:

- All 13 base tables in schema `harness` have PostgreSQL RLS disabled and no policies.
- The `harness` schema has no `USAGE` grant for `anon`, `authenticated` or `service_role`; those roles also have no `SELECT` or `INSERT` privilege on `harness.application_events`. The database owner role is the only checked role with access.
- Therefore the current `harness` schema is private at the PostgreSQL grant boundary and is not directly reachable by the public Supabase Data API roles. RLS-off here is not being treated as a public data exposure, but it remains a database-level defense-in-depth consideration if the schema's exposure or grants are changed later.
- The Supabase `list_migrations` endpoint returned an empty migration list even though the tables exist. The schema's provenance is not represented in that Supabase migration registry; identify its canonical provisioning/migration mechanism before making schema changes or attempting recovery.
- The application event table contains 43 rows across three projects; latest timestamp remains 28 November 2026. This is persistence evidence for historical producer events, not fresh post-deployment telemetry acceptance.

Do not enable RLS blindly on this service-owner schema: that could break the API's intended direct database access. First establish the actual Render database role, canonical migration owner and schema exposure contract. Reassess policies if application code changes to use Supabase `anon`/`authenticated` APIs or if the `harness` schema is added to PostgREST's exposed schemas.

## Live Harness API and ingestion boundary probes — 22 December 2026

Additional read-only/live checks after the current Render deployment:

- `GET /ready` returned HTTP 200 with `{"status":"ready","database":"ok"}`.
- `GET /api/ai-quality/runtime?limit=100` returned HTTP 200 and 11 historical evaluation events/aggregates. The newest stored runtime evaluation was still dated 28 November 2026.
- `GET /api/application-summary` returned HTTP 200 and 32 summarized events (12 EvidenceFlow, 14 QuoteSense, 6 FlowPilot). This summary intentionally represents its selected run-event categories; the underlying `harness.application_events` table has 43 rows across three projects, including other event types.
- Unauthenticated `POST /api/application-events` probes for `evidenceflow`, `quotesense` and `flowpilot` each returned HTTP 401 `missing project ingest token`. The probe used only synthetic metadata and did not write rows.
- Render key-name inspection confirms `HARNESS_EVIDENCEFLOW_INGEST_TOKEN`, `HARNESS_QUOTESENSE_INGEST_TOKEN`, and `HARNESS_FLOWPILOT_INGEST_TOKEN` are present on the Harness service, and `EVALUATION_HARNESS_INGEST_TOKEN` is present on each producer service. Secret values are deliberately not returned by the Render connector, so matching/equality cannot be independently asserted here.

The Harness code calls `init_db()` during application startup. On PostgreSQL it creates the configured schema (default `harness`), creates missing tables and applies additive column changes by inspecting `information_schema`. Supabase's migration registry was empty, so the deployed schema is currently managed by this application-startup DDL path rather than a recorded Supabase migration history. Before the next destructive or non-additive schema change, establish a canonical versioned migration path and keep the startup DDL compatible with rolling deployments.

These checks prove API readiness and that the ingest route rejects unauthenticated writes. They do not prove the three private token values match, that a producer can successfully send a new event, or that dashboard data hydrates in an authenticated browser.
