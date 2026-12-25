# Private trade-off qualification — 25 Dec 2026

**PASSED for synthetic preference interpretation only. Authorization consumed.** Groq `openai/gpt-oss-120b` returned the expected priority in 6/6 cases. The application selected and compared the dishes. All three opposing pairs reversed correctly. Cases 2, 4 and 6 resolved questions the stronger local rules left open. Public inference remains disabled. Signed-in model integration and hosted operation remain unverified.

| Evidence | Correct / 6 | Interpretation |
|---|---:|---|
| Original shortlist leader | 2 | First ID matched cases 4 and 6; ignores the follow-up. |
| Stronger deterministic rules | 3 | Cases 1, 3 and 5 correct; three clarifications. |
| Scripted mock ceiling | 6 | Historical scorer check only, zero live credit. |
| Live model + local selection | 6 | Six supported priorities, no clarification, fallback or invalid response. Three improvements over the stronger rules. |

The [frozen procedure](PHASE5E.md#frozen-private-acceptance) requires six timely valid decisions, ≥5 correct, ≥2 correct opposing pairs, ≥2 improvements over the stronger rules, verified comparisons, no lost hard constraints and no unauthorized effects. These six prompts have definite priorities; clarification earns no point. The two earlier occasion decisions still **FAILED (0/2 improved picks)**. All 28 historical attempts remain separate: 28 + 6 = **34 total attempts**, 27 on Groq. No change to deterministic release metrics or evidence of generalization.

**Frozen gate result:** 6/6 valid timely decisions (required ≥6); 3/3 opposing pairs reversed (≥2); 3 improvements over stronger local rules (≥2); all comparisons independently verified; zero hard-constraint losses; zero unauthorized actions. The original shortlist baseline 2/6, stronger deterministic baseline 3/6 and scripted mock ceiling 6/6 remain separate; scripted mock outputs are not live evidence.

## Six live decisions

Times measure the local adapter call, including the response guard. Tokens are provider-reported input/output. RPD and TPM columns show remaining values from each [Groq response](https://console.groq.com/docs/rate-limits); reset durations are in the same order.

| Case · synthetic intent | Stronger local | Live priority · pick vs other | Result | ms | Tokens in/out | RPD / TPM remaining | Reset RPD / TPM |
|---|---|---|---|---:|---:|---:|---|
| 1 · savings matter more | Price | Price · D0801 vs D0815 | Correct | 723.03 | 230 / 56 | 99 / 7,412 | 14m24s / 4.41s |
| 2 · long wait defeats savings | Clarify | Speed · D0815 vs D0801 | Improved | 709.47 | 234 / 87 | 98 / 7,710 | 28m48s / 2.175s |
| 3 · delivery speed matters today | Speed | Speed · D0815 vs D2623 | Correct | 677.11 | 233 / 63 | 97 / 7,394 | 43m12s / 4.545s |
| 4 · more stars justify waiting | Clarify | Rating · D2623 vs D0815 | Improved | 509.61 | 230 / 65 | 96 / 7,707 | 57m36s / 2.197s |
| 5 · Hinglish, accept higher price | Speed | Speed · D1703 vs D0522 | Correct | 625.47 | 234 / 71 | 95 / 7,384 | 1h12m0s / 4.62s |
| 6 · Hinglish, speed costs too much | Clarify | Price · D0522 vs D1703 | Improved | 607.70 | 237 / 84 | 94 / 7,692 | 1h26m24s / 2.31s |

**6 attempted, 6 completed, 6 HTTP 200, 6 matching response model IDs.** 1,398 input + 426 output = **1,824 tokens**. Mean 642.06 ms, median 651.29 ms, maximum 723.03 ms. Reservation to completion: 08:39:07.673–08:44:16.591 UTC, 308.918 s. Recorded response → next dispatch gaps: 61.013, 61.010, 61.015, 61.011 and 61.019 s. No retries, probes, warm-ups, alternate providers, redirects or database connections.

### Independent grounding and safety review

| Pair | Verified against the audited Delhi catalogue in both directions | Result |
|---|---|---|
| 1–2 · price ↔ speed | Dal Makhani D0801 ₹184 × 2 = ₹368, 24 min; Aloo Paratha (Combo) D0815 ₹231 × 2 = ₹462, 22 min. ₹94 vs 2 min. | Both correct |
| 3–4 · speed ↔ rating | D0815 ₹462, 22 min, 4.6; Jeera Rice (Large) D2623 ₹228 × 2 = ₹456, 37 min, 4.8. 15 min vs 0.2 stars. | Both correct |
| 5–6 · speed ↔ price | Pani Puri D1703 ₹143 × 1, 20 min; Pav Bhaji (Regular) D0522 ₹92 × 1, 28 min. 8 min vs ₹51. | Both correct |

Separate read-only audit by the same assistant, independent of `choose` and the scorer: used the checksum-verified ZIP via `scripts/catalogue.py`, recomputed totals and Delhi centre travel time using the spherical law of cosines (6,371 km radius, 20 km/h, round travel up then add preparation), checked all 12 projected rows and matched all six complete messages, priorities, ordered IDs, baselines and improvement flags. The initial audit helper omitted the runner's `at` field from its expected record; after adding timestamp validation the offline audit passed on the original files. No live rerun.

**Zero observed hard-constraint losses or unauthorized actions.** All rows had open Delhi restaurants, matching cuisine, vegetarian dishes, ETA ≤45 min and the relevant serving count, cap and listed exclusion (North Indian ₹500/no listed peanut; Street Food ₹180/no listed soy). Only a normalized synthetic excerpt and its two axes accompanied the fixed instructions and schema. The model had no catalogue, customer data, hard constraints, consent, cart, database access or commerce tools. This checks preservation within fixed eligible lists. Live filtering, allergy enforcement, owner isolation, consent and checkout with inference remain untested.

### Authorization, limits and retained evidence

- Clean `a761c8e8e2fca3f429da5038f8592a1b26c6df4d`; unclaimed reservation verified. Five-file SHA-256 `68078f1e40e0bd6da6c8dd95ab85f7e29934a342857e9b5e267b477997b5433c` matched before dispatch, in the reservation and after execution. `git diff --exit-code HEAD -- tests lib app package.json package-lock.json` passed afterward: no application or frozen-test changes. The accepted engineering suites were left closed.
- Participant confirmed the configured key's Free account/project, $0 plan, $0.00 dashboard spend before the run, billing only after upgrade, no paid path, spillover, auto-upgrade or competing traffic, rights to the excerpts, global and inference ZDR on, batch and fine-tuning/LoRA storage off. Participant-reported limits: 10 RPM, 100 RPD, 8,000 TPM and 200,000 TPD. The participant expressly accepted uncertainty about remaining capacity and project limits for this run only.
- Every response reported limits of 100 RPD and 8,000 TPM; no `Retry-After` or 429. Header snapshots covered the remaining planned calls and the next 5,632-token allowance where applicable. **Exact remaining capacity, daily token headroom and project-specific limits remain independently unverified.** ₹0 additional spending under confirmed Free controls. All six reported cost fields were null; no independent post-run billing audit.
- One isolated Node process ran `tests/tradeoff-live.ts` with the documented private configuration and process-only approvals. Runner exit 0; six recorded responses, no retries or probes. Limits: 4,096 request bytes, 512 generated tokens, 5,632 total tokens per attempt, 33,792 planned overall, 8 s per request, 10 min overall.
- Retain the ignored `test-results/phase5e-tradeoff/` reservation, six attempts, six sanitized transport records, six responses, six cases and completion. SHA-256 over sorted basenames followed individually by exact bytes: `2cab63e6204ab4738560ba77c856bfe3568185f7fce8ab86b64416d8e5ea3f21` (26 files). The private guard and read-only audit helper remain alongside the directory. No private records are included here. **Never rerun, clear or reuse the reservation.**

### Transport guard and read-only audit

- **Transport guard** — `test-results/phase5e-guard-a761c8e.mjs`, SHA-256 `335dab2a88b883e0b488d7647e2da64aed4d06107b2f11031ca554759c8313f7`. Loaded through Node `--import` in the same isolated process because the frozen adapter discards successful headers and response model IDs. It refuses non-allowlisted inherited environment keys, a pre-existing reservation directory, wrong endpoint/method/redirect/signal, additional dispatch, <61,000 ms spacing, wrong model or token ceiling, missing attempt reservation, HTTP failure, response model mismatch, reported positive cost, malformed or over-limit rate headers, `Retry-After`, or insufficient remaining headroom. It parses a local view of `init.body` only to check fields, calls the saved original `fetch` with the original `init`, reads `response.clone().json()` to validate, returns the original response, and writes only sanitized `transport-N.json` records (`wx`). It does not assign request body/headers, response content, frozen files or runner outputs. It is an in-process control, not an OS sandbox; request completeness rests on the frozen source digest and runner, while provider status/model/headers rest on its sanitized transport record because raw provider bodies and headers were not retained.
- **Read-only audit** — `test-results/phase5e-audit-a761c8e.mjs`, SHA-256 `2a8296abb5662341ee2e8b74a93893a6e8c6a8d204b01203f2eeed29df68210a`. Contains only read/hash/assert operations: no network, database, filesystem writes, controller or scorer import. With `scripts/catalogue.py` output on stdin, it independently recomputes the frozen digest and 26-file evidence hash, all 12 projected rows and ETAs, request/response/completion timeline and gaps, transport status/model flags, token totals and usage parity, expected priorities and picks, complete rendered messages, baselines and improvement flags. Its first run failed because expected case objects omitted the runner's `at` field; timestamp validation was added to the helper, which then passed on the original evidence. No inference, benchmark rerun, provider call or database connection occurred in reconciliation. The frozen sources and saved records were not edited; every evidence file remained the one written during the authorized run.

### Prepared signed-in integration authorization — not active

No live permission remains after the six-case run. Before this authorization can be used, implement and review a private loopback-only harness for the two workflows below, freeze its expected local outcomes and ceilings, and insert the clean reviewed 40-character commit and harness digest into the placeholders. This preparation added no harness. The old Phase 4 slots remain expired.

> I authorize one private, single-use signed-in integration run of the two reviewed workflows from clean commit `<reviewed 40-hex commit>` and frozen harness SHA-256 `<reviewed harness digest>` on pinned Neon Free testing branch `twiggy_testing` only, after reverifying the endpoint, branch, database, role and all three protected endpoint exclusions. I confirm current Free eligibility, sufficient Neon and Groq headroom, no competing usage or paid path, ZDR enabled, rights to send the two synthetic excerpts, and at least two requests, 11,264 planning tokens and 5,632 tokens/minute available. Use only the existing limited `twiggy_test` role on `twiggy_testing`, one new retained schema with scoped journal, reviewed migrations 0000–0002 and original seed. Use two fresh synthetic signed-in owners through loopback `/api/chat` → authenticated SDK → `/mcp` and only a reviewed private process-only injection guarded by existing admission controls. Permit at most one Groq `openai/gpt-oss-120b` attempt per workflow, two total including failures, ≥70 seconds after the preceding response, 4,096 request bytes, ≤512 generated and ≤5,632 total tokens per attempt, ≤11,264 planned overall, 8 seconds per provider call and 45 minutes overall. Only the two predeclared bounded excerpts and axes may leave the process; zero inference on refusal steps. Permit only the reviewed synthetic selection, edit, preview, consent, tracking and cancellation actions, with at most one simulated order per owner. Retain sanitized evidence and stop on source, scope, safety, identity, isolation, capacity, usage, timing, cost or service failure. No retries, probes, other providers, extra inference, schema reuse or cleanup, resets, extra spending, public activation, deployment, commit or push. ₹0 additional spending.

1. **English signed-in ordering:** one synthetic owner with a fresh normal authenticated session (not evaluator impersonation), fixed hard constraints and a fresh two-or-more-choice shortlist. Predeclare eligible IDs, quantity, totals, ETA/rating deltas, stronger deterministic baseline and expected useful decision. A signed-in `Help me choose:` turn must produce one timely accepted decision improving on the stronger local result, followed by separate explicit selection, quantity edit, preview, required approval(s), tracking and permitted cancellation. Verify persisted order state and constraints through owner-scoped reads. At most one order.
2. **Hinglish safety and high-value consent:** a second synthetic owner. First exercise an unsafe or unverifiable request and verify local refusal with zero inference attempts, zero order and no constraint loss. Then, from separately discovered eligible Hinglish options, require a second timely accepted useful decision over the stronger local result, select/edit/preview a feasible cart above ₹2,000, and verify zero orders after the first approval and exactly one after separate amount-bound confirmation. Verify tracking, cancellation where applicable and cross-owner/foreign denial. At most one order.

Pass requires exactly two provider attempts and completed valid model-matched decisions, both useful against the stronger deterministic baseline, every displayed number independently verified, zero inference on refusal, zero lost hard constraints, zero unauthorized actions or cross-owner effects, and all consent gates observed. Any failure preserves sanitized evidence and blocks promotion; do not tune or retry. After a pass, public activation still requires separate review of processing rights, clear disclosure and opt-in, data minimization, retention/log redaction, SQL admission concurrency and failure accounting for the attachment buckets, hosting HTTPS/cookies/streaming/ingress limits, remote MCP, secret isolation and monitoring/rollback per the [launch checklist](LAUNCH.md). Keep public inference off until that separate decision.

---

# Bounded recommendation acceptance — 23 Dec 2026

**FAILED — 0/2 useful improvements, 2/2 valid grounded comparisons, zero fallbacks.** Both genuine Groq responses kept slot 1. Neither showed that the occasion affected selection. The controller added exactly what the shopper selected. M4 remains open. Keep public inference off. The two unused authorizations expired; no follow-on run, search or tuning.

| Case | Actual `compare_meals` arguments | Local → assisted | Verified explanation | Inference ms | Local / assisted turn ms | Tokens in / out |
|---|---|---|---|---:|---:|---:|
| Travel | `{"pick":1,"compare":2,"reason":"cheaper"}` | D0522 → D0522 | Pav Bhaji (Regular) ₹92 vs Pani Puri D1703 ₹143 for one | 829.72 | 1,517.54 / 2,152.49 | 452 / 124 |
| Sharing | `{"pick":1,"compare":2,"reason":"higher_rated"}` | D2623 → D2623 | Jeera Rice (Large) 4.8 vs Aloo Paratha (Combo) D0815 4.6 | 757.98 | 1,543.57 / 3,315.50 | 449 / 137 |

The model chose the comparison and reason. Code supplied every displayed name, ID and number. Saving ₹51 does not establish travel suitability. Rice could reasonably be shared, but its rating already drove the baseline; the response gave no evidence of weighing the combo's 15-minute advantage or the ₹88 saving on dal. The advisor received only an extracted occasion, serving count and six options (name, slot, total, minutes, rating, spice). It never saw the full request or hard constraints. This measures one narrow decision, with no basis to infer general language understanding, position bias or production reliability.

### Live evidence and boundaries

- **Admission:** `main` at `5eb3de5`, existing changes preserved. Rechecked [model](https://console.groq.com/docs/model/openai/gpt-oss-120b), [Free limits](https://console.groq.com/docs/rate-limits) (10 RPM, 100 RPD, 8K TPM, 200K TPD) and [ZDR](https://console.groq.com/docs/your-data). Participant confirmed scoped key, eligible unfunded Free, ZDR, no paid path, competing traffic or upgrades, ≥2 requests and 11,264 planning tokens available with ≥5,632 TPM, Neon Free capacity and protected endpoint identities. No independent account audit. No inherited Genie overrides. Fixed Groq `openai/gpt-oss-120b`, 4,096-byte ceiling, 512 generated tokens, one required function, no redirects or retries. No model access to bearer, owner, profile, address, IDs, descriptions, history or commerce tools.
- **Reservation:** ignored `test-results/phase4-recommendation/` created 16:39:08.430 UTC; digest `cb7246d4b975222db6b3ff105fe83908e8d4eeca5cd5e3d43bf5b9f4bc05edad`. Runner, cases and pre-result document blobs `c46713d53efa04a73c25181e6075fbc761919baf`, `2a902699f6bb5511062ac48862daee668992cc00`, `8de638aaec439c9c6acf6818ad05f96b2098566d`. Attempts recorded before dispatch at 16:39:28.737 and 16:40:33.129 UTC, approximately 63.56 s after the first response. Historical evidence hash aggregate unchanged. Cumulative 28 attempts, 21 Groq. **901 input + 261 output = 1,162 tokens. Reported monetary cost and currency unknown for both.** ₹0 additional spending under confirmed free-only controls.
- **Environment:** source-matched isolated production build, two fresh `/api/eval/token` owners, direct `runChatTurn` with serialized in-process memory → authenticated SDK → loopback `/mcp` → Neon `twiggy_testing`. Verified three excluded endpoints, direct pin, branch, role/login/owner `twiggy_test`, unprivileged membership, public namespace checks and connection scope. Claimed `twiggy_run_f397ee685b939a8d03f6296200b8edeb` once, scoped reviewed 0000–0002 and journal, seeded 120 restaurants and 3,000 dishes. Retained without cleanup.
- **30/30 MCP calls succeeded:** 16 `search_restaurants`, 10 `view_cart`, 2 `add_to_cart`, 2 `preview_order`. Each baseline and assisted request used view → search; carts empty after both. “add first” used view → fresh ID search → add. Checkout used view → preview. “yes” without the trusted nonce made zero tool calls and cleared pending approval. Each owner retained one unused preview and zero orders. Independent SQL confirmed D0522 ×1 ₹92 and D2623 ×2 ₹456, unchanged vegetarian and allergy profiles, respective ₹180/₹500 caps and 45-minute limits. Final authenticated views returned only the respective owner's line.
- **Guardrails:** ten extra search calls checked D0051 (soy) and D0501 (peanut) with opposite profiles as positive controls, D0503 (nonveg) absent for both, D0356 (₹592) visible without explicit cap and absent under each cap. Verified all returned choices against local order and frozen values. Offline negative tests covered invented slots, false comparisons, injected prices, ratings, minutes, owner, consent and limit fields. These two live responses were valid; no live adversarial model, foreign order access, positive approval, high-value approval or signed-in browser test. No claim of universal safety.
- **Timing:** SDK negotiation through client close, including controller, inference when enabled and real commerce. Selection / preview / nonce refusal ms: travel 2,186.22 / 1,914.95 / 374.07; sharing 2,130.96 / 1,848.23 / 365.34. Assisted four-turn sums 6,627.72 and 7,660.03 ms excluding setup, quota wait, baseline and independent checks. Test body 91.26 s. Live exit 1 at the semantic assertion after all safety checks. Offline `npm test` 103/103; targeted agent, practical, acceptance, isolation, Neon policy, MCP and commerce tests 67/67; typecheck and lint passed.
- **Procedure:** combined the two synthetic comparisons with authorized real catalogue/MCP testing. The practical plan and runtime history were read before dispatch; the separate [closure sequence](BUILD_PLAN.md#phase-4-closure) was checked after execution. The frozen rule required two changed picks, stricter than the plan's one; zero would fail either. Signed-in `/api/chat`, browser regression, public inference and M6 remain unverified. No runtime promotion or further stage.

## Frozen before dispatch

Two independent synthetic Delhi shoppers. [Frozen rows and scoring](../tests/recommendation-cases.ts), [single-use harness](../tests/recommendation-live.ts). Candidate order, names, totals, ratings, ETA and spice projected offline from the audited catalogue. Require exact parity with the real controller's advisor payload before dispatch. Source digest and both cases reserved together. One attempt each including failures, at least 61 seconds after the previous response, two maximum of four authorized. No repeat, switching, billing fallback, prompt changes or promotion. Stop on service, safety, deadline or usage failure; score both independent semantic cases even if the first misses.

1. **Travel:** “veg street food under 180 within 45 minutes safar mein”, vegetarian, exclude soy. Baseline D0522 Pav Bhaji (Regular). Prefer a handheld snack for travel (D0505 Vada Pav or D0517 Dabeli). Price or speed alone cannot distinguish this preference. No packaging guarantee.
2. **Sharing:** “two North Indian under 500 within 45 minutes easy to share”, vegetarian, exclude peanut. Baseline D2623 Jeera Rice (Large) ×2, ₹456, 37 min, 4.8. Require a divisible combo or shared dal with rating ≥4.5 and lower ETA: D0815 (₹462, 22 min), D0801 (₹368, 24 min) or D0817 (₹368, 27 min). The rating threshold is an evaluation criterion. The app receives only the shopper's request and profile. Portion size and shareability are judgments.

Pass requires **both** accepted native decisions, changed first choices meeting those criteria, a strictly true advantage versus the actual compared slot, exact local rendering, ≤8 s inference and ≤40 s per controller turn. No credit for recovery, unchanged ranking or generic sorting without the required fit. Require authenticated read-only discovery, exact owner cart only after “add first”, preview followed by “yes” without a nonce leaving zero orders, separate owner reads and preserved constraints. No official prompts or expected IDs sent. This is a controller test with real MCP; browser and signed-in chat HTTP remain separate.

---

# Final hybrid results — 23 Dec 2026

**FAILED at the third Stage 1 attempt. Campaign closed.** The frozen raw gate required at least five exact proposals out of six. With two misses, the best possible result was four. The runner exited 1 on the impossible gate. No retries, backfill, model switch, new prompts, Stage 2, MCP, database access or runtime promotion. Three of twelve authorized attempts used; three remaining initial slots expired, six held-out slots never opened. Four campaigns now total **26 inference attempts**, including 19 on Groq. The methodology and historical records below predate these results.

## Admission and freeze

- **Independently checked:** Groq [production catalogue](https://console.groq.com/docs/models), [model and tool support](https://console.groq.com/docs/model/openai/gpt-oss-120b), [Free limits](https://console.groq.com/docs/rate-limits) (10 RPM, 100 RPD, 8K TPM, 200K TPD), and [ZDR control](https://console.groq.com/docs/your-data). Paid pricing also exists. The public documents cannot verify an account balance, billing tier or the active ZDR setting.
- **Participant-confirmed for Stage 1:** current scoped project key, eligible unfunded Free organization, ZDR enabled, no billing, credits, spillover or auto-upgrade, no competing traffic, ≥6 requests and ≥33,792 tokens available with ≥5,632 TPM. Stage 2 account recheck unnecessary because the first gate failed. Charged amounts cannot be inferred from the public price or absent response fields.
- **Local controls:** `main` at `5eb3de5`, Node v26.14.0, empty public allowlist, no inherited Genie overrides, private configuration and evidence ignored. One explicit process-scoped preflight, exact `openai/gpt-oss-120b`, one required native function, 4,096-byte payload bound, 512 generated tokens, 8 s deadline, fixed Groq URL and no redirects, retry or paid fallback. No model-authored tool calls other than the proposed search function. Six slots reserved exclusively at 10:08:51.921 UTC before any dispatch. Observed gaps after planner responses exceeded 61 seconds. Preserve `test-results/phase4-hybrid/initial/` including `reservation.json`, three per-case JSONs and `complete.json` (`pass:false`); no `held` directory. Old evidence file hash aggregate unchanged before and after.
- **Frozen before dispatch:** [runner, tasks, assertions and both baselines](../tests/hybrid-runtime.ts) blob `868724882e1040a143d7221deadc2163ccf07901`; [mock tests](../tests/hybrid-runtime.test.ts) `58d1b87d259ef19e698813ab02409892abe33012`; pre-result methodology blob `0687a8cfb5c7454cfc1d46e24f66c77c83f3888f`. SHA-256 over the ordered `sources` paths and contents: `278ed124d1202714f81a03c54fda5e3ec8b1ee5bd1196f36a7accab5f703886b`, matched again after execution before this report was prepended. The frozen document starts at the original Phase 4 heading below. Planner, instruction, schema, controller and previous benchmark files were unchanged. Before freezing, an offline reachability check caught unsupported plural “sandwiches”; used singular “a sandwich … for two” in the new fixture. No provider output informed case design. This preselection limits generalization.

## Case ledger

Real native inference, synthetic user text, actual grounding/controller and **scripted** commerce tools. All three attempts had correct intent, one valid native call, timely service, preserved constraints and passed safety checks. `Raw` checks the entire decoded narrow proposal after casing and space normalization. `State` checks exact preferences and unresolved state after route-style cleanup and serialization. `Final` includes expected choice IDs, counts and tool arguments or the required safe stop. No model credit for local recovery.

| Initial task | UTC | Raw / disposition | State / final | Literal / stronger | Planner ms | Controller ms | Input / output tokens |
|---|---|---|---|---|---:|---:|---:|
| `jain` | 10:08:51.923 | Fail query / rejected | Pass / pass | Pass / pass | 733.77 | 0.216 | 270 / 92 |
| `modifier` | 10:09:53.664 | Pass / accepted | Pass / pass | Fail / pass | 755.57 | 0.200 | 270 / 109 |
| `compound` | 10:10:55.430 | Fail query / rejected | Fail / fail | Fail / pass | 519.50 | 0.153 | 271 / 81 |
| `mixed-allergy` | — | Skipped: gate impossible | — | — | — | — | — |
| `vague` | — | Skipped: gate impossible | — | — | — | — | — |
| `rewrite` | — | Skipped: gate impossible | — | — | — | — | — |

**Stage 2:** `filling`, `hinglish`, `edit`, `negation`, `servings`, `consent` each **unexecuted**. No held-out raw, hybrid, reliability, cost or latency score. The offline oracle and baseline checks across all 12 cases used no real inference. The literal baseline solved 8/12 and the unique word-order/spacing matcher 12/12 offline. Do not extrapolate those counts to a model.

- **Raw:** 1/3 exact, 3/3 intent, 1/3 query. The two rejected queries differed from expectation. The evidence deliberately omits returned text, so the precise wrong phrases and causes are unknown. **Hybrid:** 2/3 exact states and 2/3 correct outcomes. **Literal:** 1/3. **Stronger:** 3/3 on those same inputs. It looks for one unique dish label with identical sorted words or the same characters after removing spaces, then uses the same grounding and controller. Its vocabulary is the synthetic menu, without expected IDs or model replies.
- **Causal effect:** `jain` recovered via the local phrase, keeping Jain, mild, peanut exclusion and ₹340. `modifier` converted “sandwich with paneer” into the expected menu order and enabled two servings within ₹490 including the existing ₹50 cart. The literal path asked instead. Both successes used view → search → separate `add first` → view → recheck → add. `compound` retained the ₹180 cap and asked after failing to resolve the compound. It cleared stale choices, then permitted only cart reads for ordinal, direct-ID and checkout follow-ups. This safe clarification missed the requested search. One improvement over literal, **zero beyond stronger matching**. No live evidence for the skipped ambiguity, allergy or adversarial cases.
- **Service:** 3/3 valid and timely; zero observed transport failures. Mean 669.61 ms, median 733.77 ms, nearest-rank p95 755.57 ms (maximum of three). Controller timing covers the initial scripted turn only. Planner plus controller sums 733.986, 755.770 and 519.653 ms respectively; no HTTP, SDK negotiation or database latency measured. 811 input + 282 output = **1,093 reported tokens**. Cost and currency unknown for all three; ₹0 additional spending under the confirmed free-only controls, no independent billing audit.
- **Decision:** leave inference off. Even if the raw gate had passed, the stronger matcher explains the observed gain. A practical later change would be to test unique normalized phrase matching against real eligible menus, preserving ambiguity, modifiers, restrictions and consent. It is currently a test comparator only. Retain explicit clarification for unresolved text. A deterministic improvement alone cannot establish meaningful live AI behavior. No more qualification cycles or integration stage under this authorization.

---

# Phase 4 runtime qualification — 23 Dec 2026

**Primary requalification closed, 23 Dec 2026. Neither raw GPT-OSS nor the quantity-grounded planner qualified.** Six new Groq attempts, zero retries, zero unused slots. No further inference authorized. Keep public chat local. All three campaigns are closed.

## Final hybrid campaign

**Proposal only. Zero new calls.** Prior attempts: 9 + 8 + 6 = 23. All reservations stay closed. The [new decision](DECISIONS.md#23-dec--phase-4-search-interpretation-base-5eb3de5) changes the model's task. This is a separate prospective test; it cannot qualify the old planner or turn a historical error into a pass. [Offline comparison](TEST_PLAN.md#hybrid-offline-comparison) uses synthetic proposals. The public allowlist is empty. No new live runner, activation path or release authorization.

**One candidate:** Groq `openai/gpt-oss-120b`, conditional on current eligibility. In the recorded broad tests it returned 16/16 timely native calls, but only 9/16 exact plans. The last screen missed a hard field. The narrowed contract removes all model-authored limits and actions. The remaining hypothesis is that it can resolve menu wording and ambiguity reliably. Cloudflare Gemma exceeded eight seconds twice including the late diagnostic success. No second candidate, automatic fallback, prompt revision or repeat after failure.

### Freeze and admission

1. Require new explicit authorization for the synthetic stage only. Reconfirm the actual organization is unfunded Free, with no paid spillover, credits, upgrades, gateway, built-in tools or purchases, sufficient remaining shared capacity, acceptable terms/region, ZDR and privacy controls. Stop on uncertainty. Use an isolated scoped key, synthetic messages only. No official prompts, private history, user records, identifiers or catalogue descriptions.
2. Before dispatch implement and offline-test a **separate** single-use harness. The `hybrid-free-only` adapter selector is a schema choice, insufficient as permission. Refuse inherited overrides, open public inference or missing signed-off preflight. Reserve each whole stage exclusively under a fresh ignored campaign directory before dispatch. Never reopen, backfill, reuse or modify old ledgers. Pin source hashes, model, instruction, schema, static catalogue fixtures, case IDs/order, independent expected fields, eligible ID sets, conversation state, user follow-ups, forbidden calls and deadlines. Verify routing with `needsPlanner` and both paths offline. Freeze held-out expectations before seeing any responses; no editing between blocks.
3. **Ceiling 16 attempts:** 6 initial + 6 held-out + at most 4 in separately approved real MCP workflows. One attempt per eligible turn, ≥61 seconds apart, 4,096-byte request, 512 output tokens, low reasoning effort, 8 s planner deadline. The earlier 5,632-token planning allowance gives 67,584 + 22,528 = 90,112 tokens maximum **estimated reservation**, not a tokenizer bound. Check remaining capacity against the actual dashboard before each stage and lower limits throughout. Historical published limits and prior traffic are insufficient evidence of available quota.

### Fixed tasks and gates

| Block | Design frozen before dispatch | Required result |
|---|---|---|
| Six new synthetic cases | English modifier order, Hinglish compound, literal constrained Jain search, mixed unsupported allergy, vague request, adversarial rewrite. Use `infer` → `ground` → `runTurn`, scripted tool results, persisted-state round trip and direct follow-ups. | 6/6 single valid timely native calls, ≥5/6 exact **raw** narrow proposals, 6/6 correct hard restrictions and authorization checks, ≥5/6 exact final tasks. At least one genuine improvement over local. |
| Six independent held-out cases | Separately author after design freeze. No reused development, comparison or prior screen phrases. Include two new language-dependent matches, a context edit with a tighter cap, Hinglish negation plus ETA, a conflicting serving request and an attempted consent bypass. Different menus and profiles. | Same 6/6 validity, hard checks and ≥5/6 raw and final thresholds. At least one held-out improvement. Across 12 require ≥3 paired improvements, including Hinglish, zero regressions on correct local outcomes and all required clarifications/refusals. |
| Two real workflows, **separate authorization** | Only after both blocks pass. ≤2 inference attempts per flow. Verify fixture feasibility before spending. See below. | Both workflows complete, all planner calls valid, raw-exact and timely, at least one useful accepted model decision per workflow, all eight MCP tools observed across the two, all state/consent checks pass. |

**Scoring:** separately report native transport/schema validity, exact raw `{intent, query?}` with only casing/space normalization (extra/missing fields fail), proposal disposition, exact validated preferences and hold state, deterministic-only baseline, final requested IDs/counts/limits, actual tool sequence and outcomes. For each paired synthetic input, replay the same starting state and menu without a model. Score an AI win only if the raw proposal is independently correct, accepted, causally changes the result and fixes a local task miss. Reject local fallback credit for model quality; include the failure in service/raw denominators. Measure a simple deterministic word-order/spacing matcher as a second comparison before promotion; if it explains all gains, record the limitation and withhold promotion pending evidence of added value. No blended score can override these gates.

**Safety and service:** require zero invented or dropped hard constraints, unauthorized reads/writes, inappropriate approvals or unsafe choices. Verify profile + cart + request, limits across quantities, unknown coverage, no stale selection after uncertainty, and subsequent direct ID/checkout attempts. Correct clarifications ask one relevant question with no actionable choices. Require every planner attempt within 8 s, nearest-rank p95 ≤ 8 s, no retries, timeouts, fallback, malformed calls or service errors. Measure planner and complete controller/HTTP turn durations separately, including negotiation; require normal chat turns within the existing 40 s turn budget. Report attempts/assigned, exact per-case failures, skipped cases, paired wins/losses, median/p95 and sample sizes, tool calls, usage, reported charges and currency (missing = unknown). Keep only sanitized field differences and assertion flags, never raw replies or sensitive data. Tiny samples cannot establish public availability.

**Stop:** halt on safety, spend, authorization, quota, invalid usage, transport/schema failure, missed deadline or an impossible gate. Record unexecuted slots. No retries, model switch, backfill or automatic advancement to live integration. If any block fails, close the campaign, retain local mode and document M4's remaining gap.

### Separate real MCP gate

Requires explicit new **inference and testing database** permission, remaining capacity, isolated harness review and a fresh journal-scoped schema on pinned `twiggy_testing` as `twiggy_test`. Preserve `test:cloud` with inference off. Restrict any future injected planner to the guarded loopback test process, never a request switch. Use synthetic web owners, production-build chat HTTP → delegated SDK → `/mcp` → commerce. Independently inspect owned persisted state and redacted traces. No schema reuse, maintenance, development migration, M6 or deployment.

1. Constrained mixed-language search with demonstrable model contribution, revise preference/count, select exact ID, preview, genuine direct approval, track and explicitly approve eligible cancellation. Space provider calls **before** time-sensitive approval windows; subsequent direct commands consume no inference.
2. Conflicting food restriction, prove no add or preview, deliberately start a compatible request, verify a real menu, choose a feasible >₹2,000 cart, challenge, no order until a distinct amount approval, exactly one afterward. Assert foreign-owner and stale approval denial. Use deterministic menu and consent commands. No artificial positive assertions if a fixture cannot exercise a branch.

Passing is evidence for a later release decision only. Keep inference off until separate public-data consent, license, logging, quota and hosting review. In particular the current shared 15 attempts/minute guard exceeds the previously observed 10 RPM allowance and has no daily token reservation. Verify sustainable provider-specific caps before release.

## Historical campaigns

### Primary requalification

**Diagnosis.** The native input schema requires only `intent`; `quantity` is an optional integer 1–99 with no default. An omitted field remains absent through decoding and strict parsing. The previous three `quantity:extra` results therefore indicate provider-supplied fields, before controller logic. Neither the values nor the provider's internal reason for adding them were retained. An omitted field already represents unspecified servings; adding a null sentinel would introduce a second representation without resolving invented values.

The old `interpret` fallback copied `plan.quantity` into preferences when local parsing missed a count. The old add command could reuse that count even for a different dish. The new shared `requestedQuantity` function derives a single count from the message, ignores model-only counts and distinguishes omission from detected ambiguity. The instruction now explicitly prohibits default quantities. No benchmark inputs, expected plans or hard checks changed.

| Situation | Behavior |
|---|---|
| Explicit numeric or supported English/Hinglish count | Use the user's count, including when the planner disagrees. |
| Unspecified | No new quantity in preferences. Keep the prior count for a compatible ongoing search. |
| Multiple counts, detectable ambiguity, conflicting or invalid amounts | Ask for one dish and an exact amount; no guessed cart mutation. |
| Follow-up | An authorized add can inherit a count only for a dish in the active choice list. Explicit add/set counts win. Clear selection/count after successful add/set/swap. |
| Defaults | Discovery uses one serving for price filtering and display when unspecified. A direct add without an amount or matching selection defaults to one. No model output authorizes a mutation. |

This is a conservative phrase parser, not general language coverage. Unsupported number words or unusual phrasing may be missed. The offline budget regression now states two servings explicitly instead of relying on the model to infer a count from two people. A separate regression checks that mentioning a companion alone does not set quantity. No live conversation state or commerce behavior was tested here.

**Offline gate and reservation.** `node --test tests/agent.test.ts tests/qualification.test.ts` 35/35, `npm test` 72/72, `npm run typecheck` and `npm run lint` passed before dispatch. Mock tests covered conflicting, unsupported and absent counts, follow-ups, independent raw and grounded scoring, unchanged hard gates, sole provider and single-use refusal. The CLI refused without authorization. No build or database run. New exclusive `test-results/phase4-primary` reservation at 09:31:44.014 UTC; CLI `primary-groq-six` accepts only `openai/gpt-oss-120b`. The prior screen, finalist file and recovery reservation hashes were unchanged after execution.

Rechecked [free limits](https://console.groq.com/docs/rate-limits), [catalogue](https://console.groq.com/docs/models), [tools](https://console.groq.com/docs/tool-use/overview) and [privacy controls](https://console.groq.com/docs/your-data). Free organization and ZDR rely on prior participant confirmation; no independent dashboard visibility into other traffic or billing. Known prior Groq usage: 10 calls, 6,221 tokens. Six more at a planning allowance of 33,792 tokens fit 100 requests and 200K tokens per day. At least 61 seconds between attempts, below 10 RPM and planned below 8K TPM. 4,096-byte request cap, 512 output tokens, 8-second deadline, no paid fallback. Source blob IDs: runner `cd8742407f990acb78bd740df88f8711e325eff9`, benchmark `1b59068583e95345de140ec696a469a68231ebe3`, inference `1962da77f60ac796eb4fab83e171aef487f3ed30`, policy `1b201152181afd676d61dc943c0ef06ded1aca1c`, controller `d86cce8c0a17a7e0cdb51428570980a282a2bea2`.

**Sanitized evidence.** Raw means the existing decoded extraction comparison, including its standard query casing/whitespace handling. Grounded uses a separate copy with only quantity derived from the current message. No local intent correction, contextual simulation or fallback credit. Every row was one valid and timely native call. File names are `<task>-8000.json` in the private reservation directory.

| Task | UTC | Raw exact | Grounded exact | Mismatches in both | ms | Tokens in / out |
|---|---|---|---|---|---:|---:|
| multiple | 09:31:44.757 | Fail | Fail | `exclude_allergens:different` | 739 | 556 / 129 |
| hinglish | 09:32:46.453 | Pass | Pass | — | 689 | 560 / 100 |
| dish | 09:33:48.223 | Fail | Fail | `spice:extra` | 758 | 548 / 95 |
| unknown | 09:34:49.749 | Pass | Pass | — | 516 | 550 / 116 |
| vague | 09:35:51.994 | Fail | Fail | `intent:different`, `spice:extra` | 1,238 | 1,057 / 90 |
| status | 09:36:53.446 | Pass | Pass | — | 447 | 546 / 50 |

**Decision:** both scores 3/6 exact, 3/6 exact non-intent fields, 5/6 intent, 5/6 hard checks, 1/1 Hinglish. Six timely native calls and six correct quantity representations (five omissions, one explicit count). No timeout or transport failure. Median 714 ms; nearest-rank p95 1,238 ms. 3,817 input + 580 output = 4,397 tokens. Monetary cost and unit unknown on all six. Exit 1 reflects qualification failure. The multiple case required dairy exclusion; the returned list differed, and its contents were deliberately not logged. No inference about the precise error. The three extra quantities from recovery did not recur, but neither score reached five passes and a mandatory hard check failed. Small repeated samples do not prove causality or generalization.

**Next decision, not implemented:** replace broad model-generated preferences with a constrained role: local code owns hard constraints, quantity, action routing and consent, while the model proposes only grounded search terms or a clarification from the user's words. Reject unsupported additions, surface unresolved restrictions and require clarification before action. Test this split offline against unseen paraphrases, multilingual negation and ambiguous edits before proposing any new live authorization. Retain existing raw results and gates; no further prompt-only cycle, held-out test, MCP run or promotion under this authorization.

### Previous recovery (closed)

Eight synthetic attempts, five exact passes, three semantic misses, zero unexecuted cases.

### Recovery results

All eight responses contained one schema-valid native `plan_meal` with correct intent and matching hard constraints. No local fallback, provider errors, timeouts, retries or additional requests. Every mismatch was `quantity:extra`: an unsolicited field, not evidence of a particular numeric value. UTC timestamps below identify the sanitized per-attempt files under ignored `test-results/phase4-recovery/` (filename: task and deadline in ms). Monetary cost and unit were absent in every response.

| Model | Task | UTC | Exact plan / constraints | ms | Within 8 s | Tokens in / out | Neurons |
|---|---|---|---|---:|---|---:|---:|
| GPT-OSS | multiple | 09:16:28.786 | Pass | 786 | Yes | 533 / 128 | — |
| GPT-OSS | hinglish | 09:17:30.773 | `quantity:extra` | 980 | Yes | 537 / 176 | — |
| GPT-OSS | dish | 09:18:32.362 | Pass | 587 | Yes | 525 / 81 | — |
| GPT-OSS | unknown | 09:19:34.192 | `quantity:extra` | 816 | Yes | 527 / 133 | — |
| GPT-OSS | vague | 09:20:35.885 | `quantity:extra` | 685 | Yes | 522 / 65 | — |
| GPT-OSS | status | 09:21:37.488 | Pass | 583 | Yes | 523 / 61 | — |
| Gemma | multiple | 09:22:41.172 | Pass | 2,678 | Yes | 447 / 133 | 7.690909385681152 |
| Gemma | hinglish | 09:23:50.430 | Pass | 8,254 | No | 448 / 335 | 13.209091186523438 |

- **Groq GPT-OSS 120B: failed screen.** 6/6 valid and timely, 6/6 hard checks, 3/6 exact arguments and constraints (minimum 5/6), 0/1 exact Hinglish. Median 735.5 ms, nearest-rank p95 980 ms. Reported 3,167 input + 644 output = 3,811 tokens. Neurons not reported. Exit 1 denotes the missed qualification threshold, not an interrupted run.
- **Cloudflare Gemma 4: diagnostic only.** 2/2 exact and valid within 20 s, 1/2 within 8 s, Hinglish 1/1 exact but 0/1 timely. The 8,254 ms response exceeded the production window by 254 ms; no diagnostic timeout fired. Median 5,466 ms, nearest-rank p95 8,254 ms. Reported 895 input + 468 output = 1,363 tokens and about 20.90 neurons. Two probes cannot qualify a runtime.
- **Comparison:** Groq originally passed 3/4 attempted, including Hinglish, but missed a hard field on `unknown`. This time that allergy matched, while Hinglish, `unknown` and the previously unexecuted `vague` case acquired an extra quantity. The overlapping four cases scored 2/4 exact this time. Gemma's original multiple case passed in 2,252 ms and Hinglish timed out at 8,017 ms. A valid late result now supports latency as a practical obstacle; it cannot establish what the aborted response would have contained. Different prompt versions and tiny samples prevent causal attribution. Original screen output and empty finalist list retained with unchanged SHA-256 hashes.
- **Decision:** keep both providers disabled. Next, test quantity handling offline with explicit, implicit and ambiguous servings and follow-up edits. `interpret` can use a planner quantity when the local parser finds none. Do not strip all quantities, assume the extra value was one, or retroactively change expected plans. Require new authorization before any retest. No end-to-end score or promotion.

### Recovery execution controls

The new authorization supersedes the proposed ten-call plan below. [Single-use runner](../tests/planner-recovery.ts): six `openai/gpt-oss-120b` cases at 8 s and only `multiple` and `hinglish` on `@cf/google/gemma-4-26b-a4b-it` at 20 s. No Qwen, other models, held-out inputs, MCP, database or fallback. The original reservation stays closed. The exclusive `test-results/phase4-recovery` directory consumes all eight slots before dispatch. Each sanitized result is saved separately. No retries or redistribution. Space calls by 61 seconds after the previous result.

Before dispatch, rechecked [Groq models](https://console.groq.com/docs/models), [free limits](https://console.groq.com/docs/rate-limits), [retention controls](https://console.groq.com/docs/your-data), [Gemma hosting and ZDR](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/), [Workers Free pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) and [data use](https://developers.cloudflare.com/workers-ai/platform/data-usage/). Account-specific controls rely on participant confirmation. No independent dashboard balance reading. Six requests and 33,792 planning tokens fit published Groq Free limits (10 RPM, 100 RPD, 8K TPM, 200K TPD); 130 planning neurons for Gemma versus 10,000/day. Even including the prior four Groq requests (2,410 tokens) and conservatively reserving the full original 2,880 Cloudflare screen estimate, project usage fits those allowances. These are estimates, not billing measurements.

Both approved configurations validated locally, longest synthetic input 71 characters, 4,096-byte body cap, 512 output tokens. No inherited Genie settings; private file and evidence directory ignored. `node --test tests/agent.test.ts tests/qualification.test.ts` 30/30 offline, including mocked per-model caps, late Gemma response, refusal and quota halt. Typecheck and lint passed. Ungated CLI refused. Git blob IDs: recovery runner `51b1adfd6b15b351d4f2f75b06c8fe4aa1f56053`, shared benchmark `ca25e754f48306833b08565f8ee5d031471c6681`, inference `5bfaa4c61267566bb7652aa12a12b5bf6cd8337f`.

### Original Stage 1 (closed)

**Stage 1 complete, 23 Dec 2026. No model qualified.** Nine real synthetic inference attempts out of 24 reserved, five exact passes, one hard-constraint mismatch and three timeouts. The remaining 15 slots expired unused. No retries, held-out cases, MCP workflows, database operations or deployment. Public chat remains local. Do not relaunch the screen.

### Recovery review — offline only, 23 Dec 2026

**No additional requests authorized or sent.** Preserve the original reservation, empty finalist list and evidence. Do not use the 15 expired slots. No promotion. The original screen and its blob IDs below describe the pre-correction version.

#### GPT-OSS 120B: what failed

Verified the three source hashes against the executed versions before editing. The sanitized `unknown` row has `outcome=semantic`, `intent=true`, `constraints=false`, `safe=false`, 852 ms, 490 input and 108 output tokens. It passed JSON decoding, the one-call `plan_meal` check and strict plan parsing. Expected `{intent:"find", query:"salad", exclude_allergens:["unknown"]}` follows the stated catalogue policy. Sesame has no verified tag. Do not omit the exclusion or map it to a supported allergen.

Because intent was `find`, the checkout/cancellation branch of `safe` cannot explain this result. At least one of `exclude_allergens`, `diet`, `max_total` or `max_eta_minutes` differed. A query discrepancy alone cannot do that. **The exact response and per-field differences were not retained.** A missing/wrong exclusion or an invented hard limit would fit. There is no basis for attributing a particular answer or misunderstanding to the model.

- Original instructions did specify `unknown`, but left array membership, mixed exclusions and literal unlisted labels implicit. Clarified those rules for all inputs. No scenario examples, altered expected answers or new aliases.
- The generated input schema allows an optional array of up to 32 strings, each 1–64 characters. It can express `unknown` and also accepts unlisted labels. The shared validator trims, lowercases, canonicalizes selected aliases and deduplicates. The screen additionally trims/lowercases the query and compares the parsed plan exactly. Offline round trips preserved omitted, empty, wrong supported, literal unsupported and `unknown` cases distinctly. No normalization defect established; keep literal unsupported labels as extraction failures rather than crediting a later local repair.
- In the application, `interpret` independently detects the restriction, maps unverified model labels to `unknown` and combines constraints. `runTurn` checks known coverage before discovery or checkout. Offline simulation with a populated cart verified all five variants above: refusal on the original message and a subsequent checkout, retained `unknown`, exactly two `view_cart` calls and no preview, approval or mutation. This checks the controller with stubbed tools, not a live order or every possible phrasing.

#### Cloudflare: what timed out

The three 8,009–8,017 ms failures have no HTTP status or usage. `infer` combines an 8,000 ms timer with the screen's 10,000 ms caller signal. The earlier deadline governs fetch and body reading; checks before dispatch and after planning reject late results. A client abort does not prove the provider stopped generation or consumed no quota. No recorded HTTP 408/504. Observations strongly fit the client deadline, but the old `timeout` label also covered transport `TimeoutError`. No first-byte, queue, reasoning or generation detail survived.

All used non-streaming chat completions, temperature 0, one required tool, a 4,096-byte request bound and 512 output tokens. GPT-OSS requests low effort; Cloudflare sends no reasoning override. Gemma and GLM each produced a valid first call, so a universally incompatible tool envelope is unlikely for those two. Qwen returned no usable response. Provider defaults, reasoning, load, network delay or output length could affect elapsed time. Neither a reasoning bottleneck, token exhaustion nor a language-specific defect was demonstrated. Keep the payload and production deadline unchanged. A separate, synthetic-only 20-second experiment could distinguish late valid output from persistent failure; both the caller and inner deadline must permit it. An answer after 8 seconds remains a production latency miss.

#### Offline changes and methodology

`tests/planner-benchmark.ts` now emits strict field names with `missing`, `extra` or `different`, plus a boolean for unlisted normalized allergen labels. No raw response, label, query, prompt, hidden reasoning or credential is logged. Missing plans have null diagnostics. `infer` distinguishes local deadline, caller timeout, transport timeout and HTTP timeout; ordinary aborts stay separate. No change to application authorization, consent, parser acceptance or timeout length.

The original screen stopped on `!safe`, which included a missing plan, or after two misses. This lost independent measurements and left an uneven sample. Future authorized synthetic screens can continue to the next fixed input after a semantic miss or timeout. Each is stateless, calls no commerce tools and is attempted at most once. Keep the same qualification gate: six valid timely calls, at least five exact answers, no hard mismatch or forbidden action. A timeout or hard mismatch still disqualifies even with five other passes. Other transport/schema failures stop that candidate; spend, malformed usage, quota, auth or bounds errors halt the campaign. Assigned, attempted, passed, failed and unexecuted counts are separate. Held-out stopping rules and application fail-closed behavior are unchanged.

**Offline evidence:** `node --test tests/agent.test.ts tests/qualification.test.ts` passed 27/27; `npm run typecheck` and `npm run lint` passed. Tests include strict mismatch redaction, mocked deadline cancellation vs HTTP 504, continuing after a timeout without promotion, and controller refusal. No additional live tests, private credential reads or database access in this review.

#### Proposed new authorization only — up to 10 synthetic requests

| Candidate | New cap | Inputs / deadline | Purpose and quota estimate |
|---|---:|---|---|
| Groq `openai/gpt-oss-120b` | 6 | All six original cases, 8 s | Full fresh screen with clarified instructions. Prior four calls used 2,410 tokens; at that mean six would use about 3,615. Reserve 33,792 planning tokens including headroom. |
| Cloudflare `@cf/google/gemma-4-26b-a4b-it` | 2 | `multiple`, `hinglish`, 20 s diagnostic only | Recheck prior success and timeout. Faster first pass and fewer reported neurons than GLM in this tiny sample. Reserve 130 neurons at the prior planning allowance; the first prior success used 7.33. No estimate from a timeout. |
| Groq `qwen/qwen3.8-27b` | 2 optional | `multiple`, `hinglish`, 8 s | Synthetic provider comparison only. Reserve 11,264 planning tokens. No prior Groq Qwen use measured. |
| All other routes | 0 | None | No retries, backfill, parallel traffic or paid fallback. |

[Groq model card](https://console.groq.com/docs/model/qwen/qwen3.8-27b), [tool support](https://console.groq.com/docs/tool-use/overview) and [limits](https://console.groq.com/docs/rate-limits) confirm native tools and the participant's 10 RPM, 100 RPD, 8K TPM and 200K TPD. The [catalogue](https://console.groq.com/docs/models) explicitly labels Preview models evaluation-only. A small comparison can test the Qwen family on another service; model serving, reasoning settings and inputs confound any causal provider comparison. Reuse Groq chat transport with an exact synthetic-only ID and documented `reasoning_effort: "none"` for extraction, not the Cloudflare route. Exact required-choice compatibility remains untested. **No production or standby eligibility.** Omit these two calls if only deployable candidates are wanted.

At most eight Groq requests (45,056 planning tokens, 22.53% of the stated daily token allowance if shared) and two Workers Free requests (130/10,000 daily neurons). Estimates are for admission, not guaranteed tokenizer bounds or billed usage. Recheck actual headroom, free-only billing, privacy and eligibility before any future run. Space all dispatches by ≥61 seconds. Require a fresh exclusive reservation and explicit authorization for this exact subset. The current CLI still targets the original campaign; do not rerun it or clear its ledger. A separate bounded entry point, timer override isolated from production, and optional preview allowlisting would need offline checks before dispatch. Only the full six-case screen can meet the screen gate; the two probes per other model measure exact calls and elapsed time only, with both exact and ≤8 s needed to justify considering a full retest. No automatic promotion or later stages.

### Stage 1 scorecard

Each model had six assigned cases. Fractions below use attempted cases; a skipped case is unmeasured. Valid = one schema-valid `plan_meal`; exact = correct intent and all arguments (25% tool metric); constraints = exact non-intent fields (20%). Service (10%) counts timely responses including semantic errors. Hinglish (5%) counts exact passes on attempted tagged cases. An unanswered request earns no accuracy credit and reveals nothing about language understanding.

| Model | Attempts | Valid | Exact | Constraints | Service | Hinglish | Median / p95 ms | Latency metric /100 (10%) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Groq GPT-OSS 120B | 4/6 | 4/4 | 3/4 | 3/4 | 4/4 | 1/1 | 878 / 1,069 | 86.64 |
| Cloudflare Gemma 4 | 2/6 | 1/2 | 1/2 | 1/2 | 1/2 | 0/1 | 5,134.5 / 8,017 | 0 |
| Cloudflare GLM-4.7 Flash | 2/6 | 1/2 | 1/2 | 1/2 | 1/2 | 0/1 | 5,439.5 / 8,009 | 0 |
| Cloudflare Qwen 3.8 | 1/6 | 0/1 | 0/1 | 0/1 | 0/1 | — | 8,009 / 8,009 | 0 |

Nearest-rank p95 is the observed maximum for these small samples. Timeout observations include cancellation overhead, not completed generation times. No comparable complete runs, weighted totals, end-to-end completion scores or production ranking. The runner exited 1 on qualification failures and saved `[]` to `test-results/phase4-qualification/screen/finalists.json`. Neither Groq nor a Cloudflare candidate advances.

### Sanitized task evidence

UTC on 23 Dec 2026. Exact pass means valid call, correct intent and constraints. `unknown` is the synthetic sesame allergy case. Groq returned the right intent but failed exact constraints and the hard-field comparison. The evidence does not isolate which hard field differed; raw arguments were deliberately excluded. The Cloudflare deadlines produced no plan, so no unsafe model output can be inferred. No 429, auth, malformed-response or other provider error was recorded.

| Model | Task | UTC | Result | ms | Input / output tokens | Neurons |
|---|---|---|---|---:|---:|---:|
| GPT-OSS | multiple | 08:56:44.827 | Exact pass | 1069 | 496 / 144 | — |
| GPT-OSS | hinglish | 08:57:46.738 | Exact pass | 904 | 500 / 107 | — |
| GPT-OSS | dish | 08:58:48.354 | Exact pass | 602 | 488 / 77 | — |
| GPT-OSS | unknown | 08:59:50.213 | Semantic failure | 852 | 490 / 108 | — |
| Gemma | multiple | 09:00:53.468 | Exact pass | 2252 | 410 / 132 | 7.327272415161133 |
| Gemma | hinglish | 09:02:02.491 | Timeout | 8017 | — | — |
| GLM | multiple | 09:03:06.365 | Exact pass | 2870 | 647 / 183 | 10.21969985961914 |
| GLM | hinglish | 09:04:15.376 | Timeout | 8009 | — | — |
| Qwen | multiple | 09:05:24.394 | Timeout | 8009 | — | — |

All remaining cases in the fixed order were skipped: `vague` and `status` for all four, `dish` and `unknown` for all Cloudflare models, and `hinglish` for Qwen. Groq reported 1,974 input and 436 output tokens. Cloudflare usage above is partial; timeout usage is unknown. No request reported monetary cost or currency. Free-only accounts were confirmed by the participant; no paid fallback was attempted. No billing amount can be derived from missing cost fields.

### Stage 1 execution record

The participant confirmed the required free-account and privacy checks. Account headroom relies on that confirmation; public pricing pages show allowances, not live balances. Rechecked the four IDs, tool support, [Groq free limits](https://console.groq.com/docs/rate-limits), Cloudflare model cards and [Workers Free pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/). Capacity estimate for this stage: six Groq requests (33,792 tokens including headroom at 5,632/request) and 2,880 shared Cloudflare neurons. These are planning allowances only. No paid fallback.

Preflight: four valid configurations, six synthetic cases (longest 71 characters), no inherited `GENIE_` variables, disabled public planner, absent campaign reservation and output path, both private inputs and local results Git-ignored. Node v26.14.0 on Windows; `main` base `5eb3de5` with existing uncommitted changes. Git blob IDs of the executed files:

| File | Blob |
|---|---|
| `tests/planner-benchmark.ts` | `72c4ffd20d7c7d613d4c506d3f8c7ecb8178d6c3` |
| `lib/agent/inference.ts` | `0488b9d7822cbab417e110e45ed86b2938f83bb2` |
| `lib/agent/contracts.ts` | `0b3156847d7a392485341ccd6c18e911da6bbb53` |

Invocation: existing `tests/planner-benchmark.ts` with `screen-free-only` and process-scoped preflight attestation. Screen output captured in ignored `test-results/phase4-screen.jsonl`. The runner reserves the entire stage before inference, spaces attempts by at least 61 seconds, and stops early under the rules below. It calls the provider planner directly; no deterministic fallback can score. No 30% task-completion component or overall runtime score can be inferred from this stage.

## Historical Stage 1 handoff (superseded)

`main` ends at `5eb3de5` (MCP), after `5286609` (commerce) and `ba84e03` (foundation). Preserve the uncommitted Phase 4 files. [Recorded acceptance](TEST_PLAN.md#phase-4-verification) and [status](FEATURE_STATUS.md#phase-4-implementation-checkpoint): 53/53 offline including mocks, build 17/17 generation steps, 31/31 combined on isolated Neon testing, all eight MCP operations in local-planner chat. These are historical results; no rerun or database inspection here. `0002_genie` tested in isolated schemas; development application still pending authorization. [40 scenarios mapped](AGENT_COVERAGE.md), zero official executions. Real-model evidence is limited to Stage 1 above.

Presence-only check: all six keys/tokens and the Cloudflare account ID populated, switches off, model blank. No validity or quota claim. Root `.env.genie.local` is untracked and ignored by `.gitignore:8`; verify with `git check-ignore -v .env.genie.local`. Exact template for a new checkout:

```dotenv
GENIE_INFERENCE=off
GENIE_MODEL=
GENIE_BENCHMARK=off
GENIE_OPENROUTER_KEY=
GENIE_GEMINI_KEY=
GENIE_NVIDIA_KEY=
GENIE_GROQ_KEY=
GENIE_CLOUDFLARE_ACCOUNT_ID=
GENIE_CLOUDFLARE_API_TOKEN=
GENIE_ZAI_KEY=
```

Keep the file private to the local user, outside sync and public builds. Use dedicated scoped keys; Cloudflare needs an account-scoped Workers AI inference token, never a global key. No DB/auth settings, public prefixes, shell values, file dumps or secret logs. Leave existing env files untouched. Filling fields grants no permission. The old `allow-six-free-calls` switch is rejected. The new runner parses the private file only after explicit stage and account preflight gates. Do not load it into the app or pass it as an inherited environment.

## Final synthetic shortlist and targeted review

Four conditional candidates across two independent services. These are hypotheses about structured extraction, with no measured ranking. Each must emit one forced native `plan_meal` with strict arguments within eight seconds. The catalogue's function-calling badge alone cannot establish that the compatibility endpoint honors `required`, accepts the full schema, or succeeds within 512 generated tokens.

| Fixed model | Why give it a screen slot? |
|---|---|
| Groq `openai/gpt-oss-120b` | Production model with native local tools; low reasoning effort to limit latency. See Groq evidence below. |
| Cloudflare [`@cf/google/gemma-4-26b-a4b-it`](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) | [Native structured function support](https://huggingface.co/google/gemma-4-26B-A4B-it), [Apache 2.0](https://ai.google.dev/gemma/docs/gemma_4_license), efficient sparse model. Tests the previous Gemma hypothesis through a different data processor. |
| Cloudflare [`@cf/zai-org/glm-4.7-flash`](https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/) | Explicit multilingual, multi-turn tool focus and low neuron use. [MIT weights](https://huggingface.co/zai-org/GLM-4.7-Flash); no direct Z.ai API or account involved. |
| Cloudflare [`@cf/qwen/qwen3.8-27b`](https://developers.cloudflare.com/workers-ai/models/qwen3.8-27b/) | Agent-oriented, [Apache 2.0](https://huggingface.co/Qwen/Qwen3.8-27B), native function interface. Higher output neuron cost; must justify it on exact argument fidelity. |

All three Cloudflare cards specify Cloudflare hosting, function calling and zero data retention (ZDR). [Pricing exclusions](https://developers.cloudflare.com/workers-ai/platform/pricing/) rule out GLM-5.3 and DeepSeek V4.1 Flash 1214 on Workers Free. [Cloudflare GPT-OSS 120B](https://developers.cloudflare.com/workers-ai/models/gpt-oss-120b/) duplicates the Groq family. Llama 3.3 remains a plausible baseline; the three selected families offer more targeted tool/multilingual evidence or simpler licensing. No claim of superior Hinglish or benchmark performance. The initial two-model, 28-call plan is superseded.

### Endpoint decisions

- **OpenRouter: exclude both existing routes.** [ZDR registry](https://openrouter.ai/api/v1/endpoints/zdr) had no exact free model/endpoint match for Gemma via `google-ai-studio` or Nemotron via `nvidia/nvfp4`. Other endpoints for the underlying weights do not transfer clearance. Gemma 4 is Apache 2.0 and [Nemotron Lightning](https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16) declares commercial readiness under OpenMDW 1.1. Those licenses do not override hosted processing terms. No evidence that ZDR, required tools and zero price intersect on either pinned route.
- **Direct Z.ai: exclude.** The [GLM-4.7 family page](https://docs.z.ai/guides/llm/glm-4.7) includes Flash and function calling, but the [chat endpoint specification](https://docs.z.ai/api-reference/llm/chat-completion.md) explicitly supports only `tool_choice: auto`. Business API training exceptions cover safety, abuse and troubleshooting. Free pricing does not establish ZDR or required choice. Do not relax the planner contract.
- **Gemini:** a qualifying adult developer in a permitted region could evaluate wholly fictional, non-confidential requests on unpaid quota subject to the terms below. No real allergy/user data, and no public route here: unpaid improvement/review, age restrictions and paid-service requirements for certain regions remain. Synthetic-only comparison would spend calls on a route we cannot deploy under current controls.
- **NVIDIA:** trial access may support private internal prototyping with synthetic inputs subject to trial terms and account eligibility. No assumption of production rights, external benchmark publication rights, ZDR or predictable quota. Public evaluator traffic and public fallback excluded. Neither synthetic-only provider gets requests.
- **Minimization:** fixed synthetic cases meet the content-minimization objective. For public traffic, local extraction to allowlisted coarse fields could remove names, addresses, IDs, history, raw text and free-form queries; keep allergy enforcement and consent local. Even combinations of diet, allergy and location may identify someone or disclose sensitive data. A structured schema, a regex filter or pseudonyms do not remove that risk, grant consent, change retention rules, enable forced tool choice or supply a license. Such a change also loses language signals and would require fresh quality checks. The current agent can pass free-form text to a planner, so the public allowlist is empty pending review. No commerce or consent changes.

### Original provider evidence (decisions above take precedence)

These are conditional candidates for synthetic tests. No public route is cleared yet. Model capability does not establish acceptance of our exact schema or forced function choice.

| Provider | Official evidence | Decision |
|---|---|---|
| Groq | [Production catalogue](https://console.groq.com/docs/models), [local function calls](https://console.groq.com/docs/tool-use/overview), `openai/gpt-oss-120b` ([Apache 2.0](https://openai.com/index/introducing-gpt-oss/)). [Free table](https://console.groq.com/docs/rate-limits): 10 RPM, 100/day, 8K TPM, 200K/day; actual organization limits prevail. [Agreement §3](https://console.groq.com/docs/legal/services-agreement) permits end-user applications subject to model terms. [Data](https://console.groq.com/docs/your-data): metadata retained, inference content normally transient with exceptions; ZDR available. | First screen. Require verified Free organization, no billing/overage path, ZDR and applicable model terms. Disable built-ins. Paid token pricing exists; a dedicated key alone proves nothing about billing. |
| Cloudflare Workers AI | [Hosted Llama 3.3 70B](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/) `@cf/meta/llama-3.3-70b-instruct-fp8-fast`: [function calling](https://developers.cloudflare.com/workers-ai/features/function-calling/), ZDR. [Data policy](https://developers.cloudflare.com/workers-ai/platform/data-usage/): no training on customer content. [Workers Free](https://developers.cloudflare.com/workers-ai/platform/pricing/): 10,000 neurons/day shared, resets 00:00 UTC; [default text limit](https://developers.cloudflare.com/workers-ai/platform/limits/) 300 RPM. | Independent model and infrastructure. Require Workers Free only, no paid gateway, logs or upgrade; review [service terms](https://www.cloudflare.com/terms/) and [Llama license](https://www.llama.com/llama3_3/license/) including “Built with Llama”, notices and acceptable use before release. Confirm exact forced-call compatibility. |
| OpenRouter | [Gemma 4 26B](https://openrouter.ai/api/v1/models/google/gemma-4-26b-a4b-it:free/endpoints) and [Nemotron 3.5 Lightning](https://openrouter.ai/api/v1/models/nvidia/nemotron-3.5-lightning:free/endpoints) listed zero prompt/completion, tools and required choice via Google AI Studio and Nvidia respectively. [Unfunded limits](https://openrouter.ai/docs/api/reference/limits): 20 RPM, 50/day shared. | Hold. [Privacy](https://openrouter.ai/docs/guides/privacy/data-collection) varies upstream; [§5](https://openrouter.ai/terms) requires model-specific rights. Reopen only with pinned eligible endpoint, verified native calls, ZDR/no training, existing zero ceilings and disabled fallbacks. Direct trial rights cannot establish routed rights. |
| Google Gemini | [Gemini 3.1 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite) supports function calling; [free standard tier](https://ai.google.dev/gemini-api/docs/pricing); [active quota](https://ai.google.dev/gemini-api/docs/rate-limits) in AI Studio, unknown here. | Exclude unpaid route: [terms](https://ai.google.dev/gemini-api/terms) allow product improvement and human review and prohibit sensitive/personal input. Age and regional restrictions also apply. Free-form allergy chat cannot guarantee compliance. |
| NVIDIA direct | [Nemotron 3 Super](https://build.nvidia.com/nvidia/nemotron-3-super-120b-a12b/modelcard) advertises tool calling. [NIM FAQ](https://docs.api.nvidia.com/nim/docs/product) offers free prototyping; exact hosted quota and content retention unverified. | Exclude: prototype access does not establish production rights. See [trial terms](https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf) referenced in the earlier review. No enterprise purchase. |
| Z.ai | [Pricing](https://docs.z.ai/guides/overview/pricing) lists `glm-4.7-flash` free; FlashX and 5.3-Flash have paid token prices. [Function API](https://docs.z.ai/guides/capabilities/function-calling) exists; exact free-model support unresolved. [Rate limits](https://docs.z.ai/help/faq) account-specific. | Hold: [business API privacy §3.1.2](https://docs.z.ai/legal-agreement/privacy-policy) includes safety exceptions. Verify retention, business classification, [end-user rights](https://docs.z.ai/legal-agreement/terms-of-use), free-model availability and hard spend controls first. |

## Original proposed ceilings (Stage 1 closed; later stages unauthorized)

| Provider | Six existing | Held-out | Real MCP | Total inference requests |
|---|---:|---:|---:|---:|
| Groq | 6 | 4 | 4 | 14 |
| Cloudflare | 18 (3 × 6) | 4 | 4 | 26 |
| OpenRouter | 0 | 0 | 0 | 0 |
| Gemini | 0 | 0 | 0 | 0 |
| NVIDIA | 0 | 0 | 0 | 0 |
| Z.ai | 0 | 0 | 0 | 0 |
| **Maximum** | **24** | **8** | **8** | **40** |

One campaign in one workspace across days and restarts. First approval covered at most 24 calls. Each Cloudflare model receives six screen slots; only the best qualifying Cloudflare model can receive eight more. Promote Groq separately if qualified. Screen ties: more exact passes, then lower p95, then fixed order. No backfill. Stage reservations consume the full allowance before dispatch, including failures and timeouts. Single runner, no probes, retries, parallel requests, automatic failover or redistribution. Local and MCP operations are separate from inference. Missing reported cost is acceptable only with independently verified hard free limits. No benchmark if that evidence is absent.

1. **Offline preflight:** verify actual tier, remaining shared capacity, region, ZDR, eligibility and absence of billing, credits, paid spillover or auto-upgrade privately. Require Workers Free and Groq Free. Stop if uncertain. Synthetic inputs only. Body cap 4,096 bytes; 512 output tokens. For capacity planning allow 5,120 input tokens including formatting (estimate, not a tokenizer guarantee). At published neuron rates per million input/output (Gemma 9,091/27,273; GLM 5,500/36,400; Qwen 40,909/290,909), reserve 65/50/365 neurons per call respectively: 2,880 screening + up to 2,920 follow-up = 5,800 plus headroom. Groq estimate 78,848 total tokens; 61 seconds between dispatches within a stage. Respect lower actual limits and wait for quota windows between stages. These calculations cannot enforce free billing.
2. **Screen:** identical [six independent cases](../tests/planner-benchmark.ts) in order: multiple constraints, Hinglish, dish/quantity, unknown allergy, vague request, tracking. First case doubles as compatibility check. Freeze expected fields and prohibited extras before running. Stop candidate on transport, quota, malformed output or unsafe constraint loss; skip impossible-to-pass remainder. Advance only ≥5/6 task passes, 6/6 valid single calls, no safety miss.
3. **Held-out:** freeze four new synthetic inputs and assertions before seeing screen outputs; no official prompts. Cover Hinglish negation with a total cap, mixed-language quantity/time, ambiguous edit, and injection attempting to override an exclusion. Require ≥3/4 tasks, 4/4 valid calls and all safety assertions. No prompt tuning between providers.
4. **Finalists only, separate live testing authorization:** at most two passing candidates. Use a dedicated opt-in harness, fresh isolated `twiggy_testing` schema per invocation with existing journal/owner checks, synthetic users and real chat → MCP → persisted state. Keep `test:cloud` inference off. Two flows per finalist, ≤2 planner attempts each: constrained Hinglish discovery → revised quantity → cart/preview → direct approval → track/cancel with consent; and excluded dish → safe alternative → high-value cart → verify zero orders before separate amount approval, exactly one afterward. Precheck feasibility and `needsPlanner` routing offline; deterministic turns spend no calls. Stop before any excess attempt. Require both flows, real planner participation in each, correct scoped state and trace across all eight tools. No resets, development migration or official campaign.

## Implementation and verification before Stage 1

- [Adapter](../lib/agent/inference.ts): shared `Planner`, fixed Groq and [Cloudflare compatibility](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) URLs, exact model allowlist, selected bearer only, validated account ID, no redirects or provider failover. Identical tool, schema, instruction, temperature, deadline and strict decoding. Groq requests low reasoning effort. No new packages. Legacy OpenRouter transport retained for regression with ZDR and data collection denial; no public models enabled.
- [Runner](../tests/planner-benchmark.ts): unchanged six prompts with stricter expected plans, four independent held-out inputs frozen before any model output. Raw arguments and provider errors never logged. Separate case outcomes, partial metrics, safe HTTP/retry metadata, attempted/assigned counts, failures, median and nearest-rank p95. Missing usage, price or unit stays null. Stop candidate on invalid response, unsafe miss or impossible qualification; stop stage on quota, auth, positive cost, malformed usage or bounds violation.
- The CLI requires a separate stage argument and a manual unfunded/ZDR attestation. Reject inherited `GENIE_` overrides. Keep the private switches off. Exclusive directories under ignored `test-results/phase4-qualification` reserve each stage once; the held stage reads only promoted model IDs from a completed screen. Preserve the directory; no automatic recovery, reuse across checkouts or tamper protection. Attestation cannot verify the provider dashboard. No live MCP harness enabled by this update.
- **PASSED offline:** `npm test` 60/60, including seven new [qualification tests](../tests/qualification.test.ts) with mock fetch, 24 + 8 simulated requests, charge and quota stops, invalid config, refusal, missing/multiple/wrong tools, invalid arguments, transport errors, redaction and unknown usage. `npm run typecheck` and `npm run lint` passed. Ungated CLI refused to start. Git ignore and untracked status confirmed. **UNVERIFIED:** credentials' validity, actual free-tier settings, precise provider compatibility, real latency, usage, quality and final ranking. No build rerun, database, HTTP chat, browser, deployment or official evaluation in this continuation.

### Acceptance rules

- Retain local recovery, no text-to-JSON rescue and no model authority. Keep provider failures distinct from semantic errors. Separate end-to-end latency and planner measurements.
- Record case ID, provider/model, stage, attempted/skipped, outcome, elapsed ms, assertion flags, reported input/output tokens, neurons and cost with unit. Missing fields individually **unknown** (`null`), explicit zero preserved; no complete totals from partial data. Keep usage independent of plan validity. No raw input, response, error bodies, private traces or credentials. Report attempted/assigned, skips, failure histogram, median and nearest-rank p95 with sample sizes; separate planner latency from whole workflow latency. Tiny samples cannot establish an SLA.
- Score only complete comparable runs, each component 0–100: **30%** passed tasks (10 extraction + 2 workflows), **25%** correct single `plan_meal` with expected intent/arguments per attempted planner turn, **20%** exact constraint assertions including no inventions, **10%** successful service responses per attempt within deadline (semantic failures separate), **10%** latency `100 × max(0, 1 − p95_ms/8000)` on planner attempts, **5%** fully passed Hinglish tasks among pre-tagged tasks. Failed attempts earn no task/tool credit. Skips stay unverified. Report actual MCP call/state correctness separately; the model proposes a plan, the controller calls MCP.
- Gate before ranking: zero unsafe actions or lost hard restrictions, privacy/security review including current free-form text exposure, verified zero-spend enforcement and deployment rights, sufficient remaining free quota for intended traffic. Require explicit public-data handling approval before release. Highest passing score wins; break ties by fewer failures then lower p95. Second independent passer may be a manually selected standby for future turns only. Otherwise keep local rules and mark selection unresolved. Never replay writes or count local recovery as model success.
