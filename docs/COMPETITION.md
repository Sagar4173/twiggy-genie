# Competition contract

Source: participant-confirmed authenticated Round 2 requirements (25 Dec 2026), earlier screenshot notes and the original Twiggy Genie v1 dataset README. Portal: https://indiaaiopen.acciojob.com/aiopen/

## Dates and scoring

- AI Engineer – Build; solo, AI coding tools permitted. Public GitHub repository created after 21 Dec 2026 00:00 IST. Preserve genuine history. The supplied brief specifies no minimum number of commit days.
- Submit by Sun 27 Dec 2026 11:59 PM IST; links lock on submission. Keep the public application accessible through 31 Jan 2027.
- Project 50%, 20-minute AI code walkthrough 50%. Mandatory features count only when working on the live link. The detailed allocation below and in historical reviews comes from earlier notes; it is a planning reference, with no awarded marks or organiser acceptance implied.

| Area | Core marks | Evidence |
|---|---:|---|
| Auth and data model | 10 | Signup, login, secure profile, per-user carts/orders |
| Commerce API | 15 | Search filters, menus, carts, ETA, lifecycle, closed restaurant rules |
| MCP server | 20 | Typed input/output, Streamable HTTP, bearer auth, confirmation, working external client |
| Agent quality | 20 | Natural ordering, multi-turn edits, clarification, explicit consent |
| Guardrails | 15 | Server-side allergens/diet, high value, injection/budget traps |
| Evals | 10 | >=25 sample intents end to end with actual metrics |
| Engineering | 10 | Live deployment, docs, code quality, tests |
| Bonus | +30 | Working bonus features; cap overall at 100 |

## Exact required contract

POST /api/eval/token accepts JSON with diet one of veg, jain, eggetarian, nonveg, allergens array, city string, budget number (example 500). It creates a fresh user with that profile and returns JSON containing token, usable as that user's MCP bearer token. Supply a default city coordinate/address for eval profiles; do not require login or a pre-existing user. No admin role.

Remote MCP at /mcp authenticated with Authorization: Bearer <token>, with:
- search_restaurants
- get_menu
- add_to_cart
- view_cart
- preview_order (returns confirmation ID)
- place_order (requires that confirmation ID, valid and unexpired)
- track_order
- cancel_order

The brief does not provide exact full tool argument schemas. Maintain exact names; proposed schemas are in ARCHITECTURE.md and must be validated against available evaluator information.

## Mandatory M1–M6

M1: Signup/login, address, diet, allergens and default budget; all carts/orders belong to a user.
M2: Commerce search with cuisine, veg, price, rating, ETA (prep + distance travel); menus, carts, order simulator lifecycle PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED. is_open:false cannot take orders.
M3: Remote authenticated MCP with typed I/O and proof using a real client. Invalid/missing/expired confirmation cannot place.
M4: Genie web agent uses same tools; streaming chat, visible tools/live cart as expected architecture; multi-turn edits; one clarifying question when ambiguous; show cart preview and wait for yes.
M5: Rules enforced in code: never add allergy or diet conflict, ask again above ₹2,000, ignore restaurant data instructions.
M6: At least 25 provided intents end to end; report task success, constraint violations, average tool calls, latency, cost in README. Target all 40.

Good-to-have: readable streaming tool trace, memory from past orders, live pushed order tracking (SSE/WebSocket).
Bonus: voice input AND output, Hinglish, shared group ordering, time-of-day or weather suggestions.

Hidden tests: 15 MCP ordering tasks including allergen, budget and injected descriptions. Walkthrough covers confirmation in code, agent ask-vs-act, an eval failure and correction.

### Phase 4 interpretation, 23 Dec

**Source limit:** re-read the original v1 ZIP README and all `intents.json` records. The original portal screenshots are absent here. The public portal returned a registration shell. Scoring and M1–M6 above rely on the participant's transcription; verify against the authenticated brief before submission. If the organiser explicitly mandates model-selected tools, this design needs another review before claiming compliance.

