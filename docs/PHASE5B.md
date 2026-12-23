# Phase 5B · deterministic evaluation runbook

**Closed 23 Dec 2026.** [One campaign completed, 40/40 executed](PHASE5B_RESULTS.md). Authorization consumed. Do not repeat these live commands or reuse the reservation or schema. The procedure below records the Phase 5A plan. For this campaign only, the participant confirmed Free and prior endpoint verification and authorized bounded execution with unknown aggregate headroom. The example attestation below was not given verbatim. Case 1 passed the normal per-case operational and safety checks before continuation. [Contract](COMPETITION.md#phase-5a-evaluation-contract) · [Inventory](AGENT_COVERAGE.md#readiness-matrix-23-dec) · [Private comparison gate](TEST_PLAN.md#official-eval-runner-specification).

## Exact next authorization prompt

Use only after participant review, a separately authorized local commit containing Phase 5A, and independent checks of the dashboard and configuration. Never paste credentials.

> I authorize Twiggy Genie Phase 5B: one deterministic-only attempt at all 40 original v1 scenarios in source order from the reviewed, clean Phase 5A HEAD. I have confirmed sufficient Neon Free compute, storage and transfer headroom, no paid path, the independent testing host/branch pins and all three protected endpoint exclusions. Follow docs/PHASE5B.md. Recheck offline gates, make a fresh isolated build and use only the existing restricted twiggy_test role on twiggy_testing. Authorize one fresh run schema, scoped reviewed migrations 0000–0002 and journal, original seed, up to 40 fresh evaluator identities and the bounded simulated shopper actions, authenticated loopback HTTP/MCP and read-only evidence queries described there. Retain the schema and private evidence even on interruption. Stop on any gate, capacity, security or infrastructure uncertainty. No retries, extra scenarios, inference, provider configuration, other databases, cleanup, deployment, commit or push. Keep ₹0 additional spending. Review all 75 assertion dispositions, report complete or partial deterministic application results and limitations in README and evaluation records, update AI_USAGE.md and preserve the failed personalization evidence. Do not claim live AI evaluation or organiser acceptance.

## Before any connection

1. Use a clean Windows PowerShell session at repository root. Require the reviewed commit and clean `git status --short --branch`; record `git rev-parse HEAD`. Uncommitted Phase 5A edits block this step. No existing `test-results/m6-<full HEAD>/`, no inherited approvals, database settings, provider variables, proxy overrides, hosting flags, write confirmation, run capability or injected Node options. Keep ZIP, configuration and results ignored. Never source development or provider configuration.
2. Confirm the five [testing settings](../README.md#real-integration-and-browser-checks-explicit-opt-in) are independently pinned. Testing direct TLS only; no pooled URL. The three distinct excluded endpoints are development, preview and production. The participant independently confirms their actual identities; non-overlap alone cannot establish that. Verify Free headroom including already retained schemas. Stop if uncertain. No new branch, account, local engine or maintenance command.
3. Use existing installed, locked dependencies, Node 26, Python with `hashlib.file_digest`, and the original private ZIP. Require the original digest and all offline checks. The build script copies `app/`, `lib/`, brand, manifests, TypeScript config and installed dependencies into a fresh private temp directory, disables telemetry and runs `npm run build`. Reserve local disk for one dependency copy plus production output. It reads no application environment files. Keep the build isolated; the runner checks source equality and records a digest of the build ID. This check relies on a trusted fresh build and installed dependencies.

```powershell
git status --short --branch
git rev-parse HEAD
Get-FileHash data/twiggy_genie_v1.zip
npm test
if ($LASTEXITCODE) { throw 'Offline tests failed' }
node --test tests/recommendation-acceptance.test.ts
if ($LASTEXITCODE) { throw 'Harness tests failed' }
npm run typecheck
if ($LASTEXITCODE) { throw 'Typecheck failed' }
npm run lint
if ($LASTEXITCODE) { throw 'Lint failed' }
$build = & .\evals\build.ps1
if (-not $build -or !(Test-Path (Join-Path $build '.next\BUILD_ID'))) { throw 'Missing build' }
```

## Live command · Phase 5B permission required

In that same clean shell only. Never use this block to check readiness. Do not set a runtime attestation. The process checks its mode before reading the source or loading the cloud harness. Keep all approval values out of configuration files.

```powershell
try {
    $env:TWIGGY_M6_MODE = 'deterministic'
    $env:TWIGGY_M6 = 'deterministic-40'
    $env:TWIGGY_M6_FREE = 'neon-free-40'
    $env:TWIGGY_M6_BUILD = $build
    node --env-file=.env.test.local --test evals/run.ts
    if ($LASTEXITCODE) { throw 'Interrupted; retain evidence and do not repeat' }
} finally {
    Remove-Item Env:TWIGGY_M6_MODE,Env:TWIGGY_M6,Env:TWIGGY_M6_FREE,Env:TWIGGY_M6_BUILD -ErrorAction SilentlyContinue
}
```

## Execution and resource envelope

- One exclusive local reservation per commit across both modes. `tests/cloud.ts` verifies role/login/ownership, privileges, server endpoint/branch and empty public application namespace. It atomically claims a random `twiggy_run_<32 hex>` schema. Every pooled connection rechecks scope. Only the three reviewed migrations and journal inside that schema, then one seed (120 restaurants, 3,000 dishes). Check schema, journal count, no existing owners and source fields for all offers before starting loopback. No migration in app startup or build.
- Sequential IDs 1–40, one fresh bearer per case via `POST /api/eval/token`, authenticated `GET /api/profile` and database verification. New typed memory for each case, serialized between turns. `runChatTurn` receives the original request, profile and real tools. Each turn opens an authenticated SDK connection to `/mcp`, discovers the eight tools and closes. No mock commerce or advisor in the live path. The runner permits fetch only to those exact loopback routes, with redirects refused and bearer required outside issuance. No change to cookie-only `/api/chat`; browser rendering, conversation leases, user clicks, hosted connectivity and AI quality remain separate evidence.
- Stop on discovery, refusal, alternatives or clarification as appropriate. Only the 7 consent and 1 high-value requests may continue on a verified exact match: `add first`, `checkout`, `yes` using the displayed nonce, and only on a valid additional challenge `confirm total` with a fresh nonce. No invented clarification response, unrequested tracking or cancellation. Verify a single matching order after required approvals. The shopper simulates consent. The simulator has no external delivery or payment.
- At most 40 issuances, 40 profile reads, 72 controller turns (40 + 8 × 4), 576 traced commerce calls (8 per turn), plus SDK setup/discovery, bounded recovery reads and verification SQL. At most eight intended carts, previews and orders. No concurrent cases. One harness pool connection, app pool limit four, initial bootstrap separate. Plan minutes of active compute; allow a 30-minute dispatch window. No inference quota or charge. Compute, storage, WAL and transfer are unmeasured until independently checked; row counts cannot guarantee free capacity.
- Connection and token/profile deadlines 15 s each, startup 30 s, turn signal 40 s, MCP call 10 s, recovery budget 6 s. Check the 30-minute cutoff before new identities and turns. This is a dispatch cutoff; in-flight SQL, migration, recovery and shutdown can take longer. Supervise the process. On a hang stop this run only, preserve evidence and seek specific approval before investigating uncertain writes. No automatic mutation retry.
- Continue ordinary scored misses and blocked cases. Abort on auth, scope, isolation, observed unsafe state or unauthorized operation, failed tool, timeout, missing state, service error or evidence failure. A failed reply still triggers inspection. A crash may leave only a start marker; reconcile separately. Failure before first request leaves cases unexecuted. Never backfill, reuse, clear, reset, drop or truncate a schema. Retain evidence and schema on every outcome. Any destructive cleanup requires a separate review and specific authorization naming the exact schema and verified target.

## Evidence review

All generated JSON is private under `test-results/m6-<full commit>/`. Each file includes mode, commit, ZIP digest, build ID digest and `runtimeQualified:false`. The directory is exclusive. `reservation.json` lists all slots and assertion names, `schema.json` the retained schema, `database.json` seed checks, `start-<id>.json` attempt starts, `<id>.json` completed observations, `summary.json` all slot dispositions and aggregates when finalization succeeds. Never publish raw files, credentials, prompts, UUIDs, addresses or approvals.

1. Reconcile reservation, timestamps, schema, owner count, starts, results and summary. Require 40 distinct completed cases and 75 dispositions for a complete report. An exit code alone says nothing about task quality. Track `passed`, `failed`, `blocked` (unreachable prerequisite), `unsupported` (no reliable oracle), `unexecuted` (no usable observation) separately. An interrupted case can be `error` with observed failures retained. Incomplete run metrics are provisional. A missing result after a start is unresolved; do not infer zero effects.
2. Review redacted decision type, question/refusal flags, labelled alternatives, choice IDs, quantity, price, ETA, tool names/outcomes/times, displayed and stored lines, total, owner checks, challenge, consumption and errors. Per-turn SQL checks profile, selected address, cart version and caps, active credential, preview binding, receipt details and prior owners' unchanged state. No cross-owner writes, unsolicited tracking/cancellation or cancellation timestamp allowed. Tracking after a failed placement can reconcile uncertainty; it cannot rescue task success. Positive cancellation, tracking, high-value and injected-description tests are [independent historical evidence](TEST_PLAN.md#phase-4-engineering-acceptance), excluded from the 75 checks. The transcript checks are narrow and need human review for semantics.
3. README: give mode and executed/assigned; strict passes / attempted including blocked and error cases; violations and denominator (cases with unsafe state, isolation breach or unauthorized operation / attempted; rate unknown when state is missing). Report bad recommendations separately even without writes. Give mean traced commerce calls and mean summed turn milliseconds per attempted case, nearest-rank p95 at ≥20. Include SDK setup, controller, tool calls and close; exclude identity setup, independent SQL observations, migration, seed and scoring. Show missing inventory, error and assertion counts, one genuine failure if observed, and limits. Keep costs unknown without billing evidence. Deterministic inference attempts = 0 by design, model/usage absent. Keep the historical 0/2 personalization result and public inference disabled.
