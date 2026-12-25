# Phase 5F · Consolidated acceptance and release preparation

**Status: consolidated acceptance PASSED on 25 Dec 2026. Release candidate prepared locally; nothing published or deployed.** Public inference stayed off in code and in every command (`GENIE_INFERENCE=off` forced by the live harness). Zero provider requests, paid actions, pushes, deployments, database resets or external account changes at this checkpoint. ₹0 additional spending preserved. **Follow-up 25 Dec:** the separate private six-case trade-off qualification later passed 6/6 for synthetic preference interpretation, consuming that authorization; see [evidence](RUNTIME_QUALIFICATION.md#private-trade-off-qualification--25-dec-2026). Public inference remains disabled; signed-in model integration and hosting remain unverified.

Reviewed tree: HEAD `5719a9c` plus the 43 uncommitted entries from Phase 5E A–E (23 modified, 20 untracked), subsequently committed locally as the Phase 5F release candidate. Environment: Windows, Node v26.14.0, Python 3.12.10, Next.js 16.5.3, installed Chrome, PostgreSQL 19.0 on the pinned Neon Free testing branch. Commands ran in a clean PowerShell shell without inherited `TWIGGY_ENV`, `VERCEL_*`, `TWIGGY_TEST_RUN`, `PGOPTIONS`, `DB_WRITE_CONFIRM`, `DATABASE_URL` or `TEST_DATABASE_URL`.

No release-blocking code defect was found during consolidated review, so no product code was changed in Phase 5F. Documentation was updated with observed results and deployment preparation.

## 1. Offline gate (executed)

| Command | Observed |
|---|---|
| `npm test` | 158/158 passed, 0 failed, 0 skipped (15 test files). |
| `node --test tests/recommendation-acceptance.test.ts` | 2/2 passed (reservation and scoring only). |
| 840 restaurant-name variants (inline check in §1 below) | 840/840 passed. |
| `python scripts/audit_dataset.py` | 120 restaurants, 3,000 dishes, 40 intents; ZIP SHA-256 `c05d33d4d9099778d618b759b38c6c995690047e83b50cb12ba56ad35ce5c68f`; matches the recorded audit. |
| `npm run lint` | Passed, zero warnings. |
| `npm run typecheck` | Passed, exit 0. |
| `git -c core.safecrlf=false diff --check` | Passed. |
| `.\evals\build.ps1` | Credential-free isolated production build, 17/17 pages, output in a temporary `twiggy-build-*` copy. |
| `node tests/shell.browser.ts "<isolated-build>"` | Passed: mocked Chrome ordering, preferences, voice controls, keyboard and responsive captures. 26 private captures in ignored `test-results/phase5e-shell/`. |
| `npm run build` (project root) | Production build, 17/17 pages. Required because the isolated copy does not populate `.next`. No database connection, migration or seed during build. |

The frozen private acceptance digest recomputed to `68078f1e40e0bd6da6c8dd95ab85f7e29934a342857e9b5e267b477997b5433c`, unchanged. The standalone trade-off runner was not executed and no provider request was made.

The original commands remain:

```powershell
npm test
node --test tests/recommendation-acceptance.test.ts
python scripts/audit_dataset.py
npm run lint
npm run typecheck
git -c core.safecrlf=false diff --check
.\evals\build.ps1
node tests/shell.browser.ts "<isolated-directory-printed-by-build>"
npm run build
```

The 840-name check:

```powershell
python scripts/catalogue.py | node --input-type=module -e "import {ground} from './lib/agent/policy.ts';import assert from 'node:assert/strict';let data='',n=0;for await(const chunk of process.stdin)data+=chunk;for(const {name} of JSON.parse(data).restaurants)for(const s of ['','mild veg','spice level 4','under 300','no spice','no soy','without mustard']){const expected=ground('show me food '+s);expected.preferences.restaurant=name.toLowerCase();assert.deepEqual(ground('show me food from '+name+' '+s),expected);n++}assert.equal(n,840);console.log(n,'passed')"
```

Mocked HTTP and speech checks are independent of the live run and cannot qualify physical devices.

## 2. One authorized Neon Free run (executed once)

The testing configuration was validated offline before connecting: `TWIGGY_ENV=test`, limited role `twiggy_test` on `twiggy_testing`, certificate-verified direct TLS (`sslmode=verify-full`), endpoint `ep-polished-truth-bi0c2sx7`, branch `br-long-field-bitzyplt`, confirmation matching the direct host/database, and all three distinct protected endpoint exclusions (`ep-floral-brook-bikwgvmu`, `ep-holy-field-bix9jeoo`, `ep-orange-meadow-biq5a8lx`). No development, preview or production endpoint was contacted.

`npm run test:cloud` ran once from the reviewed project root and passed **32/32 in 325.246 s**, zero skipped or cancelled:

| Suite | Tests | Result |
|---|---:|---|
| Foundation (repeat scoped migrations/seed, ZIP and FK equality, token issuance, invalid/denied bearers, concurrent owners, revocation/rollback, web signup/login/logout, CSRF, profile isolation, five-token smoke and shared request cap, malformed credentials, simulated HTTPS origin) | 7 | PASSED |
| REST commerce (discovery, mutations, cart limits/version conflict/clear, tightened constraints, blocked-cart removal, owner isolation, concurrent placement, high-value second approval, expiry/price/allergen/profile changes, rollback, untrusted descriptions) | 10 | PASSED |
| Authenticated external MCP (real client 2.6.0 both protocol versions, bearer-only transport, expiry/revocation/cap, malformed frames/origins/headers, discovery, injection exclusion, safety filters, edits, stale approvals, ownership/race/tracking/cancellation across versions, high-value binding, failed-insert rollback) | 8 | PASSED |
| Signed-in Genie chat (real menu/cart parity/rejection/race/tracking/cancellation, above ₹2,000 and saved-budget two-step consent, foreign/expired/logged-out denial, multi-turn restrictions/injection/alternatives/unknown allergy, reload shortlist isolation, constrained Hinglish selection and stale-approval blocking) | 6 | PASSED |
| Chrome (keyboard focus, signup, profile edit/save/reload, logout/reload/login, phone layout, closed menu, add, cart, preview, two-step amount approval, order placement, tracking, simulated profile failure alert) | 1 | PASSED |

Claimed schema: **`twiggy_run_cb8d96b89e3de6f61c97d5f40248cada`**, intentionally retained. Each seed pass loaded 120 restaurants and 3,000 dishes. The five-distinct-token checker passed. No retry, reuse, cleanup, reset or drop occurred.

Private evidence inspected locally in ignored `test-results/twiggy_run_cb8d96b89e3de6f61c97d5f40248cada/`:

- `desktop.png`, `mobile.png`, `chat-review.png`, `chat-phone.png`: reviewed signup desktop, login mobile, ₹286 order review with a ₹35.35 excess over the ₹250.75 saved budget requiring the separate amount step, and the 375 px phone review.
- `turns.jsonl`: sanitized trace with 52 completed local chat turns and 86 tool calls across all eight tools (40 `view_cart`, 14 `search_restaurants`, 11 `add_to_cart`, 9 `preview_order`, 5 `place_order`, 4 `get_menu`, 2 `track_order`, 1 `cancel_order`); two expected refusals on expired/over-limit paths. No raw text, email, token, address, confirmation reference or nonce is stored.
- Integration assertions verified authenticated signup/profile persistence, evaluator token issuance, genuine external client initialization and all eight MCP tools, missing/foreign/expired bearer rejection, cross-owner cart/order/preview isolation, stale/duplicate approval rejection, transactional placement, timeline and cancellation. Signed-in chat used delegated MCP and private confirmation IDs were absent from public responses.

## 3. Product acceptance coverage

| Workflow | Observed evidence | Still UNVERIFIED |
|---|---|---|
| Desktop and phone | Live Chrome at 1280×860 and 375×812: keyboard focus-visible, signup with Jain diet and peanut/fish allergies, Preferences edit (Mumbai, ₹250.75), save, reload persistence, logout/reload/login persistence, cleared allergens after login, phone overflow check, simulated profile network alert. Mocked shell covers Escape discard/focus return and optional allergen removal. HTTP/SQL tests verify a second shopper sees no state. | Real phone virtual keyboard, physical device ergonomics, live visual check with a second browser account. |
| Mixed conversation | Live Hinglish test: `Mujhe teekha veg khana chahiye ₹300 ke andar, bina moongphali, within 30 minutes` returned only eligible offers within price/ETA/spice/peanut limits; original ID cart parity; allergy follow-up blocked a stale checkout (HTTP 409); saved limits persisted. Offline checks cover the exact `Mujhe do plate veg dosa chahiye, mirchi kam, 600 rupaye tak, 35 min mein` and `bina peanut aur doodh` phrases, unknown exclusions blocking checkout and 840 name variants. | Live UI entry of the exact two example sentences; unfamiliar Hinglish/Devanagari and full Hindi remain outside deterministic scope. |
| Options and memory | Live: signed-in revision and shortlist survive reload and are isolated from a second shopper; mutable restrictions invalidate stale approvals. Offline/mocked Chrome: compare IDs beside price/time, reverse priority, edit quantities, reload, refresh options, mobile sheet, delivered-line recheck with no automatic cart mutation, and chat never edits saved Preferences. | Live browser-driven comparison priority reversal, Refresh options and delivered-line recheck; those paths use mocks/offline controller tests. |
| Consent | Live HTTP/MCP/chat/DB tests: quote vs cart, ordinary consent, saved-budget challenge, above ₹2,000 separate challenge bound to the exact amount, expiry, stale tab/revision, duplicate/replay, ten concurrent placements yielding one order, foreign/logged-out/declined paths. Live Chrome exercised the two-step ₹286 over-budget approval. | Physical double-click on a real touchscreen (duplicate clicks are covered by mocked Chrome and concurrent live HTTP). |
| Recovery | Offline/mocked Chrome: interrupted placement after dispatch, failed order lookup locking controls, reload during review hiding old approval, reconciliation with no repeat mutation. Live tests cover transactional rollback, expiry/stale approvals and retry safety at HTTP/SQL level. | Live browser network interruption during placement; remains mocked/offline evidence. |
| Tracking | Live HTTP/MCP/chat/tracking and cancellation across protocol versions, owner isolation, preparation cutoff, terminal state, cancellation timestamp. Mocked Chrome covers timeline transitions, decline then confirm, rejection after preparation. Live Chrome clicked Track order after placement. | Browser-side cancellation flow live (covered over HTTP and mocks). |
| Accessibility | Automated keyboard Tab focus-visible, native dialogs, Escape/focus return, labels/roles/live status, 375/1280 overflow checks, long fixture names, consent controls clear of cart bar in inspected captures. | Screen-reader task acceptance, 200% zoom, real virtual keyboard, and a full WCAG audit were not performed. |
| Voice | Mocked Chrome passed: missing/downloadable/remote-only capabilities, permission denial, Stop, Cancel/timeout, stale callbacks, edited final transcript, explicit Send, local-only summary playback, suppression during approval. | Physical microphone, real speech recognition accuracy, device audio playback, screen-reader interaction and local language-pack availability. Real speech remains unverified for bonus credit. |

No claim is made for physical devices, real microphone, speech recognition, audio output or screen readers.

## 4. Release decision

Consolidated offline and loopback-Neon engineering acceptance passed. No release-blocking defect required a product change. The local release-candidate commit uses `feat(product): deliver polished Genie ordering experience and conversational features` and excludes private environment files, credentials, the private ZIP, screenshots, `test-results/` and build artifacts.

**Remaining blockers before public release (all UNVERIFIED):**

- No deployment or publication. Hosted HTTPS ingress, canonical `APP_URL` cookie/origin behavior, cold wake, pooling under hosting limits, streaming through the host and public `/mcp` reachability are untested.
- Free-tier eligibility and capacity (Vercel Hobby and Neon Free) must be independently checked in the participant's dashboards before deployment; aggregate usage of retained schemas is unmeasured here.
- Authenticated external MCP and product smoke checks on the public host have not run.
- Real speech/device/screen-reader acceptance remains unverified; full accessibility audit remains incomplete.
- Public inference remains disabled and the historical M4 personalization gate remains FAILED (0/2 improved choices). At this checkpoint the frozen private trade-off campaign was unscored; its separately authorized 25 Dec run later passed 6/6 for synthetic preference interpretation only and consumed that authorization ([results](RUNTIME_QUALIFICATION.md#private-trade-off-qualification--25-dec-2026)). No public provider call or signed-in model integration is authorized.
- Organiser acceptance of the deterministic 40-scenario evidence remains unverified. `npm run test:cloud` must never be run against a deployed target.

## 5. Deployment preparation (not authorized, not executed)

The original preparation summary follows. Use the [updated launch checklist](LAUNCH.md) and [deployment procedure](DEPLOYMENT.md#phase-5f-release-candidate-preparation) after separate approvals. Verify production migration state by inspecting the journal, without a repeat write.

1. **Eligibility and architecture.** Keep the existing single Next.js 16.5.3 app on Node 26.x, Neon Free PostgreSQL and real Streamable HTTP `/mcp` using `@modelcontextprotocol/server` and `@modelcontextprotocol/client` 2.6.0. Verify Vercel Hobby and Neon Free current eligibility, capacity and runtime support, no paid plan, auto-upgrade or added service. Use independent Neon branches, endpoints, databases and runtime roles for preview and production; never give preview production access. Keep the app's production build as `npm ci --ignore-scripts` and `npm run build`; no migration, seed or database connection at build or startup.
2. **Required environment variables by name.** Server-only in the hosting dashboard, scoped by environment: `TWIGGY_ENV` (`preview` or `production`), `DATABASE_URL` (pooled, `sslmode=verify-full`, database `twiggy_preview` or `twiggy_production`), `AUTH_SECRET` (independent 64-hex secret per scope) and `APP_URL` (exact canonical HTTPS origin, no trailing slash). Keep platform-provided `VERCEL_ENV` and `VERCEL_URL`; `TWIGGY_ENV` must match `VERCEL_ENV`. Do not set `DATABASE_DIRECT_URL`, `DB_WRITE_CONFIRM`, `PGOPTIONS`, any `TEST_*` or `TWIGGY_TEST_RUN`, any `NEXT_PUBLIC_*` secret, or provider keys; keep public inference off (`GENIE_INFERENCE=off`, no provider credentials). `.env.local`, `.env.test.local` and `.env.genie.local` are ignored and must never be committed or uploaded.
3. **Production migration and seeding (manual, outside deployment).** From a trusted machine with the audited private ZIP and a clean shell, verify the reviewer-approved SQL and intended Neon target. Process-only set `TWIGGY_ENV=production`, pooled `DATABASE_URL`, direct `DATABASE_DIRECT_URL` for the same endpoint/database, and `DB_WRITE_CONFIRM` equal to the direct hostname/database (no scheme, password, port or query), with no Vercel variables. Run `node scripts/database.ts migrate` once, then `node scripts/database.ts seed` once, using an owner role; verify repeat migration leaves the journal unchanged and the seed matches 120 restaurants / 3,000 dishes. Remove maintenance variables afterward and confirm a fresh process refuses maintenance. Never put these values in Vercel or a build step.
4. **Public HTTPS verification (after separately authorized deployment).** Record deployment URL and commit; verify TLS/canonical origin, signup/login/logout cookie flags, profile persistence, `POST /api/eval/token` without login, signed-in chat streaming and explicit consent, two synthetic owners isolated, no redirect/cache on `/mcp`, cold wake and phone/desktop layout. Test all eight MCP tools from an external authenticated client over HTTPS using SDK 2.6.0 in both protocol modes; verify missing/foreign/expired bearer and wrong Origin rejection. Do not run `npm run test:cloud` or any test-suite credentials against the deployment.
5. **Rollback.** Before deploying, record the current production deployment ID/URL and prior commit. Roll back by promoting the previous Vercel deployment (or redeploying the prior commit) and confirm health and auth. Migrations `0000`–`0002` are additive; no automatic down-migration, reset, drop, truncation or reseed. Stop writes/checkout traffic during rollback, preserve logs and data, and investigate before re-deploying. If a schema-compatible rollback suffices, do not touch the database.

## 6. Final 40-scenario release regression authorization (consumed)

**Closed 25 Dec 2026.** [Release comparison and retained evidence](RELEASE.md) · [All 75 dispositions](../evals/reports/release.json). One complete run from clean `1f3a930` passed the engineering and safety gates. The participant explicitly accepted the earlier bounded Neon Free policy with aggregate capacity unverified and separately authorized a local evidence commit. The original proposed wording below is historical. No new authorization, repeat, cleanup or deployment.

This is a separate, single-use authorization for the deterministic 40-scenario regression after any accepted post-acceptance changes and after the release candidate is clean. It does not authorize deployment, hosted testing, inference, cleanup or another `npm run test:cloud` run. Execute only after independent confirmation of Neon Free headroom and the existing testing pins. One reservation per commit; verify `test-results/m6-<full-release-head>` does not already exist.

> I authorize one deterministic Phase 5F final release regression of all 40 original v1 scenarios from the reviewed clean release HEAD under `docs/PHASE5F.md` and `docs/PHASE5C.md`. I confirm sufficient Neon Free compute, storage and transfer headroom, no paid path, the independent testing host/branch pins and all three protected endpoint exclusions. Recheck `npm test`, `node --test tests/recommendation-acceptance.test.ts`, lint, typecheck, isolated credential-free build and source hashes. Use only `twiggy_test` on `twiggy_testing`, one fresh retained schema with scoped migrations `0000`–`0002`, journal and original seed, authenticated loopback HTTP/MCP and read-only SQL evidence. Run `evals/run.ts` once in deterministic mode (`TWIGGY_M6_MODE=deterministic`, `TWIGGY_M6=deterministic-40`, `TWIGGY_M6_FREE=neon-free-40`) with IDs 1–40 in source order, up to 40 fresh identities, 72 turns, 576 commerce calls, eight intended orders and a 30-minute dispatch cutoff. Preserve the schema and private evidence even on interruption. Report all 40 task outcomes and 75 assertions, redacted evidence, timings and limitations; stop on any safety, scope, isolation, quota, service or capacity uncertainty. No retries, inference, provider configuration, cleanup, other databases, deployment, commit or push. ₹0 additional spending.

Procedure after that separate approval only: confirm the clean 40-character HEAD and absent reservation; build with `.\evals\build.ps1`; in a fresh clean shell set the three variables plus `$env:TWIGGY_M6_BUILD=$build`, run `node --env-file=.env.test.local --test evals/run.ts` once, and stop on nonzero exit while preserving evidence. Review the resulting redacted report independently; never merge targeted observations into the 40-case score and never retry on a fresh copy.
