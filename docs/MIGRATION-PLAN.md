# Active workspace rollout plan

The shared React workspaces are already implemented in this repository and pinned as a submodule by the Studio website. This plan is for integration, verification and a controlled rollout—not for creating another frontend hosting service.

1. Keep the four active workspaces building from the pinned shared frontend submodule: EvidenceFlow, QuoteSense, FlowPilot and Engineering Assurance.
2. Verify the Studio Worker static-asset build serves each workspace from its same-origin `/shared-frontend/<app>/` path.
3. Verify secure client sign-in, one-time BYOK handoff, HttpOnly app-scoped session cookies, project-bound Gateway status and revocation.
4. Verify EvidenceFlow's streamed chat, document upload/removal, evidence/citation inspection and insufficient-evidence behavior against its live FastAPI backend.
5. Verify QuoteSense uploads and analyzes multiple quotations, presents deterministic scoring and risk/validation results, and handles API failures correctly.
6. Verify FlowPilot workflow discovery, run creation, queued/running/completed/failed states, pause/stop behavior and individual content-draft approvals against its live API.
7. Verify Engineering Assurance remains read-only and presents replay quality separately from content-free application activity for all three active products.
8. Run authenticated browser tests from the Studio client workspace, including client switching, sign-out and upstream session revocation.
9. Keep the rollout flag default-off until all critical checks pass. Enable the shared workspace routes only after the QA evidence is reviewed.
10. Keep the current product UIs and independent backends intact as rollback paths. Remove or redirect an old UI only in a separate, product-specific change after parity and rollback tests pass.

The shared frontend does not own product data, authentication policy, provider credentials, queues or application business logic. Each backend remains authoritative for its own domain and access checks.
## Coordinated remediation verification — 22 December 2026

Latest verified code commit: `7831f52e9be68479def5f1d2238909a5b632c6d8`. The subsequent session-contract commit records the external assertion replay limitation.

Latest code-bearing commit: `7831f52e9be68479def5f1d2238909a5b632c6d8` (FlowPilot launches now send a retry-stable `Idempotency-Key`).
CI result for that commit: all six workspace test suites passed (**74 tests** total), along with lint, dependency security audit, typecheck and production build. See [CI run 50878552168](https://github.com/AsaifAli/AI-PORTFOLIO-FRONTEND-SHARED-FOUNDATION/actions/runs/50878552168).

Latest inspected GitHub Actions run: [Frontend CI 50876708451](https://github.com/AsaifAli/AI-PORTFOLIO-FRONTEND-SHARED-FOUNDATION/actions/runs/50876708451), successful.

- Lint: passed.
- Workspace tests: **74 passed** across six suites.
- Dependency audit gate for high/critical npm advisories: passed.
- Typecheck: passed.
- Production builds for the three active workspaces: passed.

The vulnerable npm lock entries identified by the new CI audit gate were updated within existing major-version ranges: Vite, cross-spawn, brace-expansion, js-yaml and source-map-js. The CI audit now fails on any high/critical advisory rather than merely printing the npm install summary.

The shared session/API-client tests now cover duplicate/mixed handoff parameters, URL scrubbing, split CRLF/multiline SSE frames, in-band stream errors, reader cancellation and AbortSignal propagation.

## Remaining external acceptance gates

1. Authenticated browser tests must run against the actual Studio Worker and same-origin API proxy. The Studio Worker is outside this repository and was not modified in this pass.
2. Test client switching, cookie path isolation, sign-out, revocation, revoked in-flight streams and upstream error handling in the deployed browser flow.
3. Keep the workspace rollout flag off until the authenticated browser checklist and backend synthetic journeys pass.
4. LegacyLens and WebQA directories/types remain deferred and are not active root workspace builds/tests.
5. The Gateway workspace assertion has a documented 60-second replay window; closing it needs a coordinated Studio Worker + Gateway nonce protocol change.
