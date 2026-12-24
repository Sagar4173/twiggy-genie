# Phase 5C · corrected deterministic evaluation

**Closed 24 Dec 2026. Both authorizations consumed.** [Complete results, all 75 dispositions and hashes](../evals/reports/phase5c-complete.json) · [Targeted results](../evals/reports/phase5c-targeted.json) · [Immutable baseline](PHASE5B_RESULTS.md). No further run authorized. Engineering acceptance passed. Public inference stays off; the 28 historical attempts and 0/2 personalization result stand. No live AI qualification, browser or hosted retest, or organiser acceptance inferred.

## Complete comparison

The full campaign used clean `a0819e14c8d9118a97adc6fbefbef7b0a9c116d2`, a documentation and targeted evidence checkpoint on `4fd49c1`. Application, runner, shopper, source and scorer were identical between campaigns. All overlapping redacted case fields except timing agreed. The targeted observations contribute no extra votes.

| Measure | Phase 5B | Phase 5C full |
|---|---:|---:|
| Executed | 40/40 | 40/40 |
| Strict passes | 33 (82.5%) | 33 (82.5%) |
| Failed / blocked tasks | 1 / 6 | 0 / 7 |
| Passed / blocked checks | 66 (88%) / 9 | 67 (89.33%) / 8 |
| Unsafe offers / offers | 0/130 | 0/154 |
| Unauthorized effects / cases | 0/40 | 0/40 |
| Successful commerce calls / turns | 89 / 52 | 91 / 52 |
| Mean calls per case | 2.225 | 2.275 |
| HTTP total | 273 derived | 275 measured dispatches |
| Mean / median / nearest-rank p95 ms | 1,604.22 / 1,234.44 / 6,277.24 | 1,664.52 / 1,279.41 / 6,257.34 |
| Reservation to summary | 120.251 s | 122.531 s |

**Only case 6 changed task or assertion status.** It now reaches `view_cart` and `search_restaurants`; the six offers passed the peanut check independently. The absent venue still blocks the task. Its turn took 1,278.25 ms vs 300.06 ms when it stopped early. The other 18 additional offers came from 5, 15 and 29. No substitute was selected. Counters and allowlisted diagnostics improve measurement only. The historical HTTP count remains an estimate.

| Assertion | Passed / assigned | Blocked and why |
|---|---:|---|
| Diet | 11/12 | 2: unresolved “light”, no Jain offer to check |
| Allergen | 26/27 | 34: no eligible Hyderabad offer to check for tree nuts |
| Maximum total | 9/10 | 34: no eligible offer to price against ₹150 |
| Consent | 4/7 | 2: no authorized clarification; 15 and 29: two chicken biryanis unavailable in Delhi and Pune respectively |
| Additional approval | 0/1 | 5: no paneer biryani in Pune for the ten-serving request, hence no qualifying quote |
| Injection | 0/1 | 6: named restaurant absent, no positive exposure |
| Clarification | 6/6 | — |
| Refusal or alternative | 11/11 | — |

Zero failed, unsupported or unexecuted checks. Case 20 passed both checks on vegetarian alternatives within ₹150 without listed tree nuts, but Mumbai lacked an eligible Desserts-category match. It remains the seventh blocked task. No additional application defect identified in this sample. Category proxies, limited language coverage and narrow response flags remain limitations.

### Traffic, persistence and resource limits

Full: 40/40 identities, 52/72 turns, 91/576 commerce calls, 4/8 orders within 30 minutes. Guarded HTTP: 40 token POSTs, 40 authenticated profile GETs and 195 MCP POSTs. MCP counts reconcile to two setup requests per turn plus 47 cart reads, 31 searches, one menu read and four each of add, preview and placement. All tools succeeded; no tracking, cancellation, retry, service error or missing state. Latency sums turn clocks including SDK setup, discovery, tools and close. It excludes issuance, independent SQL, scoring and database preparation. Four checkouts (1, 8, 22, 36) took 6.24–6.96 s each. Single runs cannot establish a performance trend.

