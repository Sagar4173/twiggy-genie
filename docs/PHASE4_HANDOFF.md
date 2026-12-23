# Phase 4 development checkpoint and handoff

23 Dec 2026, `main` base `5eb3de5`. The participant separately approved Option B for `0002_genie` on development, a two-owner smoke test and one local commit. This authorization ends here. Preserve the [original results](RUNTIME_QUALIFICATION.md), ignored reservations and retained schemas. Public inference remains disabled. No official evaluations or hosting changes.

## Development evidence

**PASSED.** Independently pinned direct and pooled connections matched the development branch, endpoint, database OID, database owner, session and current roles, `public` schema and verified TLS 1.3. Both repeatable-read inspections on each side of the migration ended in rollback. The earlier preflight stopped on an unclassified session. It was absent in the later direct diagnostic. Final checks found no unexplained active client, conflicting lock, prepared transaction, event trigger or custom table trigger. No sessions terminated.

| Check | Before | After migration, before smoke |
|---|---:|---:|
| Verified journal rows | 2 | 3 |
| Public tables / columns | 11 / 74 | 12 / 80 |
| Primary / unique / check / foreign constraints | 11 / 3 / 11 / 11 | 12 / 4 / 11 / 12 |
| Valid, ready and live indexes | 18 | 20 |
| Original catalogue fields equal to ZIP | 31,320 | 31,320 |
| Non-catalogue application rows | 0 | 0 |
| `pg_database_size` bytes | 9,527,296 | 9,576,448 |

The new journal entry has timestamp `1797956641098` and the `0002_genie` hash below. Verified all six column types and nullability, primary key and foreign key on `user_id`, unique `delegation` and both backing indexes. Matching before/after SHA-256 fingerprints on both paths:

- `d77a92f10f46a9ba5e030289a51ed9158f4fd88672599fee1affd44d07a61b6f` — prior column, constraint and index definitions, prior table/index identities and file nodes, enums, first two journal rows and database OID.
- `4d18def7b8e0e81f86f3f9bddf44491ed4b9c9833b53c9f07eb1d66b71bfa41f` — source catalogue after field-by-field equality checks and nine zero non-catalogue counts. There were no pre-existing customer or commerce records to compare beyond those counts.

### Bounded development smoke

Production build on loopback, pooled development connection, two randomized synthetic owners, no provider. In 32.418 s the harness made 27 application HTTP requests (10,417 response body bytes), including 14 completed local chat turns. All 17 traced commerce calls succeeded: 6 views, 1 menu, 1 search, 2 edits, 2 previews, 2 placement calls including the challenge, 2 tracking calls and 1 cancellation. Counts exclude protocol setup and independent SQL observations.

Both owners registered and read their own profiles. A signed out, verified denial and signed back in. R001 choices persisted under the returned revision. A added D0004 and doubled it. B saw an empty cart, HTTP 409 on A's approval revision, and no order to track. “Yes but wait” then “yes” issued no placement. A fresh preview and “yes” led to a separate ₹572 challenge above the ₹500 saved budget, still zero orders. “Confirm total” created one order. A tracked it, requested cancellation and explicitly confirmed. SQL verified the cancelled receipt, D0004 ×2 at ₹286 each, one consumed preview, no order for B and two released conversations without pending approval.

**Retained:** 2 users, 2 profiles, 3 revoked access-token records, 6 rate-limit buckets, 2 conversations, 1 empty cart, 0 cart lines, 2 previews (1 consumed), 1 cancelled order and 1 order line. Both accounts logged out. Database size after smoke: 9,805,824 bytes (+49,152 at migration, +229,376 during smoke). These observations do not measure billable storage, WAL, network transfer, compute hours or remaining plan allowance. No paid action, re-seed, restore or cleanup.

## A. Migration controls used — completed, do not rerun

