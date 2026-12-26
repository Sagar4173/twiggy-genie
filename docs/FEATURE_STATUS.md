# Feature status

**Phase 6I · 27 Dec 2026 — [production SQL quota verification passed](AI_ACTIVATION.md#live-quota-verification-closed).** The participant completed the one-time run and confirmed all seven Groq dashboard prerequisites. No separate account inspection. Publication and narrow hosted checks authorized for the reviewed `1730849` application with inference and benchmarks off. Provider activation requires separate authorization.

**Phase 6H · 27 Dec 2026 — [local release prepared](TEST_PLAN.md#phase-6h).** [Next deployment](DEPLOYMENT.md#compact-hosted-comparison): one Singapore region, root-page anti-framing and site-wide `nosniff`, with inference and benchmarking off. Public release remains `39f970a` in `iad1`. The private verifier passed scripted checks only. Production quota verification, publication, deployment, hosted checks and AI activation remain separate decisions.

**Phase 6G · 27 Dec 2026 — [AI activation on hold](AI_ACTIVATION.md).** Local response identity and single-use consent checks passed offline. The participant confirmed deployed `39f970a`, Node 26.x, Next.js 16.5.3 and Vercel Hobby in `iad1`. The independent high-value browser check passed 9/9, including decline without placement. See [dashboard warnings and region assessment](HOSTED_ACCEPTANCE.md). Live SQL quota concurrency, account controls and hosted AI remain unverified.

**Phase 6F · 27 Dec 2026 — [hosted production](https://twiggygenie-food.vercel.app).** [HTTPS acceptance evidence](HOSTED_ACCEPTANCE.md): registration, profile persistence, session lifecycle, two-shopper isolation, English and Hinglish chat, incremental streaming, preview, separate amount approval, simulated placement, tracking and cancellation passed. The external SDK negotiated both protocol versions and exercised all eight tools: 17 valid results and 16 expected refusals. Inference remains off. These checks complement the historical evaluations below; hidden tasks and organiser acceptance remain unverified.

**Phase 6E · 27 Dec 2026 — production database verified.** At release `f960657`, the participant verified three migrations and journal entries, restricted grants, four catalogue row-level security policies, an exact match to the source for 120 restaurants and 3,000 dishes, and empty shopper tables. The dedicated `twiggy_runtime` login authenticated through the production pool. The identity and row-level security checks passed, both catalogue row locks succeeded, and the transaction rolled back before disconnect. The runtime remains enabled. Infrastructure recovery is closed.

Public inference and benchmarks remain off. [Launch steps](LAUNCH.md) · [Publication scope](DATASET_AUDIT.md#publication-scope).

**Phase 6D · 27 Dec 2026 — private shopper campaign closed, incomplete.** An earlier participant run verified two restricted connections, catalogue locks and 22 expected denials before a managed-role probe returned `XX000`. A separate role completed setup but its first restricted connection returned `28P01` twice, including after the continuation verified the retained schema, privileges, journal, 120 restaurants and 3,000 dishes. No restricted shopper registration occurred. Both testing roles ended NOLOGIN with zero sessions; grants persist. [Release decision](DECISIONS.md).

**Phase 6B · 25 Dec 2026.** At review, the existing public repository was empty and publication awaited disclosure approval. The participant verified Vercel Hobby, no project import, and the existing Neon Free production resources. Hosted capabilities were unverified at this checkpoint. Testing results below refer to their stated environments. [Publication and launch checks](LAUNCH.md).

25 Dec 2026 · **Phase 6A prepared offline; public inference disabled.** Signed-in shoppers can opt into one minimized preference comparison only after [separate Production activation](DEPLOYMENT.md#5-optional-production-activation). No new migration. `npm test` 179/179 (172 existing + 7 new), `node --test tests/recommendation-acceptance.test.ts` 2/2, `npm run lint`, `npm run typecheck`, `.\evals\build.ps1` 17/17 and `node tests/shell.browser.ts "<isolated-build>"` passed. Reviewed mocked keyboard opt-in and local fallback at 375 and 1280 px. Static browser JS contained no Groq key setting, endpoint, activation value, interpreter tool name or private hook. SQL concurrency used Drizzle with a mocked pg transport and simulated locks. **UNVERIFIED:** live concurrent SQL, hosted HTTPS/MCP, provider service, processing rights, billing eligibility, capacity and [competition checks](LAUNCH.md). No campaign repeated.

25 Dec 2026: **[Private signed-in integration PASSED](RUNTIME_QUALIFICATION.md#signed-in-model-integration--25-dec-2026)** for the English and Hinglish workflows on isolated Neon testing. Two Groq priority decisions, 33 authenticated MCP calls, no inference on refusal and one authorized, subsequently cancelled order per account. Authorization consumed. Public inference remains disabled and hosted use unverified. The separate synthetic screen, all 28 historical attempts and the failed 0/2 personalization result are preserved. [Phase 5F consolidated acceptance](PHASE5F.md) **PASSED** offline and on one isolated Neon Free loopback run (32/32). Release candidate prepared locally; not published or deployed. See [Phase 5E handoff](PHASE5E.md), [setup](../README.md), [audit](DATASET_AUDIT.md), [decisions](DECISIONS.md) and [Phase 5C comparison](PHASE5C.md).

| Requirement | Status | Evidence |
|---|---|---|
| M1 Authentication and profiles | PASSED in testing | Registration, login, logout, profile persistence, owner-scoped carts, previews and orders. |
| Catalogue foundation | PASSED | Development import rechecked; testing schemas verified repeat seed, source equality, invalid FK and price rejection. |
| M2 Commerce API and simulator | PASSED in testing | Authenticated REST discovery, edits, ETA, placement, tracking and cancellation on Neon |
| M3 Real remote MCP | PASSED on loopback; public endpoint UNVERIFIED | `/mcp`, SDK 2.6.0 both protocol modes, all eight tools with fresh bearers in 32/32 Phase 5F run; historical Inspector CLI 2.20.0 discovery and menu |
| M4 Genie agent | Engineering PASSED; historical personalization FAILED (0/2); private trade-off PASSED (6/6 synthetic, 2/2 signed-in) | [Two valid occasion comparisons, zero improved picks](RUNTIME_QUALIFICATION.md#bounded-recommendation-acceptance--23-dec-2026); [six synthetic priority decisions](RUNTIME_QUALIFICATION.md#private-trade-off-qualification--25-dec-2026); [signed-in commerce and consent](RUNTIME_QUALIFICATION.md#signed-in-model-integration--25-dec-2026). Public inference off. |
| M5 Guardrails | PASSED in tested flows | User-action nonce, second approval, version and ownership checks. Novel language and public ingress remain risks. |
| M6 Evals | Deterministic release regression complete; organiser acceptance UNVERIFIED | [40/40 executed](RELEASE.md), 33/40 strict passes, 67/75 assertion passes. Same outcomes as Phase 5C. No live AI claim. |
| G1 Streaming and trace | Loopback tested; hosted delivery UNVERIFIED | NDJSON tool progress and final structured reply, latest redacted trace; no hidden reasoning or token streaming |
| G2 Preference memory | Partial | Explicit saved profile, temporary filters and customer-initiated lookup from the latest receipt if delivered. No inferred taste profile. |
| G3 Live tracking | Manual tracking tested; server push UNIMPLEMENTED | Refresh the timeline to read status. No order SSE or WebSocket stream. |
| Bonus Hinglish | Offline and loopback tested | Bounded bilingual input, mixed requests, exclusions, priority reversals, edits and checkout; constrained live Hinglish selection passed in Phase 5F. English replies. |
| Bonus time/context suggestions | UNIMPLEMENTED | — |
| Bonus speech input/output | Mocked Chrome passed | Local-capability gate, editable transcript and localized summaries. Physical device, real recognition and speech quality unverified. |
| Bonus group ordering | UNIMPLEMENTED | — |
| Public repo and deployment | UNVERIFIED | Release candidate committed locally; no publication, account change or deployment performed. Procedure in [deployment](DEPLOYMENT.md). |

### Earlier synthetic trade-off checkpoint — 25 Dec (before signed-in acceptance)

**PASSED for synthetic preference interpretation only; authorization consumed.** Six Groq `openai/gpt-oss-120b` requests completed (6/6 HTTP 200, model matched), six accepted decisions correct, all three opposing pairs reversed and cases 2, 4 and 6 improved on the stronger deterministic baseline. 1,398 input + 426 output = 1,824 tokens, mean 642.06 ms. All 12 projected catalogue rows and rendered comparisons independently audited; zero hard-constraint losses and zero observed unauthorized actions. Source freeze `68078f1e40e0bd6da6c8dd95ab85f7e29934a342857e9b5e267b477997b5433c` and 26-file evidence hash `2cab63e6…` matched. No database, retries, probes, fallback, public activation, commit, push or deployment; ₹0 additional spending under confirmed Free controls. Exact remaining capacity and post-run billing unverified. **UNVERIFIED:** signed-in model integration, real filtering/allergy/order enforcement with inference, generalization beyond six prompts and hosted operation. [Full evidence and separate integration proposal](RUNTIME_QUALIFICATION.md#private-trade-off-qualification--25-dec-2026).

### Phase 5F consolidated acceptance — 25 Dec

**PASSED offline:** 158/158 tests, separate recommendation harness 2/2, 840/840 restaurant-name variants, dataset audit and ZIP SHA-256 unchanged, lint, typecheck, `git diff --check`, credential-free isolated production build (17/17), project-root build (17/17) and mocked Chrome shell with 26 reviewed captures. Frozen private trade-off digest `68078f1e…` unchanged; zero provider requests at that checkpoint (the separate run recorded above occurred afterward).

**PASSED live once on loopback Neon testing:** `npm run test:cloud` 32/32 in 325.246 s (7 foundation, 10 REST commerce, 8 authenticated external MCP, 6 signed-in Genie chat, 1 Chrome), zero skipped or failed. Schema `twiggy_run_cb8d96b89e3de6f61c97d5f40248cada` retained; no retry, reset, reuse or cleanup. Two seed passes (120/3,000) and five-token checker passed. Reviewed four private captures and sanitized `turns.jsonl` (52 local turns, 86 tool calls across all eight tools; no confirmation IDs or raw shopper data). Verified authenticated signup/profile persistence, evaluator token issuance, external SDK 2.6.0 initialization in both protocol modes, all eight tools, missing/foreign/expired bearer denial, owner isolation, stale/duplicate approvals, transactional placement, tracking and cancellation.

**UNVERIFIED:** hosted HTTPS, public `/mcp`, cold wake, free-tier aggregate capacity, live browser interruption/cancel/recheck paths, physical microphone/speech, real devices, screen readers, 200% zoom and full accessibility audit. Organiser acceptance unverified. See [Phase 5F](PHASE5F.md) for the workflow matrix and [launch checklist](LAUNCH.md) for participant actions. The separate [release regression](RELEASE.md) authorization is consumed.

### Phase 5E Stage E — 25 Dec

**PASSED offline:** 158/158 including the original 149, separate harness 2/2, 840/840 restaurant variants, lint, typecheck, isolated production build 17/17 and mocked Chrome. Reviewed desktop/mobile captures from a 26-image set. Profile save/reload, delivered dish recheck, microphone denial, missing local support, late transcript discard, review, synthetic playback and consent controls used mocks. **UNVERIFIED:** current live database, authenticated MCP, devices, screen readers and hosting. Frozen digest unchanged; zero inference calls.

### Phase 5E C–D — 25 Dec

**PASSED offline:** 149/149 including five continuity and recovery tests, 2/2 separate harness checks, 840 restaurant variants, lint and typecheck. Mocked Chrome covered the fixed phone cart, comparisons, quantity edits, reload, consent, expiry, interrupted placement recovery, tracking and cancellation. **UNVERIFIED:** live authenticated product flows. The conditional AI run was skipped because account controls and available capacity could not be confirmed. No provider calls. E–F deferred.

### Phase 5E A–B — 25 Dec (historical)

**PASSED shell:** credential-free production build (17/17) and mocked Chrome checks. Reviewed ten captures across 320–1440 px, including sign-in, the Preferences dialog, duplicate dish names with distinct IDs and a populated receipt. Keyboard opening, Escape, focus restoration and discard of unsaved edits passed. On phones the receipt follows the conversation and may require scrolling.

**PASSED offline:** 144/144 (134 existing + 10 trade-off checks), 2/2 historical harness checks, 840 restaurant-name variants, lint and typecheck. “Help me choose” compares verified offers locally. The six synthetic requests produce two matching picks from the original shortlist leaders and three direct matches plus three clarification questions with local rules. A scripted perfect response verifies the scorer only. **UNVERIFIED:** new live model usefulness, shared SQL throttling, database-backed browser flows and public hosting. Prior AI failures still stand. Stages C–F remain deferred.

### Phase 5C — 24 Dec

**PASSED** [offline](TEST_PLAN.md#phase-5c-offline-verification) and [both live engineering gates](PHASE5C.md). Targeted 13/13, full 40/40. Case 6 now searches and offers verified alternatives. Seven task blocks and eight blocked assertions remain. Zero observed unauthorized effects. No browser, hosted or AI retest.

### Phase 5B — 23 Dec

Local Phase 5A commit `c0b72f920bc934c32aa7fbf0b2364546cf116e29`. Fresh offline 121/121 + 2/2, lint, typecheck, isolated build and guarded live driver passed. The [baseline](../evals/reports/phase5b.json) records 33 passes, 6 blocked, 1 failure (case 6), 9 blocked assertions, zero unsafe effects and 4 approved simulated orders. One testing schema retained. The participant authorized bounded Free-only execution with aggregate headroom unknown. No retries, inference or deployment. Public inference remains off; 28 historical attempts and 0/2 personalization retained.

**Handoff:** preserve the exclusive reservation. [Phase 5C recommendations](PHASE5B_RESULTS.md#failure-analysis-and-phase-5c-priorities) address the restaurant-name parsing collision first. No correction or regression campaign authorized here.

### Phase 5A — 23 Dec

Base `bfe75b8`. **PASSED offline:** `npm test` 121/121 including `node --test tests/evaluation.test.ts` 25/25, separate `node --test tests/recommendation-acceptance.test.ts` 2/2, `npm run typecheck`, `npm run lint`, credential-free `npm run build` via `evals/build.ps1` (17/17 generation steps), both Phase 5B PowerShell blocks parsed, original ZIP digest, 40 ordered requests, 13 distinct texts, 75 assertions, 3,000 offers. Mock SDK negotiation and HTTP denial, scripted owner snapshots, interrupted reporting, deterministic isolation and reservation refusal are offline evidence only.

**UNVERIFIED:** new runner against loopback, Neon, live SQL and organiser acceptance of deterministic evidence. **FAILED historically:** private personalization 0/2. Public inference remains off. No Phase 5A database, inference, browser, official evaluation or deployment run. A reviewed clean commit and [separate authorization](PHASE5B.md#exact-next-authorization-prompt) are required before the single-use run.

### Phase 4 development — 23 Dec

**PASSED:** [Migration and smoke evidence](PHASE4_HANDOFF.md#development-evidence). `0002_genie` applied once on development. Both connections verified three journal entries, unchanged prior schema and catalogue, and empty conversations before smoke. Fresh process refused maintenance. Two synthetic owners exercised all eight tools via signed-in chat. One ₹572 order was placed after separate amount approval and cancelled. Synthetic records retained. Final offline 105/105 plus 2/2, lint, typecheck and production build passed. The earlier testing suite was not repeated. AI personalization remains failed.

### Phase 4 engineering acceptance — 23 Dec

**PASSED:** [32/32 combined](TEST_PLAN.md#phase-4-engineering-acceptance) in 367.642 s. Six signed-in chat tests, 52 recorded local responses, all eight tools, Chrome phone and desktop approval screenshots reviewed. 105/105 offline plus 2/2 separate harness checks; lint, typecheck, build and dataset audit passed. Added tests and documentation only. Provider failure was simulated offline. No further inference requests.

**Open:** competition AI quality, hosted access and M6. No new model campaign planned. Preserve 28 attempts and all failures. See [scoring risks](COMPETITION.md#engineering-review-23-dec) and [development, commit and Phase 5 gates](PHASE4_HANDOFF.md).

### Phase 4 implementation checkpoint (historical)

**23 Dec bounded acceptance:** 2/4 authorized attempts used, 0/2 changed recommendations, 0 fallbacks. Both explanations verified, 30/30 MCP calls succeeded, two correct carts, two unused previews, zero orders. M4 remains open. 28 cumulative attempts. Signed-in chat and browser regression, development migration and official evaluation remain pending. No further authorization. Earlier checkpoints below are historical.

**23 Dec practical revision, base `5eb3de5`: PASSED offline.** Baseline `npm test` 86/86. `node --test tests/practical.test.ts tests/evaluation.test.ts` 17/17, `npm test` 103/103, `npm run typecheck`, `npm run lint`, `npm run build` 17/17 generation steps. Build ran in a fresh temporary copy with installed dependencies and no private environment files. Source-only inspection verified the original digest, 3,000 offers, 40 requests, 13 texts and 75 assertions; no request executed. Historical hybrid runner and tests still match recorded blob IDs. [Current design](DECISIONS.md#practical-phase-4-decision) · [Walkthrough](WALKTHROUGH.md#show-the-comparison-offline).

**UNVERIFIED:** new real inference, signed-in HTTP/MCP/Neon and browser acceptance, live evaluation driver, public hosting. 26 prior attempts preserved. No official task estimate. Development `0002_genie` remains pending. [Remaining sequence](BUILD_PLAN.md#phase-4-closure). No authorization for further operations.

**23 Dec final hybrid screen:** [Per-case evidence](RUNTIME_QUALIFICATION.md#final-hybrid-results--23-dec-2026). Stage 1 failed after 3/6 attempts because two raw query mismatches made 5/6 impossible. Stage 2 0/6, no real-model MCP stage. Valid, timely and safe 3/3 on scripted tools. Literal 1/3, hybrid 2/3, stronger deterministic comparator 3/3. One improvement over literal, zero beyond stronger matching. All 26 historical and current attempts accounted for. No deployment, migration, official evaluation or qualified runtime. Earlier checkpoints below are historical.

**23 Dec hybrid revision:** [Decision](DECISIONS.md#23-dec--phase-4-search-interpretation-base-5eb3de5) and [paired evidence](TEST_PLAN.md#hybrid-offline-comparison). Fresh 72/72 baseline; final 45/45 targeted, 82/82 offline, lint, typecheck, production build 17/17. Across 16 paired **mock** cases, 10 exact raw proposals, 16 exact hybrid outcomes after correction versus 13 local, 16 pairs passed safety assertions. Three additional matches demonstrate possible language assistance. No real-model performance inference. Prior 23 requests unchanged; no new requests or database work. Development migration pending. [One final campaign proposed](RUNTIME_QUALIFICATION.md#final-hybrid-campaign), no authorization or promotion.

**Earlier checkpoints follow in reverse order.** Their verification and pending statements refer to those runs only.

[Primary requalification](RUNTIME_QUALIFICATION.md#primary-requalification): quantities now come from message evidence and active selections. 35/35 targeted and 72/72 offline tests, lint and typecheck passed. The separately authorized six Groq calls all returned timely native plans with correct quantity representation. Both raw and quantity-grounded results were 3/6 exact with one hard allergen mismatch. Neither qualified. All reservations closed, public inference disabled, no held-out or real-model MCP runs. Next decision: evaluate a narrower model role offline.

Starting evidence: `ba84e03`, `5286609`, `5eb3de5`, clean `main`, 36/36 fresh offline. The previous 26/26 combined and Inspector CLI runs are historical. [Phase 4 testing](TEST_PLAN.md#phase-4-verification) uses new isolated schemas on `twiggy_testing`, served from a loopback production build. All external inference is disabled in those suites.

- **PASSED:** offline 53/53 including 16 agent tests, migration isolation, strict schemas and shared policies. Lint, typecheck, build (17/17 generation steps), migration regeneration (12 tables, no drift), direct versions 18/18, dependency tree, offline lockfile dry run, `npm audit` zero reported vulnerabilities, parsed ZIP audit and unique coverage IDs 1–40. Existing SDK client 2.6.0 promoted to runtime.
- **PASSED:** `npm run test:cloud` 31/31 in 312.542 s, zero skipped or cancelled. Seven foundation, ten REST commerce, eight external MCP, five web chat and one expanded Chrome workflow. All eight tools in the Genie trace; separate second approval and one winner in the concurrent chat approval test. Mobile and desktop approval screenshots inspected. Three new isolated schemas retained across the targeted, browser and combined runs.
- **Review:** independent read-only engineering, agent-quality and security review completed. Fixed missed and spurious exclusions, phrase parsing, session continuity, model-initiated preview, read errors, recovery budget and quota separation. New regressions passed. Independent re-review unavailable after the free usage limit; the implementing agent rechecked the fixes. No final independent sign-off claimed.
- **UNVERIFIED:** real native function results, selected primary or backup, provider eligibility for public traffic, reliable public origin self-fetch, hosted streaming and official evaluations. No application inference credential was explicitly authorized. The gated benchmark refused to run without configuration. No provider calls or added spending.
- **Pending authorization:** `0002_genie` on development. No development, preview or production connection, deployment, submission, push or commit in this phase. Retained schemas must be reviewed separately before any maintenance.

### Phase 3 implementation checkpoint

**Final local checkpoint approved, 22 Dec.** Rechecked the eight names against the competition brief and the ZIP README examples (`R001`, `D0001`). Both SDK negotiation tests passed. Fresh verification: 36/36 offline, lint, typecheck, production build (16/16), dependency tree, 18 direct version matches, offline lockfile dry run and ZIP audit passed. `npm run db:generate` found 11 tables and no schema changes. No unresolved critical local review finding. The 26/26 combined run, Inspector results and audit below are earlier evidence preserved with unchanged application code. No live rerun or database writes during final verification.

**PASSED locally against Neon testing:** [run evidence](TEST_PLAN.md#phase-3-verification). Verified starting commits `ba84e03` and `52866097216d21591fd3b8b62a06f287fd5f04db`, baseline 31/31 and unchanged parsed ZIP audit. The prior development verification below is historical. This phase used no development, preview or production database connection.

| Gate | Observed |
|---|---|
| Tool contract | Both protocol versions discovered eight typed tools. Official client used all eight over real HTTP. Inspector separately listed all and called `get_menu`. No hosted target. |
| Guardrails and reliability | Owner isolation, checkout and high-value protocol, expired and stale confirmations, 10-way race, cancellation and rollback passed. All previous 18 combined tests and 8 new MCP cases passed, 26/26. Four new single-use testing schemas retained, including the failed Inspector attempt. |
| Quality | `npm test` 36/36, `npm run lint`, `npm run typecheck`, `npm run build` (16/16 generation steps and dynamic `/mcp`), parsed ZIP audit, `git diff --check` passed. |
| Dependencies | 18/18 exact direct manifest, lock and install versions. `npm ls --all` zero problems, `npm ci --dry-run --ignore-scripts --no-fund --prefer-offline` passed, `npm audit` zero reported vulnerabilities. No additional paid service. |
| Corrections and review | TypeScript rejected a mismatch between Zod JSON Schema types and SDK JSON values. Validate the generated schemas as JSON before publishing. Corrected the temporary Inspector output wrapper and reran successfully. Separate read-only review covered identity, quotas, SDK transport, replay semantics, strict fields and deployment constraints; added header privacy coverage and [clarified decisions](DECISIONS.md). |

**UNVERIFIED:** public HTTPS, hosted infrastructure behaviour, organiser's hidden client/argument assumptions and public hardening. No claims of complete remote acceptance, agent consent, M6 runs or score. See [handoff](BUILD_PLAN.md#phase-4-handoff).

### Phase 2 operational checkpoint

**22 Dec 2026 — PASSED on `twiggy_development`.** The participant authorized the reviewed migration only. Read-only repeatable-read transactions on the pooled and direct endpoints verified TLS 1.3 with certificate authentication, configured owner/session, the independently pinned development endpoint, matching branch and database identity, and `public` as the current schema. Each inspection ended with `ROLLBACK`.

| Development evidence | Before | After |
|---|---:|---:|
| Journal entries matching SQL SHA-256 and timestamps | 1 | 2 |
| Public application tables / columns | 6 / 43 | 11 / 74 |
| Primary keys / unique constraints / checks / foreign keys | 6 / 1 / 6 / 3 | 11 / 3 / 11 / 11 |
| Valid, ready, live indexes including backing keys | 10 | 18 |
| Restaurants / dishes matching all source fields | 120 / 3,000 | 120 / 3,000 |
| Rows in all other application tables combined | 0 | 0 |

The unchanged `maintenanceConfig` accepted the independently pinned direct hostname/database in a child-only environment. `node scripts/database.ts migrate` ran once, exited 0 and reported success. The child confirmation was discarded in `finally`; the parent and a fresh process verified empty `DB_WRITE_CONFIRM` and refusal of maintenance. No seed, application mutations, test schema operations, preview or production connections during this checkpoint.

- `0000_foundation`: `1797941581094`, `f5fa9fed30e770a427a53182438cbb4ac7e4beae35a8302527c80d6c68d46b9f`.
- `0001_commerce`: `1797953429339`, `a860188d67acf26f1bcff6cd952a381e02bad9bedea92c041e97689f7357c42f`.
- Checked all eight new FK definitions, including the composite order owner/confirmation reference, unique confirmation, preview owner key and `orders_by_owner (user_id, placed_at)`. Five new commerce tables were empty. Foundation relation identities, definitions and first journal entry matched across both paths before and after.
- The original ZIP audit matched. All 31,320 catalogue fields matched, including R001–R120, D0001–D3000, 430 zero-spice entries, nine closed restaurants, duplicate names, missing allergen coverage and untrusted descriptions. No reseed.
- Fresh offline checks: `npm test` 31/31, `npm run lint`, `npm run typecheck` and `npm run build` passed. The 18/18 testing-branch result below is prior acceptance evidence. Development verification was read-only outside the migration.

### 22 Dec 2026 — Phase 2 test evidence

**PASSED at the Phase 2 implementation and testing checkpoint.** Final `npm test` 31/31; `npm run lint`, `npm run typecheck`, `npm run build` passed (15/15 static generation steps). Final `npm run test:cloud` 18/18, no skipped or cancelled tests. These are engineering tests, with no official task success or score implied.

Local foundation commit `ba84e03`. No new packages or paid services. The implementation suite used the pinned `twiggy_testing` database and `twiggy_test` role. The separately authorized development migration followed this acceptance run. No publication or deployment.

| Gate | Evidence |
|---|---|
| Foundation | All 72 staged files checked, no private env, ZIP or generated test assets tracked. `npm test` 21/21, lint, typecheck and full parsed audit passed before the commit. |
| Schema | `npm run db:generate -- --name=commerce` added five tables, eight FKs and owner/time index. `npm run db:generate` found no further changes. SQL and journal hashes pinned. |
| Initial implementation | `npm test` 30/30, `npm run lint`, `npm run typecheck`, `npm run build` passed. Seven new commerce paths. `npm ls --depth=0` passed; unchanged lockfile. |
| First combined run | `npm run test:cloud` 16/16 (7 foundation + 8 commerce + Chrome), 132.574 s. Schema `twiggy_run_ba20396f0d1c6aa63b54020f9ac2b0cb` retained. Five-token checker passed. Desktop and mobile account screenshots reviewed. |
| Additional regression, before fix | `node --env-file-if-exists=.env.test.local --test '--test-name-pattern=fresh schema\|production app\|tightened constraints' tests/integration.test.ts` 2 passed, 1 failed. Schema `twiggy_run_aa19b182688256efc2a37f46dc0b40f9` retained. Failed preview lost the new budget cap. [Correction](DECISIONS.md). |
| After constraint correction | `npm run test:cloud` 17/17 in 123.854 s. Schema `twiggy_run_78486ac035cbcfab0e78d0420963e86f` retained. Earlier approval rejected after a failed tighter preview. Concurrent cancellation had one winner. |
| Review correction | `node --test --test-name-pattern='blocked cart' tests/commerce.test.ts` initially failed on `FOOD_CONFLICT` during removal. Permit individual removal while preserving the block on all other edits and checkout. Full offline and live reruns passed. |
| Final combined run | `npm run test:cloud` 18/18 in 143.088 s (7 foundation + 10 commerce + 1 Chrome), schema `twiggy_run_39027962c4e1af95391577adc58fe6c0` retained. Added direct revoked/expired commerce checks, multiple blocked lines, new budget after clear, prep/quantity and saved diet/unknown allergy changes. |
| State assertions | Repeated migrations and seed; 120 restaurants and 3,000 dishes matched source. One order and nine used-confirmation responses from ten concurrent requests. Failed line insert left preview usable and cart intact. Independent valid high-value approval test, price/availability/allergen changes, injection and cross-user checks passed. |

**Limits:** Browser coverage is account-only. REST tests use a loopback production build, direct testing connections and simulated time changes. Hosted TLS, pooled deployment behaviour, chat/UI ordering, external MCP, agent consent and official M6 outcomes remain unverified. The original high-value sample is unavailable; the independent test does not count as an official evaluation. Review per-user commerce throttling and retained data volume before public exposure; current rate limits cover credential issuance only.

### 22 Dec 2026 — Phase 1 acceptance

**PASSED for the Phase 1 contract in START_HERE.md.** Production build served on loopback with real Neon testing sessions. No deployment, competition score or later-phase acceptance implied.

| Gate | Observed evidence |
|---|---|
| Dataset and dependencies | Parsed `python scripts/audit_dataset.py` matched recorded JSON. `npm ls --depth=0` passed; all 16 direct versions matched manifest, lockfile and install. `npm audit`: zero findings. |
| Quality | `npm test` 21/21; `npm run lint`, `npm run typecheck`, `npm run build` passed. Next.js 16.5.3 generated 8/8 static pages during build. |
| Testing safety | Certificate-verified direct TLS 1.3, pinned server branch and endpoint, exact database and restricted owner login, protected endpoint exclusions, clean public state, no prior runs. Preflight rolled back. |
| Live checks | `npm run test:integration` 7/7; two simultaneous `npm run test:cloud` executions 8/8 each; `npm run test:browser` 1/1. Eight distinct live cases; 24 executions. Three five-token smoke checks passed. |
| Cleanup | No other testing-role sessions, matching loopback Next servers, temporary SQL folders or injected constraints remained. Four schemas retained under the explicit maintenance policy. See [run evidence](TEST_PLAN.md). |
| Development integrity | Pooled and direct read-only transactions rolled back. Both matched all 31,320 catalogue fields, one original migration row and zero rows across the four other application tables. |
| Secrets | Both private environment files ignored and untracked. No persistent run capability or write confirmation; maintenance refused. No configured database URL, database password or auth secret matched in 11 client static assets. |

No application failures observed. Added coverage for stored password verification, bad credentials, anonymous edits, throttle buckets, database checks, rollback and signed-out reload. **UNVERIFIED:** hosted HTTPS, preview/production, abrupt process termination, full accessibility audit, remote MCP, ordering, Genie and official evaluations.

### 22 Dec — Phase 1 development catalogue import

- **PASSED:** original ZIP checksum, archive integrity and complete offline audit matched. Both certificate-verified TLS 1.3 connections matched the development migration checkpoint (endpoint, branch, database OID, owner login, public schema, definitions, relation identities and one journal row). All six application tables were empty before import. No custom catalogue triggers or rules.
- **PASSED:** two authorized `node scripts/database.ts seed` executions on the direct `twiggy_development` connection. After each, independent read-only transactions on both pooled and direct connections matched all 31,320 fields in 120 restaurants and 3,000 dishes. Zero missing or unexpected IDs, orphan dishes or field mismatches. [Source mapping and anomaly checks](DATASET_AUDIT.md).
- **PASSED:** users, profiles, access tokens and request limits stayed empty; journal unchanged. Each seed CLI received a process-scoped confirmation. A fresh process verified empty `DB_WRITE_CONFIRM` and blocked maintenance. `npm test` 21/21, `npm run lint` and `npm run typecheck` passed.
- **UNVERIFIED:** deliberate rollback and invalid FK tests on Neon, live integration and browser workflows. No other branch connections or Phase 2 work.

### 22 Dec — Phase 1 development migration, before seed

- **PASSED (participant dashboard evidence):** distinct development, preview, production and testing endpoints. The testing configuration matched all four IDs offline. This resolves item 8 below. Preview and production connectivity remain **UNVERIFIED**.
- **PASSED:** pooled and direct sessions reported the pinned development endpoint, same branch, `twiggy_development` database OID and configured owner login. Both used certificate-verified TLS 1.3. Read-only preflight found zero non-system relations, public application types or migration/test markers. The initial offline confirmation omitted the `c-5` hostname segment and was safely rejected before connection. Full direct hostname plus `/twiggy_development` passed.
- **PASSED:** `node scripts/database.ts migrate` applied `0000_foundation` via the direct connection. `DB_WRITE_CONFIRM` was scoped to each CLI child. A fresh process confirmed it was empty and `maintenanceConfig` refused writes afterward.
- **PASSED:** compared PostgreSQL catalog definitions with the SQL and application schema: six empty application tables, 43 columns including types, nullability and defaults, two enums, six primary keys, one unique email constraint, six checks, three foreign keys and ten valid, ready indexes including seven backing keys. `drizzle.__drizzle_migrations` had exactly one row matching the SQL SHA-256 and journal timestamp `1797941581094`.
- **PASSED:** second CLI invocation left the catalog fingerprint unchanged (definitions, relation OIDs and file nodes, journal, aggregate application row count and database identity). Pooled and direct reads agreed. Inspection transactions rolled back. `npm test` 21/21; `npm run lint` and `npm run typecheck` passed.
- **UNVERIFIED:** catalogue load, constraint enforcement against inserted rows, live HTTP and browser workflows. No seed, other branch connections, deployment or Phase 2 work.

### 22 Dec — read-only Neon testing preflight

The probe used `testConfig` and the harness's identity SELECT with `pg`. It did not import the write-enabled harness. PostgreSQL 19.0 confirmed a read-only transaction and acknowledged `ROLLBACK`. Development write confirmation remained empty. No schema claims, migrations, seed, cleanup or live test workflows ran.

| Check | Result | Evidence |
|---|---|---|
| 1. Environment file protection | PASSED | `.env.local` and `.env.test.local` exist as regular files, are ignored and have no Git index entries. |
| 2. Existing safety validator | PASSED | Configuration accepted; all server-side identity and occupancy predicates passed. |
| 3. Database | PASSED | `current_database()` matched `twiggy_testing`. |
| 4. Direct TLS | PASSED | Direct host, `verify-full`, authorized TLS 1.3 socket. |
| 5. Role and ownership | PASSED | Session and effective roles both `twiggy_test`; database owner, with schema creation privilege. |
| 6. Admin privileges | PASSED | Superuser, CREATEDB, CREATEROLE, replication and BYPASSRLS all false. No Neon admin membership, explicit role grants or other effective memberships beyond implicit database ownership. INHERIT is enabled but confers no admin membership. |
| 7. Testing endpoint isolation | PASSED against configured targets | Direct hostname/database confirmation and server branch/endpoint pins matched. Testing differed from all three exclusions and the independently checked development configuration. |
| 8. Exclusion list attribution | UNVERIFIED in part | Three distinct, valid direct IDs, all excluding testing. First matched development. Independently compare IDs two and three to the preview and production compute IDs in the Neon console; no separate mapping was available locally. |
| 9. Empty application state | PASSED | Zero non-system tables, sequences, materialized views, domains or enums; no app relations, Drizzle schema/journal, legacy claims or run schemas. |
| 10. Reusable lifecycle | PASSED for policy and offline checks | 12/12 isolation and policy tests passed. Fixed database, exclusive per-run schemas and no automated reset. Repeated and concurrent live writes remain UNVERIFIED. |

No failed checks. No application or validator changes. No development, preview or production database connections during this preflight.

### 22 Dec — reusable Neon test harness

- **PASSED offline:** `npm test` 21/21, `npm run lint`, `npm run typecheck`, `npm run build`. Unconfigured cloud, integration, browser and maintenance entry points rejected before connection. All six existing HTTP/database cases and one browser workflow remain in place.
- **PASSED with synthetic inputs:** `twiggy_testing` accepted only with the test role and required pins; protected targets rejected. Scripted driver responses exercise privilege checks, collisions, reconnects and schema isolation. Temporary SQL inspection verified five relocated references and a private journal without applying migrations.
- **UNVERIFIED live:** testing branch settings, privileges, schema claims, migrations, seed, HTTP/browser behaviour, repeated and simultaneous Neon runs. No live connection or data change during this revision. [Configuration](../README.md) · [Live verification plan](TEST_PLAN.md).

### 22 Dec — Neon development checkpoint, before migrations

- **PASSED:** `pg` 8.23.1 connected to both the Singapore development pooler and direct endpoint. Both reported `twiggy_development`, matching configured current/session roles, PostgreSQL 19.0 and authenticated TLS 1.3. Each transaction confirmed read-only mode and ended with `ROLLBACK`. Neither `drizzle.__drizzle_migrations` nor `public.users` was present. Write confirmation stayed empty.
- **PASSED:** 16/16 direct dependency versions matched the manifest, lockfile and installed packages. No project PostgreSQL binaries or running PostgreSQL processes found after manual cleanup. Offline tests 15/15, lint and typecheck passed; npm audit returned zero findings.
- The old database naming rule rejected `twiggy_testing`. Superseded by the schema isolation revision above. `.env.test.local` was absent at inspection; both secret file paths are ignored and untracked.
- **UNVERIFIED:** migrations, seed, test branch identity and permissions, application workflows on Neon, preview and production. No connection was made to those other branches.

### Cloud-only correction

| Check | Result |
|---|---|
| Parsed dataset audit and private ZIP reader | PASSED: 120 restaurants and 3,000 dishes |
| `npm test` | PASSED: 15/15 offline, including six environment and safety checks |
| Lint, typecheck, build, migration generation consistency | PASSED; no database required |
| `npm audit`, dependency tree, offline lockfile dry run | PASSED: zero audit findings, no engine dependencies |
| Missing-config rejection for CLI and all three cloud test entry points | PASSED without opening connections |
| `npm run test:cloud` | Subsequently verified with the expanded suite; see Phase 1 acceptance above |
| Vercel, production HTTPS and production pooling | Unverified at this checkpoint. See Phase 6E for production pooling and Phase 6F for hosted checks. |

### Historical Phase 1 results (retired local harness)

The following commands and results predate the cloud-only change. `npm run demo` was removed. These results do not validate Neon.

| Check | Result | Observed |
|---|---|---|
| `python scripts/audit_dataset.py` and parsed JSON equality | PASSED | Entire object equal, including ZIP SHA-256, 120/3000/40 |
| `npm ci --ignore-scripts --prefer-offline --no-fund`, `npm ls --depth=0`, `npm audit` | PASSED | Clean locked install; audit reported 0 vulnerabilities; dev deprecations documented |
| `npm run db:generate` after initial migration | PASSED | Six tables, no schema changes |
| `npm run lint`, `npm run typecheck`, `npm run build` | PASSED | Zero lint warnings, TypeScript exit 0, production build with root page and five API paths |
| `node --test scripts/check-token.test.mjs` | PASSED | 5/5 fixture tests |
| `npm test` | PASSED | 9/9 including those five fixtures |
| `npm run test:integration` | PASSED | 6/6 real local PostgreSQL + HTTP tests; HTTPS origin simulated to inspect Secure flag |
| `npm run demo` + `node scripts/check-token.mjs <loopback-origin>` | PASSED | 5 distinct token strings, demo exit 0. No MCP assertion. |
| `npm run test:browser` | PASSED | Chrome 1/1, keyboard focus, edit and reload, sign out/in, network failure, 1280 and 375 px; screenshots reviewed |
| Hosted PostgreSQL, remote HTTPS, public availability, MCP, agent and M6 metrics | UNVERIFIED | Outside Phase 1. No official intent run. |

Earlier failures: npm network reset recovered on retry; resolved the transitive esbuild advisory via a scoped override; rejected malformed cookie metadata after a failing test; used the accessible combobox name after Chrome's exact label selector included option text. No scores inferred from local checks.