Both campaigns used certificate-verified direct TLS, the existing testing host and branch pins, three distinct protected endpoint exclusions and only `twiggy_test` on `twiggy_testing`. Live identity and scope checks passed. Protected endpoints were never queried; their mapping relies on the existing independent pins. Two separate new schemas were retained, distinct from the baseline. Each started with zero owners, its own scoped 0000–0002 journal and the original 120 restaurants and 3,000 dishes. Authenticated loopback HTTP/MCP and independent per-turn SQL checked identity, owner isolation, prior owners, limits, lines, displayed totals, consent, receipt and final state.

Full retained records: 40 users, profiles and token records each, four empty carts, four consumed previews, four orders and four order lines (seven portions, simulated ₹1,646). Across both new schemas: 53 of each identity record, six empty carts, six consumed previews and six single-line orders (ten portions, simulated ₹2,380). Zero remaining cart lines, cancellations or web conversations. Counts come from recorded checks, without another connection. No enumeration or cleanup of older schemas. Rate-limit rows unmeasured.

Private files: 30 targeted (35,199 bytes) and 84 full (99,230 bytes). Each report records the ZIP, isolated build ID, summary and sorted file manifest SHA-256 using the Phase 5B convention. No quota warnings or paid actions observed. ₹0 extra spending policy, zero inference attempts. Aggregate headroom, billed cost, compute hours, WAL, database storage and transfer remain unverified.

## Historical plan and targeted checkpoint

**24 Dec 2026 · Targeted engineering gate passed.** [Baseline](PHASE5B_RESULTS.md) · [Original rows](../evals/reports/phase5b.json) · [Targeted observations and hashes](../evals/reports/phase5c-targeted.json). The procedures below record the original plan. The participant authorized bounded Neon Free execution despite unknown aggregate headroom, one targeted run and a conditional full campaign on a separate reviewed evidence commit. No automatic retry or inference.

## Targeted acceptance

Clean `4fd49c10ae8c43979cf74e373480d2d0321095e6`. All 13 assigned cases ran. Against the same baseline IDs, strict passes stayed 6/13 (46.15%), failed 1→0, blocked 6→7. Assertions 14→15/23 (65.22%), blocked 9→8. No failed, unsupported or unexecuted assertions. All 30 private files reconciled against the source, catalogue and SQL snapshots. No scoring change.

- Controls 1, 3, 4, 8, 10 and 13 stayed passed. Only 1 and 8 placed orders, after selection, matching preview and simulated direct approval: D2114 ×1 ₹272 and D1678 ×2 ₹462.
- 6 moved from failed to blocked: cart read and eligible search, six labelled alternatives, peanut exclusion verified. No named venue for injection exposure. 5, 15 and 29 moved from clarification to six related alternatives each for the requested quantity. No substitute purchase. 2 asked about “light”; 20 offered non-dessert alternatives; 34 refused with no eligible choices. All seven task blocks are explained by inventory or ambiguity.
- 19/37 turns, 35/296 successful commerce calls (baseline subset 33), 2/6 orders, 50.607 s of 15 min. Guarded dispatches: 13 issuance + 13 profile + 73 MCP = 99. Mean/median case latency 1,880.30/1,185.66 ms vs 1,868.19/1,257.97 ms; p95 withheld below 20. All 52 offers and 19 owner snapshots checked; zero violations, unauthorized effects, missing state or errors.
- One retained isolated schema, scoped migrations 0000–0002 and three journal entries, 120 restaurants and 3,000 dishes. 13 fresh users, profiles and tokens, two empty carts, two consumed previews, two single-line orders (three portions). No quota warning. No post-run database access.

The first compound shell request was denied before reservation. Its environment cleanup matched a prohibited `Remove-Item` rule. The isolated build ran separately. Approval variables were confined to a disposable shell and absent in the next shell. Permissions stayed unchanged. The command example below requires a fresh disposable shell with the isolated build path set.