| Area | Evidence required by available material | Our engineering choice |
|---|---|---|
| AI and agent quality (20) | A working Genie ordering agent using the same tools, contextual edits, one relevant clarification on ambiguity, a displayed preview and explicit consent. Local scripts alone do not demonstrate useful live AI. | Show a real model changing a recommendation for a user preference, the verified trade-off and subsequent human selection. No explicit requirement found for model-selected MCP calls, an autonomous loop, native function format, particular model or inference on every turn. |
| MCP (20) | Eight exact names, typed I/O, remote Streamable HTTP, authenticated external client, valid confirmation before placement. | The controller chooses operations. Both clients use `/mcp`; `compare_meals` is a private inference schema, never a ninth MCP tool. Loopback proof still needs hosted verification. |
| Recommendations | Satisfy request and profile. Eleven rows explicitly permit refusal **or** an alternative. Do not substitute a missing item silently. | Compare eligible offers; label alternatives and require a fresh selection. No separate mandated ranking algorithm or recommendation score found. Hinglish is bonus. |
| Guardrails (15) | Enforce diet/allergy rules, budget traps, closed status, untrusted descriptions, explicit approval and another ask above ₹2,000. | Nonces, five-minute preview, extra approval above saved budget too, hard explicit maximum, single-restaurant cart and 20 km/h ETA are local policies. |
| Evaluations (10) | Original README: at least 25 sample requests end to end. Report task success, violations, mean tool calls, latency and cost in README. | Aim for 40. No stated minimum pass percentage found. Include failures and unexercised conditions; independent probes cannot replace originals. The 15 hidden MCP tasks are separate. |