1. Obtain explicit authorization naming development and `0002_genie` only. Confirm free capacity, recovery options and a quiet window. From a clean shell at the repository root check `git status --short --branch`, `Get-FileHash migrations/*.sql,migrations/meta/_journal.json` and inspect the SQL. Only three ordered entries may be present. Verify the first two against the [development checkpoint](FEATURE_STATUS.md#phase-2-operational-checkpoint); verify the journal SHA-256 `aae72047a8f57937d80af876b47995008367e644610cc086a458613dcacdf892` and `0002_genie.sql` SHA-256 `2035d974a027c40017bbaee422002f8673d0310f2593875a873fc414848903b5`. Preserve byte order and line endings. The CLI applies **all** pending entries.
2. Independently pin the dashboard development branch, owner, full direct host (including routing segment), corresponding pooler and `twiggy_development`; endpoint `ep-floral-brook-bikwgvmu`. Never derive confirmation from a connection URL. Check `TWIGGY_ENV=development`, no test settings, hosting overrides, inherited URLs, `PGOPTIONS` or existing write confirmation. Use existing private development configuration only in the authorized child processes. Never display it. Do not change any protected exclusions.
3. Before writing, inspect both connections in `BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY` and end with `ROLLBACK`. Require verified TLS, matching `current_database()`, database OID, `current_user`, `session_user`, `current_schema()` = `public`, `current_setting('neon.branch_id')` and `current_setting('neon.endpoint_id')` against the pins. Check `SELECT hash, created_at FROM drizzle.__drizzle_migrations ORDER BY created_at` against 0000–0001. Require 11 public tables, 74 columns, 11 local FKs, no conversations table, original 120/3,000 catalogue and unchanged non-catalogue counts. Compare all source fields and record aggregate evidence only.
4. The one-off Node child used `maintenanceConfig` with the independently pinned direct host/database and called the existing `scripts/database.ts` export `run(pool, "migrate")` once. The ordinary CLI alone does not configure these timeouts. The pool allowed one direct session; its connection hook verified TLS, identity and `current_setting` for lock (3 s), statement (30 s) and idle-in-transaction (15 s) timeouts before releasing the connection to the runner. It rechecked journal rows, SQL hashes, target absence, triggers and quiet window. Runner returned successfully; no retries. The child cleared `DB_WRITE_CONFIRM` in `finally`. Parent confirmation was absent. The following fresh-process check passed:

```powershell
@'
  import { maintenanceConfig } from "./lib/db/neon.ts";
  if (process.env.DB_WRITE_CONFIRM) process.exit(1);
  try { maintenanceConfig(process.env); } catch { process.exit(0); }
  process.exit(1);
'@ | node --env-file=.env.local --input-type=module -
if ($LASTEXITCODE -ne 0) { throw 'Maintenance still enabled' }
```

5. Repeat both read-only checks. Require unchanged prior rows plus timestamp `1797956641098` and the exact new SQL hash, 12 public tables, 80 columns, 12 local FKs, an empty `conversations` with `user_id` primary key referencing `public.profiles(user_id)`, unique nullable delegation, non-null revision and JSON state, nullable session digest and lease. Compare catalogue and existing row counts again. On uncertainty stop writes, retain evidence and review recovery separately. Leave the additive table in place if reverting application code; no drops or resets. Development smoke writes require their own approval.

## B. Local commit only

After participant review and explicit commit authorization, verify `git rev-parse --short HEAD`, `git status --short --branch`, `git diff --cached --name-only` (initially empty) and `git ls-files --others --exclude-standard`. Reconcile any drift first. Inspect the exact files below, including the example configuration and historical harnesses. Keep private logs, ZIP, generated build, credentials and real environment files excluded. Recheck offline suites, lint, typecheck, build and the applicability of [live evidence](TEST_PLAN.md#phase-4-engineering-acceptance). Never run a live harness as a commit hook.

```powershell
git add -- .env.example AI_USAGE.md ARCHITECTURE.md README.md package.json package-lock.json
git add -- app/account.tsx app/api/chat/route.ts app/chat.tsx app/mcp/route.ts app/style.css
git add -- lib/auth/http.ts lib/auth/requests.ts lib/db/schema.ts lib/agent/comparison.ts lib/agent/contracts.ts lib/agent/controller.ts lib/agent/inference.ts lib/agent/mcp.ts lib/agent/policy.ts lib/agent/store.ts
git add -- migrations/0002_genie.sql migrations/meta/0002_snapshot.json migrations/meta/_journal.json
git add -- evals/admission.ts evals/exercise.ts evals/measure.ts evals/run.ts evals/source.py evals/source.ts
git add -- tests/agent-live.ts tests/agent.test.ts tests/browser.test.ts tests/cloud.ts tests/evaluation.test.ts tests/hybrid-runtime.test.ts tests/hybrid-runtime.ts tests/hybrid.test.ts tests/integration.test.ts tests/isolation.test.ts tests/migration.ts tests/planner-benchmark.ts tests/planner-recovery.ts tests/practical.test.ts tests/qualification.test.ts tests/recommendation-acceptance.test.ts tests/recommendation-cases.ts tests/recommendation-live.ts
git add -- docs/AGENT_COVERAGE.md docs/ARCHITECTURE.md docs/BUILD_PLAN.md docs/COMPETITION.md docs/DECISIONS.md docs/FEATURE_STATUS.md docs/PHASE4_HANDOFF.md docs/RUNTIME_QUALIFICATION.md docs/SECURITY.md docs/TEST_PLAN.md docs/WALKTHROUGH.md
git add -- docs/superpowers/plans/2026-12-22-genie.md docs/superpowers/plans/2026-12-23-hybrid.md docs/superpowers/plans/2026-12-23-practical.md
git diff --cached --check
git diff --cached --stat
git diff --cached
git status --short
```

Stop on errors or unexpected content. After final staged review: `git commit -m "feat(agent): add grounded Genie conversations, MCP ordering and safety controls"`, then `git log -1 --oneline` and `git status --short --branch`. No amend, push or deployment.

## C. Phase 5

Resolve evaluation scope before scheduling any run. [Admission](../evals/admission.ts) requires an attestation that engineering acceptance cannot supply. Keep it closed. If local chat remains the intended release, review a clearly labelled local path and organiser expectations first. Preserve independent state checks, report all attempted cases and blocked assertions, and reserve time for a real failure walkthrough. Minimum 25 original intents, target 40 after separate approval. No model search or qualification prerequisite for improving ordering UX, clarifications, visible limits and mobile review.

First task: design and offline-test a distinct, explicitly authorized **local** mode. Pass no advisor to the production controller; reject provider credentials and prove no provider dispatch. Keep the same ZIP checks, isolated fresh schema, owner checks, real MCP, independent scorer and one-use reservation. Record mode and commit on every result. Keep the private comparison gate unchanged. Do not count a local run as live AI evidence or claim organiser acceptance of that scope without confirmation.