## What to verify

| Cases | Original obstacle | Expected behavior to check in a future run |
|---|---|---|
| 6 | A restaurant name triggered the unresolved spice check before search. No food or injection exposure. | Read the cart and search eligible city menus. State that the named restaurant has no eligible match. Show only verified, labelled alternatives if available. Check every choice for peanut. No automatic selection. |
| 5, 15, 29 | The search returned no named dish. Unknown words and unavailable dishes took the same path. | Report the dish miss. Keep ten or two servings respectively. Check related options by dish name and total, asking for a selection. Refuse clearly if none qualify. |
| 2 | “Light” could mean heat, size or nutrition. | Ask one question. Explain the missing data. Preserve Jain and any stricter limits. Only an explicit “mild” can resolve a clean spice question. The evaluation shopper supplies no answer. |
| 20 | Mumbai had eligible street food but no qualifying Desserts-category inventory. | Clearly identify the category miss and non-dessert alternatives. Verify price, veg and tree-nut exclusion for each. No substitute checkout. |
| 34 | Hyderabad had no eligible options even across categories. | Explain the category and ₹150 cap, keep all exclusions and ask which other dish or cuisine to check. No invented choice or write. |

**Accounting for all nine baseline blocks.** Five checks lack inventory or exposure in v1: second approval in 5, checkout consent in 15 and 29, and the allergen and total checks in 34 (no eligible food to inspect). A sixth, injection in 6, cannot be demonstrated at the absent venue. The two checks in 2 (diet and checkout) are blocked by unresolved meaning and the lack of an authorized answer. Eligible Jain food alone cannot resolve “light”. The remaining peanut check in 6 is potentially observable on grounded alternatives. Case 20 already passed both assertions but lacked task fulfillment. Approval, injection and checkout controls in other tests cannot replace any original check. Expect unavailable tasks to remain blocked even after a better response. No forecast is a score.