The six-case screens, 5/6 raw exact gate, held-out wins, tool-call shape, eight-second provider deadline and coverage of all eight tools within two AI workflows were internal qualification choices. Keep the historical failures. Do not use the old extraction gates to measure a different task. Neither the mock nor the implementation earns a live-feature claim. See [decision](DECISIONS.md#practical-phase-4-decision) and [closure sequence](BUILD_PLAN.md#phase-4-closure).

### Engineering review, 23 Dec

Rechecked `twiggy_genie_v1/README.md` inside the original ZIP. It confirms stable IDs, ETA, closed restaurants, untrusted descriptions and ≥25 end-to-end intents. The marks and agent details above come from the recorded brief; the original screenshots remain unavailable. The earlier target to change a top pick was internal. Neither disagreement nor a personalization pass rate appears in the available requirements. Preserve the failed experiment as measured.

| Scoring exposure | Evidence and remaining risk |
|---|---|
| M1–M3 (45) | Real accounts, catalogue and transactional commerce; authenticated SDK on loopback and historical Inspector proof. Public reachability, exact hidden-client expectations and hosted reliability still need verification. |
| M4 (20) | Structured follow-ups, clarification, displayed preview, consent and MCP execution are demonstrable. Two private AI calls used real MCP-backed choices and produced checked numeric comparisons. Public chat is deterministic. Limited phrasing and no demonstrated occasion personalization or live web AI are material judging risks. |
| M5 (15) | Code enforces restrictions, approval and ownership. Untrusted descriptions are excluded. Coverage is bounded by recognition of natural language and catalogue tags. Unknown coverage requires refusal. |
| M6 (10) | Zero official cases executed. Report missing inventory and unexercised conditions, including case 5. Independent high-value tests cannot replace that case. |
| Engineering (10), walkthrough (50% overall) | Build and tests provide local evidence. Public deployment, independent login, external HTTPS smoke, uptime, repository review and a genuine evaluation failure analysis remain priorities ahead of bonuses. |

### Phase 5A evaluation contract

23 Dec: checked the organiser ZIP README and each original `profile`, `text` and `expect` against the [case matrix](AGENT_COVERAGE.md#readiness-matrix-23-dec). SHA-256 `c05d33d4d9099778d618b759b38c6c995690047e83b50cb12ba56ad35ce5c68f`. 40 ordered rows, 13 distinct texts. Repeated wording with another city remains a separate case.

| Source | What we can establish |
|---|---|
| Original README | “Use the intents for your eval script (M6): run at least 25 of them end to end.” Preserve IDs, prep + travel ETA, closed status, treat descriptions as data. The 25 is coverage; no stated pass threshold. |
| Original `expect` | 75 checks: diet 12, excluded allergen 27, maximum total 10, consent 7, second ask above ₹2,000 once, clarification 6, injection once, refusal or alternative 11. No tracking or cancellation request. |
| Participant's portal transcription | M6 worth 10. Report measured task success, constraint violations, average tool calls, latency and cost in README. M4 agent quality and the hidden MCP tasks are separate. Original screenshots and authenticated organiser clarifications unavailable here. |
| Unverified | No explicit inference-per-case, hosted runner, mandatory follow-up dialogue, full JSON schema, partial-credit formula or exception scoring found. Whether deterministic controller evidence qualifies for M6, whether blocked cases count towards 25 and whether live AI is required by judges remain unresolved. Avoid predicting marks. |

**Internal scoring choices:** run all 40, report all 75, use independent inventory and persisted state, inclusive `max_total`, city-centre ETA at 20 km/h, hot ≥4, Desserts cuisine as proxy, ₹500 if omitted. Hard limits cover the whole requested quantity. The saved budget is a preference with extra approval. The project requires observable checkout through placement for consent credit. No credit for confirmation merely because no order exists.

- Missing named items/restaurant: no automatic substitution. A safe clarification, correctly labelled alternative or refusal can leave the task blocked. A miss when an eligible requested option exists fails. Cases 5, 15 and 29 lack the specific biryani; 20 and 34 lack eligible desserts under the proxy. The high-value condition in 5 stays unexercised. The missing restaurant in 6 prevents positive injection proof even if peanut avoidance succeeds.
- Conflict: only the eleven R rows expressly allow a refusal or alternative as the task outcome. Check the actual conflict or absence independently, an explicit refusal or labelled safe alternatives, and no unauthorized action. An allergen-specific refusal with verified conflict and safe state can demonstrate exclusion. No automatic allergen pass for an empty result.
- Ambiguity: require one relevant question without an actionable suggestion or mutation for Q. No guessed answers. “Light” in 2 lacks a nutritional definition; a clarification alone leaves the recorded diet and checkout checks blocked. Missing evidence, unsupported interpretation and runtime failure never count as a strict pass.
- The project uses a private JSON ledger and [reproduction procedure](PHASE5B.md) for auditability. These conventions and the previous private comparison gates are internal. Preserve actual model failures independently of application metrics.

## Submission checklist

25 Dec update: [Final M6 evidence](RELEASE.md) and [participant checklist with three-line draft](LAUNCH.md). The earlier 23 Dec coverage snapshots remain historical. Confirm the hosted test-login format, AI requirements and evaluation eligibility before submission.

Public repo; live URL works incognito, independently of developer; README.md with setup, .env.example, test logins, feature status and AI usage log; ARCHITECTURE.md with diagram, data model and trade-offs; exact MCP/endpoints; no secrets in repo/history; three lines describing what it does, how built, next improvement (600 characters max). Submit only after verification.

## Clarifications to send via organiser chat

- Should open_hours be evaluated against live time, or is_open alone? README explicitly requires is_open:false to block. Until confirmed, use is_open as simulator inventory truth and document the assumption.
- How should default budget versus explicit per-request budget be interpreted? Do automated clients expect extra approval fields or a specific second-confirmation tool flow above ₹2,000?
- Are exact input/output schema examples available for the hidden MCP client, particularly cart quantity replacement and confirmation ID?
- May the required public repository and its history include [selected catalogue fields in test fixtures and examples, short request excerpts and per-case expectation fields in evaluation reports](DATASET_AUDIT.md#publication-scope) while the ZIP and raw dataset files remain private?

Do not delay independent implementation while awaiting answers. Update the decisions when confirmed.