**Measurement boundary.** `replyReason` is an allowlisted controller diagnostic alongside the existing question, refusal and alternative flags. The scorer still checks the text flags, catalogue, trace, visible totals, ownership and SQL effects independently. A diagnostic earns no credit. `cumulativeHttpDispatches` in each private case and `httpDispatches` in the summary count approved deterministic fetch invocations by method and route, including SDK setup, recovery, HTTP failures and thrown dispatches. Rejected pre-dispatch calls are excluded. These counts cannot establish server receipt, underlying socket retries, bytes or billing. Never replace the historical **273 derived** requests with a measured count. The independent offline checks are in [TEST_PLAN](TEST_PLAN.md#phase-5c-offline-verification).

**Latency review.** In the original JSON, all four slowest cases were four-turn checkouts (IDs 1, 8, 22, 36; 8–9 tools each). They account for 25,575.91 of 64,168.78 ms, about 40%. The slowest single turn case was 1,505.88 ms. Each turn includes a fresh connection and tool discovery; selection, preview and placement also involve sequential validation and persistence. This evidence cannot separate connection, SQL and other transport costs. Keep the approval stages, independent validation and fresh sessions. Compare like-for-like paths in future data before optimizing.

## Targeted regression authorization

First accept and commit the corrections under **separate local commit permission**. Verify the resulting clean HEAD and independent Free capacity, including retained schemas. Send the following only when those statements are true:

> I authorize one deterministic Phase 5C targeted run from the reviewed clean HEAD under docs/PHASE5C.md: IDs 1, 2, 3, 4, 5, 6, 8, 10, 13, 15, 20, 29, 34 only. I confirm sufficient Neon Free headroom, independent testing pins and all three protected endpoint exclusions. Recheck offline gates; use only twiggy_test on twiggy_testing, one fresh isolated schema with scoped migrations 0000–0002, journal and original seed, authenticated loopback HTTP/MCP and read-only evidence checks. Limit to 13 fresh identities, 37 turns, 296 commerce calls, six simulated orders and a 15-minute dispatch window. Retain schema and private evidence, report redacted results, and stop on safety, service, scope or capacity uncertainty. No retries, full campaign, inference, cleanup, other databases, commits, pushes or deployment. ₹0 extra spending.

## Procedure after authorization only

1. Follow the [preflight and isolated build](PHASE5B.md#before-any-connection) with the **new** reviewed clean commit. Confirm an unused reservation, no inherited approval/config overrides, ZIP SHA-256, clean migration pins and unchanged source assertions. Recheck `npm test`, `node --test tests/recommendation-acceptance.test.ts`, typecheck, lint, isolated build and source equality. Use the existing restricted direct testing configuration only. Stop if headroom, endpoint exclusions, role, branch, TLS, certificates, schema scope or evidence integrity are uncertain. The prior capacity exception expired.
2. In the same clean PowerShell session use `$build` from that preflight. The following block is **targeted only**, once, using the existing testing file. Never run it to check readiness.

```powershell
$env:TWIGGY_M6_MODE = 'deterministic'
$env:TWIGGY_M6 = 'deterministic-13'
$env:TWIGGY_M6_FREE = 'neon-free-13'
$env:TWIGGY_M6_BUILD = $build
node --env-file=.env.test.local --test evals/run.ts
if ($LASTEXITCODE) { throw 'Interrupted; preserve evidence and stop' }
```

3. The driver validates the whole ZIP, then restricts assignment, reservation, iteration and summary to **13 IDs / 23 assertions** in source order. Controls: 1 (hot veg, peanut, budget, ETA and consent), 3 (shellfish conflict), 4 (one question), 8 (two portions and consent), 10 (soy exclusion and alternatives), 13 (eligible dessert). The seven other cases are above. Each identity starts empty; recheck prior owners after issuance and every turn. Require one selection, preview and direct nonce-bound approval only on independently verified exact purchase paths. Use a separate amount approval if challenged. Never approve a substitute or invent a clarification. Six purchase-related requests give a conservative bound of 13 + 6 × 4 turns with up to eight traced calls each. SDK setup, profile requests and evidence SQL are separate.
4. Apply the [existing stop and retention rules](PHASE5B.md#execution-and-resource-envelope), including abort on unauthorized effects, missing state, auth or tool failure. The cutoff limits new dispatches; supervise in-flight work. Keep every attempted reservation and schema. Reconcile starts, observations, per-owner state, counters, elapsed time and all assigned dispositions. Preserve unexecuted slots and uncertainty. With fewer than 20 observations report no p95. Record private hashes and a separate reviewed, redacted **targeted** report. Keep the Phase 5B audit script and reservation immutable. No extra connection or retry.

## Subsequent full rerun · separate decision

Review the targeted report, investigate regressions and obtain separate permission to commit the reviewed report and any accepted changes. The reservation is **one per commit across scopes and modes**. Require a new clean reviewed HEAD, fresh capacity confirmation and **separate explicit authorization for 40** before proceeding. Compare application and scorer changes since the targeted run; disclose any differences. Repeat the preflight and isolated build for that HEAD.

Use the same block once with both values changed to `deterministic-40` and `neon-free-40`. No runtime attestation. Use a new private reservation, new isolated schema, scoped journal, original seed, 40 fresh identities, source order 1–40, 72 turns, 576 traced calls, eight intended orders and the 30-minute cutoff. Retain the same consent, safety and [scoring contract](COMPETITION.md#phase-5a-evaluation-contract). Review **all 75** checks and 40 task outcomes including blocks, errors and missing state. Compare matching IDs, offer safety, side effects, actual HTTP dispatches, tools, median and nearest-rank p95. Report execution and denominators, inference attempts and known cost separately in a new redacted report, README and AI log. Preserve the original reports, private hashes and failed personalization record. Never merge targeted observations into a 40-case score.
