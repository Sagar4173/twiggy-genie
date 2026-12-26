# Engineering decision log

### 27 Dec — Phase 6H: ship the corrected build with AI off

Use [one Singapore function region](DEPLOYMENT.md#compact-hosted-comparison) in version control, next to Neon. Preserve the current deployment as the immediate rollback target. Include root-only `DENY` and site-wide `nosniff`; retain the existing script, speech and streaming policies. The comparison measures the combined release. Keep any provider activation separate. The one-time private verifier uses the existing application transaction, guards the generated SQL and substitutes only a fresh synthetic key at the driver. No runtime test switch, schema, provider call or maintenance access.

### 27 Dec — Phase 6G: verify model identity before accepting a preference

Keep public assistance off on `39f970a`. The outbound model pin alone cannot validate a returned decision. Require an exact provider-reported ID inside the active adapter and consume the revision-bound opt-in once, even on failure. Preserve the original qualification digest and reject the new source in the old runner. Reuse transactional counters; changing the limiter would invalidate the evidence under review. No live quota test without a [separate bounded approval](AI_ACTIVATION.md#approval-requested-one-production-quota-check). Evaluate [Singapore co-location](HOSTED_ACCEPTANCE.md#optional-follow-ups-unchanged-in-production) separately to keep latency comparisons interpretable.

### 27 Dec — Release decision: verify the production runtime directly

Close the private shopper campaign as **incomplete**. The continuation verified the retained grants and catalogue, then failed on restricted connection 1 with `28P01` before registration. Shutdown and containment passed. The previous role authenticated under the same 50-second validity rule. The evidence establishes neither ordinary expiry nor a specific cause. Leave all testing roles, schemas, grants and evidence untouched.

Use the [Neon restricted-role procedure](https://neon.com/docs/manage/roles#create-a-restricted-role-without-exposing-its-password) with the existing exact SQL grants for `twiggy_runtime`. Use normal service credential validity and enable LOGIN once after approval. Verify the actual pooled identity and catalogue locks with traffic off, then verify synthetic shoppers and external MCP on the deployed application. The [competition contract](COMPETITION.md) requires working behavior; it does not require a separate temporary-login campaign or inspection of provider internals. A pooled permission check cannot establish shopper isolation or checkout correctness. Keep those hosted checks explicit.

| Alternative | Decision |
|---|---|
| Repair and rerun the temporary testing flow | Declined. It would still leave authentication through the production pool and hosted functionality unverified. |
| Use a provider permission preset | Declined. [Default Console/API roles are administrative](https://neon.com/docs/manage/roles). The [CLI read-write preset](https://neon.com/docs/cli/roles) grants wider current and future table access than the app needs. |
| Verify the exact dedicated production role | Selected. Keep the existing application, explicit column privileges, catalogue row policies, user-scoped services and confirmation logic. Stop for any unexpected access to application data or administrative authority. |

### 27 Dec — Phase 6D · incomplete restricted shopper run (spent)

Allow one participant-controlled continuation of the last incomplete testing run. The first restricted login failed before any shopper work. Its cause remains unresolved. Preserve the existing role, grants, seed and schema. Require successful completion of the prior password rotation, read-only comparison with the original catalogue and scoped journal, empty shopper state, explicit activation, bounded password validity and two verified restricted sessions. Stop on drift or failed authentication, preserve evidence and verify containment. All ordinary cloud tests still claim fresh schemas. No automatic retries or cleanup.

### 26 Dec — Phase 6D · production runtime

Require the dedicated `twiggy_runtime` login on the production pool. Keep maintenance credentials separate. Validate effective grants, ownership isolation, and both catalogue locks with the restricted login before release. PostgreSQL requires some `UPDATE` authority for `FOR SHARE`; retain the narrow ID grants and row policies that reject new row versions. Treat reachable non-application objects according to demonstrated access. Unknown exposure, customer-data access, mutation and escalation remain blockers.

Separate isolated application acceptance from production exposure clearance. The latest testing snapshot showed a denied health-table upsert and a recovery-only read behind an early NULL return on the primary. Both helpers run as caller, with zero effective table or column rights on their targets. A name-based setting screen blocked the unreachable branch. Reuse that exact evidence only while the testing scope is unchanged; restrict every application acceptance connection to the pinned testing database. Preserve the live identity, privilege, RLS, lock, service and containment checks. Any uncertainty about changes invalidates reuse.

Production requires its own runtime capability check before LOGIN. CONNECT alone establishes no access to application rows. Do not change provider database ACLs. To preserve the no-TEMP application boundary, the approved owner may remove only the PUBLIC temporary-table privilege on the empty, dedicated production database, with rollback for any effect on existing logins or unrelated dependencies. See [deployment gates](DEPLOYMENT.md#3-production-migration-and-seeding-manual-only).

For testing, verify the absence of provider membership and effective `SET` rights to every other role on each restricted connection. Keep the negative application-owner switch test. Attempting to assume the provider role added an error-code dependency outside the application contract and stopped the participant run before shopper tests. An unexpected SQLSTATE remains a failure. Committed grants survive NOLOGIN, so leave the spent identity disabled and keep later runs isolated from its schema.

### 25 Dec — Phase 6A · preparation only

Use the qualified `tradeoffAdapter` from a production-only server gate. Keep the frozen benchmark and private hook unchanged. A separate per-turn action avoids inferring consent from typed words or restoring it with history. A narrow vocabulary and single-sentence check trade language coverage for privacy. Retain fixed 86,400-second windows and commit all three admission rows together before network I/O. A conservative 80-second reservation allows for the 8-second provider timeout and 2 seconds of final admission within the [spacing policy](DEPLOYMENT.md#5-optional-production-activation). Late commits count even if dispatch is skipped. No schema change. Keep activation blocked on participant and live checks.

### 25 Dec — Bounded signed-in qualification

Accept [two private signed-in preference decisions](RUNTIME_QUALIFICATION.md#signed-in-model-integration--25-dec-2026) within the tested workflows. Preserve the original preflight stop and historical occasion failure. Verify search order independently from promotion: exact facts by dish ID, expected pick first, all remaining ranks stable. Keep public inference off pending the [hosted safeguards](RELEASE.md); the loopback hook is test-only.

### 25 Dec — Release checkpoint

Accept the [deterministic regression](RELEASE.md) for the unchanged candidate. Preserve the seven blocked tasks and report the slower checkouts. The participant's bounded Free-only permission covered one testing run with unmeasured aggregate capacity. Public traffic needs independent eligibility, capacity, ingress and hosted verification. Keep inference disabled and preserve the failed personalization result. [Participant actions](LAUNCH.md).

### 25 Dec — Phase 5E Stage E

Keep Hinglish phrase handling separate from direct approvals. Reuse profile edits and the owner’s last delivered receipt with a fresh item check. Avoid inferred safety preferences or a new history store. Gate the microphone on explicit activation and browser-reported local support; keep text available if the pack is missing. Restrict playback to derived summaries. This sacrifices device coverage and unrestricted wording to avoid remote speech, recording storage and accidental checkout. No new migrations or configuration. [Release gates](PHASE5F.md).

### 25 Dec — Phase 5E C–D

Keep eight typed activity summaries in existing owner-scoped state. This limits history disclosure and avoids a new transcript store, at the cost of losing exact wording on reload. Refresh only eligible previous IDs. Keep the receipt independent of conversation rendering and use a native modal sheet on phones. On uncertain writes, require inspection of the cart and latest order; replay could duplicate an action. [Acceptance boundary](PHASE5E.md).

### 24–25 Dec — Phase 5E A–B, base `5719a9c`

Use a single optional primary-preference decision after retrieval. Code can identify both comparison candidates and calculate the differences, so the provider needs neither offer data nor slot selection. The controlled vocabulary limits conversational coverage but reduces disclosure. Compare with explicit contrast rules and a frozen six-case gate. Keep public inference disabled, historical acceptance unchanged and the same authenticated routes. Choose a native preferences dialog and a separate receipt state; defer durable presentation changes to C. [Scope, trade-offs and handoff](PHASE5E.md).

| Decision | Rationale | Status |
|---|---|---|
| Single Next.js app + Neon | One app, shared services and a transactional database | Selected starting point, deployment unverified |
| Real remote MCP client for Genie | Required architecture | Implemented over loopback HTTP; hosting unverified |
| City-centre ETA fallback | Eval profile lacks address coordinates | Implemented; `lib/profile.ts` |
| is_open as primary simulated availability | README explicit, opening hours all closed at 09:00 | Implemented; clarification open |
| Explicit request budget enforced until changed | Prevent silent overrun | Implemented; clarification open |
| Free model adapter | Compare eligible meals after retrieval | Two genuine private comparisons; usefulness gate failed, public inference off |
| Atomic single-use preview | Prevent unauthorized / duplicate orders | Implemented in commerce |
| Official SDK 2.6.0, stateless Streamable HTTP | Current and initialization-based clients share a single route and service registry | Loopback client proof; hosted verification pending |
| Raw restaurant description excluded from model | Untrusted data, protects agent context | Comparison projection only; no restaurant data |

Append date, decision, considered alternatives, test evidence, relevant commit and known limitations. Keep a separate failure-and-fix entry for each real evaluation failure.

### 24 Dec — Phase 5C acceptance, `4fd49c1` and `a0819e1`

Retain separate [targeted and complete observations](PHASE5C.md). Commit the reviewed targeted results before a new exclusive reservation; no production or scoring change. Use process-local approvals in disposable shells because the original cleanup command conflicts with a shell deny rule. Both scopes used the participant's bounded Free-only authorization with unknown aggregate capacity. Preserve 273 as a derived baseline count and report the two observed dispatch totals separately. Accept the engineering fix on search, eligible offers and safe state. Keep the missing venue and all other blocks in the denominators. No inference qualification or organiser ruling.

### 23 Dec — Phase 5C corrections, evidence parent `a573754`

**M4/M5, failure 6.** `ground` previously measured the whole string and checked unresolved limits even inside a recognized restaurant. Extract a short `from`/`at` name and optional branch number first. Keep adjacent exclusions, measurements, ambiguous negatives and unconsumed spice cues subject to the ordinary guards. Match the actual venue on eligible city menus. A blanket removal of “spice” would erase legitimate limits; a venue exception would fail unseen names. A missing eligible menu cannot establish closure or global absence. Keep description text out of decisions and approvals.

**Inventory and ambiguity.** Recognize a full food phrase using returned dish labels or a limited culinary vocabulary. Only the search results can supply an offer. Unknown phrases may contain safety instructions, so keep the hold. A recognized miss can show the requested food elsewhere or a related dish sharing a food term, subject to the existing limits and selection. Dessert stays a cuisine proxy; identify non-dessert alternatives explicitly. “Light” has no nutrition oracle. Ask once, and never infer consent. Bounded parsing may still reject unusual names or food phrases. Extend vocabulary only with independent regression evidence.

**M6.** Retain one runner, one reservation per commit and two paired deterministic approvals. A fixed 13-case subset prevents accidental full dispatch during regression; arbitrary selection would complicate review. Count requests inside the guarded runner fetch, with no instrumentation in application routes. Preserve the original independent shopper and scoring. [Offline checks](TEST_PLAN.md#phase-5c-offline-verification) and [future comparison procedure](PHASE5C.md). No live score change.

### 23 Dec — Phase 5B baseline, `c0b72f9`

Use one production-controller campaign with real evaluator identities, authenticated loopback MCP and isolated Neon. Case 1 passed the in-process stop checks before continuation. A separate pilot would have duplicated a source request or consumed a second reservation. The participant confirmed Neon Free and the previous independent endpoint checks, and authorized the existing resource ceilings in place of exact aggregate headroom for this run only. Remaining capacity and billed usage are unknown. No change to database pins, verification, spending, inference or isolation controls.

Keep the [first results](PHASE5B_RESULTS.md) fixed: 40/40 executed, 33/40 strict passes, 66/75 assertions passed. Include all blocked cases in both denominators as applicable. The single task failure is consistent with zero failed individual assertions: the task also requires a verifiable response. HTTP totals are reconstructed from completed actions and an offline discovery check. Preserve original files and compare future changes separately.

**Failure 6, correction pending:** the name parser extracts a restaurant but the unresolved-restriction check still sees “Spice” inside it. The controller stopped before discovery. An invented name pair reproduced the collision offline. Prioritize regression tests for name boundaries and adjacent real restrictions. Avoid removing the safeguard globally or introducing an ID exception. The absent target independently blocks injection evidence. No production edit or new measurement.

### 23 Dec — Phase 5A evaluation scope, base `bfe75b8`

Measure the deterministic release through the production controller, a new evaluator profile, authenticated HTTP and real MCP per case. Direct service calls would omit authentication and transport. Giving evaluator tokens access to `/api/chat` would violate the web-session boundary. Replaying every scenario through a parallel web identity would split the state being measured. Keep the signed-in route and its previous engineering tests unchanged. Revisit if the organiser requires the hosted UI or live model for M6.

The deterministic process has independent approval values, a loopback-only fetch guard, no provider configuration read and no advisor. Private comparison still needs its original runtime attestation and account gates. One reservation per commit across modes. No result promotes a model. Keep [historical failure](RUNTIME_QUALIFICATION.md) and [official-source uncertainty](COMPETITION.md#phase-5a-evaluation-contract) visible.

Score every original key separately, including missing prerequisites. Compare catalogue price, eligibility and actual quantities against both presentation and SQL. Treat substituted options, explicit conflict refusals, unsupported evidence and interrupted attempts distinctly. Use a strict attempted-case denominator. No extra tracking, cancellation or synthetic injection requests in the 40 originals. [Offline checks and limits](FEATURE_STATUS.md#phase-5a--23-dec) · [Phase 5B procedure](PHASE5B.md).

### 23 Dec — development migration exception for 0002 only

The participant approved Option B for this additive table and FK. The [one guarded transaction](PHASE4_HANDOFF.md#development-evidence) coupled both pending statements to the journal insert. The runner checks the latest timestamp outside that transaction; independent journal and hash checks remained mandatory. The FK briefly requires a lock on `profiles` and can prevent deleting a referenced profile later. The previous `5eb3de5` application does not depend on conversations; application rollback can leave the table intact. This compatibility assessment is from source inspection.

For this migration only: no full dump, no verified branch recovery requirement, bounded Free-only execution with aggregate headroom unknown, and harmless idle connections allowed. Active conflicts remain blockers. No backup or restore was performed. Transactional rollback cannot recover arbitrary post-commit loss. Reconcile an uncertain commit before further action. Never use production as the development recovery source. Reassess backup and capacity requirements independently for later migrations.

### 23 Dec — close qualification; separate three decisions

At `5eb3de5` plus the working changes, keep the controller, narrow adapter and local runtime. More screening cannot supply missing catalogue properties. Widening the response to unverified prose would weaken grounding. For this deadline, retain the verified numerical reasons and disclose the [representation limits](../ARCHITECTURE.md#what-an-occasion-can-change).

1. Accept engineering against signed-in HTTP, real MCP, isolated persisted state, browser flows and controlled failure tests. This decision is independent of model promotion.
2. The [frozen recommendation experiment](RUNTIME_QUALIFICATION.md) remains failed under its original criteria. It supersedes the pending experiment below. No more calls or provider selection. Agreement with a good local choice is acceptable product behavior. Any personalization claim still requires evidence that the preference mattered.
3. Phase 5 should measure the version actually offered. The existing M6 admission requires private comparison verification. Do not assert that gate from engineering results. If inference stays disabled, first review a separate deterministic evaluation mode using the same controller and state checks, disclose its scope and confirm organiser expectations for AI participation. Keep deployment, evaluation, development changes and commits separately authorized.

### Practical Phase 4 decision

23 Dec, `5eb3de5` plus uncommitted Phase 4. [Rubric interpretation](COMPETITION.md#phase-4-interpretation-23-dec). Preserve the [26 attempts](RUNTIME_QUALIFICATION.md) and stop model selection and extraction tuning.

1. **Local matching alone:** the stronger comparator solved all 12 frozen inputs offline. Promote the useful part to real discovery: literal first, then exactly one distinct normalized whole dish label with equal sorted words including repeats or equal characters ignoring spaces. Filter before matching. Retain every offer ID. No embeddings, fuzzy ingredient guessing or new dependencies. Synthetic results give no live AI evidence.
2. **Existing hybrid:** one model proposal before retrieval duplicated lexical work. It had 1/3 raw and 2/3 controller successes in the last screen, with no improvement over the stronger comparator. Preserve it for historical comparisons only.
3. **Selected:** one optional decision **after** MCP discovery. Compare up to six eligible candidates for a supported occasion or a balance of value, rating and speed. A model can select a different first option and comparator. Code verifies the advantage, renders the exact facts and stores the resulting ID order. Keep explicit sorts, budget tier, unresolved restrictions, edits, preview and consent outside inference. This is a smaller change than a model-directed tool loop. It also limits language range, cannot infer nutritional properties, and may miss a better dish outside the shortlist. A valid comparison can still be unhelpful. A live paired demonstration against the current local order remains essential.

**M6 boundary:** keep web-only chat and evaluator authentication separate. Reuse `runChatTurn` and `connect` with a fresh real evaluator bearer per case. Round-trip the typed state per turn in the harness; the server persists commerce. Test web leases, cookies, streaming and human consent independently. No evaluator login, shared cart or new auth path. Keep the scoring annotations in `evals/` only.

### 23 Dec — Phase 4 search interpretation, base `5eb3de5`

**Final decision:** [Hybrid screen failed](RUNTIME_QUALIFICATION.md). Two query mismatches in three calls made the 5/6 raw gate impossible. No promotion or new tuning cycle. The stronger test-only lexical matcher recovered the same gain and one additional case. Keep public mode local. The rationale below describes the earlier decision to test the narrow role.

**Choose C with B's narrow scope.** M4 rewards useful conversation, edits, clarification and explicit consent. M3 requires a real authenticated tool path. M5 requires server enforcement. The [brief](COMPETITION.md) doesn't prescribe which process extracts amounts or how many calls a model makes. The model can change which real dish a user sees or ask a question. The controller owns every action. A live model making a useful difference through this path is still unverified. Local rules alone do not establish AI agent quality.

| Approach | Quality, safety and accuracy | Latency, sustainability, maintenance and walkthrough |
|---|---|---|
| A. Existing comprehensive planner | Useful expressive schema, but Groq’s last 6 native calls yielded 3 exact plans and an allergen mismatch. Combining all fields admitted invented exclusions, limits, spice, names and read intents. Quantity grounding alone also scored 3/6. | One fast observed Groq call per eligible turn, but repeated screens cost quota. Hard to explain why two inconsistent parsers should both set policy. Keep only for historical measurement. |
| B. AI chooses search terms, rules own limits | Removes many error sources. Accepting the query directly still lets a planner drop a modifier, substitute a dish or obscure an unfamiliar restriction. | Same call ceiling, less schema surface. Simple split, incomplete evidence for the chosen food. |
| C. Narrow search with evidence checks | Accept a word-preserving menu interpretation, prefer literal matches, reject additions, retain restrictions and ask on unresolved input. More false clarifications; no unrestricted semantic substitution. | Selected. One optional native call, same bounded MCP reads, no added service, retry or dependency. Walk from the words to validated preferences to an eligible ID. New wire latency and token savings unmeasured. |
| D. Rules and deterministic loose matching | Zero inference and a strong baseline. Token permutations or space folding could recover these three mock improvements too. Unconditional loose matching can confuse different phrases, and supplies no evidence of AI interpretation. | Keep literal local mode for outages and public use. Reconsider loose matching if the independent test shows equal usefulness or quota is unsustainable. No claim that a model is uniquely capable of these transformations. |

**Failure and repair:** before the change, a broad mock persisted an unrequested dairy restriction and could cause an order lookup for a food search. The application regression now expects only the saved soy exclusion. That is a changed application invariant; the original six benchmark cases, held-out expectations, scoring, results and reservations remain intact. The new native schema accepts `find` or `clarify` and optional `query`. Invalid calls get no model credit. [Paired offline results](TEST_PLAN.md#hybrid-offline-comparison) include the first failure and rerun.

**Trade-off:** safety takes priority over recall. Only a supported explicit count can resolve a bare count question. When there is unchecked text, an unresolved limit or a conflict, a deliberate request reset can be necessary. This can be frustrating with a filled cart. A positive “nonveg” request is ambiguous because the profile value permits all foods while a shopper may want meat only. Ask instead of silently applying a permissive diet. “No non-veg” means veg. Do not silently clear a cart or promise arbitrary language coverage. A conditional Groq trial is justified by its **16/16** timely native calls across the three prior runs and the removal of model-authored hard fields. It remains conditional on [new gates](RUNTIME_QUALIFICATION.md#final-hybrid-campaign). Gemma's late diagnostic response and the lack of qualification do not justify a fallback campaign.

### Phase 4 inference

**Update, 23 Dec:** [Six-provider qualification](RUNTIME_QUALIFICATION.md) supersedes the OpenRouter-only comparison below. The original implementation remains unchanged.

23 Dec 2026, base `5eb3de5`. Public documentation and unauthenticated model metadata only; no provider key was authorized. The coding model and its login have no role in inference. No model benchmark, selected primary, backup or quality claim. ₹0 additional spending.

| Candidate | Documented capability and access | Decision |
|---|---|---|
| OpenRouter `google/gemma-4-26b-a4b-it:free` | [Live model registry](https://openrouter.ai/api/v1/models) listed tools, tool_choice, 262,144 context, zero input/output prices. Instruction-tuned model; test short constraint extraction and Hinglish. | Allowlisted for comparison, dedicated API key required. |
| OpenRouter `nvidia/nemotron-3.5-lightning:free` | Same registry, tools and tool_choice, 1,000,000 context and zero input/output prices. Agent-oriented description makes it a candidate for the same tool test. | Allowlisted for comparison. Distribution and terms through OpenRouter must be checked independently of NVIDIA trial access. |
| Direct NVIDIA NIM trial | [FAQ](https://docs.api.nvidia.com/nim/docs/product), [trial terms](https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf). Developer registration and separate API key; limits and tool support vary. Internal testing/evaluation restrictions; no production rights under trial. | Exclude from public runtime and fallback. No trial access used. |
| Groq `openai/gpt-oss-120b` | [Native tools](https://console.groq.com/docs/tool-use/overview), [131,072 context](https://console.groq.com/docs/model/openai/gpt-oss-120b), [rate table](https://console.groq.com/docs/rate-limits) listed 10 RPM, 100 requests/day, 8K TPM, 200K tokens/day. Separate project key; verify actual account limits and [terms](https://groq.com/terms-of-use). | Promising independent comparison if separately authorized. Paid pricing also exists; no equivalent enforced free-only model suffix in the investigated path. No deployment eligibility or account spend guarantee established. |

[OpenRouter free limits](https://openrouter.ai/docs/api/reference/limits) for an unfunded account: 20 RPM and 50 requests/day across free models. Even 40 one-call tasks plus two six-call comparisons exceed one day's quota. Use separate days; leave headroom for evaluator traffic. No SLA or throughput assumption. Check [model terms §5](https://openrouter.ai/terms), [provider privacy](https://openrouter.ai/docs/guides/privacy/data-collection), and the actual model listing again before enabling public access. Commercial and deployment clearance remain unverified. Free model availability, provider data handling, parameter compatibility and rate limits may change.

`runtimePlanner()` requires an exact candidate, explicit mode and server-only key. [Routing](https://openrouter.ai/docs/guides/routing/provider-selection#max-price) requires parameter support, disabled provider fallbacks and zero ceilings for prompt, completion and per-request fees. Fixed HTTPS host, no redirects, plugins, reasoning display or multi-call loop. 512 output tokens, one 8-second attempt. On timeout, quota, malformed output or a missing tool call use local rules, display the source, and retain constraints. No blind retry. `tests/planner-benchmark.ts` checks the planner independently. Require actual per-task success on independent English/Hinglish inputs, zero unsafe actions, usable tail latency, valid arguments, reliable follow-ups and quota headroom in real chat before selection. Multi-step reasoning, language fidelity, latency, charge and token measurements are unknown for both candidates. API availability in a coding client provides no application evidence.

### Phase 4 orchestration and trust

| Approach | Trade-off |
|---|---|
| Rules alone | Cheap, explainable, repeatable and available during outages. Brittle on novel language, mixed intent and paraphrases; insufficient evidence for the AI requirement. Retain for the consent boundary and clearly labeled local mode. |
| Model controlling all eight tools in a loop | Can reason over results but exposes more untrusted input, increases quota and timeout risk, and makes write authorization and recovery harder. Rejected. |
| One native planning function plus bounded server controller | Selected. Language understanding is isolated from action authority. Typed preferences plus real catalogue matches cover the small city dataset. No raw tool results sent back to the provider. A user chooses an exact item. Costs an extra selection for open-ended orders. |

Hybrid retrieval combines model-normalized or lexical terms with structured city, dietary, rating, price and ETA filtering and deterministic ranking. The full eligible city is small enough to handle server-side. An embedding service or vector index would need refresh, spend and separate safety filtering; reconsider only with measured recall or scale problems. Server templates limit fluency and prevent invented prices, availability, ETA or receipts.

For delegation, direct service calls would skip the required transport. Forwarding a sealed cookie would widen trust and risk cookie fallback. Minting an evaluator account would change owners. A signed stateless grant would still require a live session check and a shared revocation strategy. Instead, a random single-turn grant shares the conversation lease; per-POST digest lookup also checks parent session, account kind, owner and expiry. Fresh connections and discovery trade latency for simple isolation. Before hosting, verify same-origin self-fetch, platform request concurrency, protection rules, proxy streaming, and timeouts under real traffic.

**Review corrections:** A local quantity parser consumed the verb in “order 3 …”. Further tests reproduced missed “can’t eat” exclusions, non-food negatives becoming unknown allergies, “at most” becoming a restaurant, an untrusted checkout proposal changing state and busy reads reporting uncertain writes. Corrected parsing and separated direct actions from model proposals. Recovery now opens an independent read-only check with six seconds inside the lease; user inference limits complement the shared cap. Pending approval is bound to the original login even after reauthentication. Use [test evidence](TEST_PLAN.md) for the scope of each check.

### 22 Dec — Phase 3 after `5286609`

**Checkpoint decision:** preserve the tested implementation and the two existing migrations. The local schema comparison found no drift. Keep the client test-only until Genie has an authenticated path for the existing web owner. The [Phase 4 handoff](BUILD_PLAN.md#phase-4-handoff) describes that boundary. Public release still requires [hosted checks](DEPLOYMENT.md) and [ingress controls](SECURITY.md#mcp-trust-boundary).

Rechecked the original ZIP README, [brief](COMPETITION.md), [current HTTP binding](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http), [tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools), [2025 transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [official SDK](https://github.com/modelcontextprotocol/typescript-sdk) and installed declarations. Portal screenshots and hidden schemas are unavailable. The ZIP explicitly references `get_menu` on R001 and `add_to_cart` with D0001. It gives no alternative parameter names. Keep all eight names, profile bearer flow and Phase 2 snake_case fields; `confirmed:true` and the additional challenge are local protocol decisions.

| Option | Decision |
|---|---|
| Handwritten JSON-RPC over REST | Fewest packages, but would duplicate negotiation, schema validation, notification and stream behaviour. High maintenance risk. |
| Official monolithic v1 SDK (1.32.3) | Supports the initialization-era clients but misses the current revision. Brings unrelated middleware dependencies. Stateful serving would also need reliable session routing, expiry and owner binding across workers. |
| Official split v2 SDK (2.6.0) | Selected. `@modelcontextprotocol/server` plus core and OpenTelemetry API added three installed packages at runtime. `@modelcontextprotocol/client` is test-only in this phase. Both use the existing Zod 4.6.7. `createMcpHandler` accepts Fetch requests, serves both eras, and needs no second listener, external session store or paid service. |

Use the SDK's typed `Server` handlers for deterministic discovery, strict union schemas, sanitized errors and direct reuse of `commerce`. Tool metadata is generated once. Per-request factory allocation and the extra database quota operation trade some latency for isolation across instances. No session affinity, subscriptions or background jobs. Modern clients use `server/discover` and per-request metadata; older clients use `initialize` then `notifications/initialized`. Legacy replies may be SSE. Use a real Streamable HTTP client, including both Accept values. The compatibility route authenticates every request independently and keeps no handshake state.

The organiser's opaque bearer flow has no delegated OAuth server. Per-owner rate limits are a starting policy for the simulator. Reassess hosted quotas, contention, upstream timeouts and cold starts with permitted remote tests. [Test evidence](TEST_PLAN.md#phase-3-verification) distinguishes local production-build interoperability from public availability.

**Read-only review:** Considered removing the idempotency hints because duplicate placement/cancellation cannot return the original receipt. The [MCP definition](https://modelcontextprotocol.io/specification/2026-07-28/schema#toolannotations-idempotenthint) concerns additional effects with identical arguments. Retain `true` for single-use placement and terminal cancellation, explicitly document replay errors and prohibit blind retries. Keep strict approval fields without evidence for aliases. Cross-origin browser clients and JSON-RPC batches are intentionally excluded; authenticated malformed POSTs count toward the same quota. Protocol diagnostics may describe client-supplied fields. Keep credentials in the Authorization header only.

## 22 Dec — implementation choice
Start with Next.js and TypeScript, PostgreSQL, Drizzle, Zod and the official MCP SDK. Use a maintained authentication library verified for the chosen session strategy. One application keeps UI and endpoint schemas together. A separate React and FastAPI deployment adds a second build and cross-service credentials without a Python-specific need. A local SQLite file cannot provide the intended shared durable state on the proposed serverless host.
Verify transactions with the actual driver and remote Streamable HTTP on the proposed free host early. If transport fails, first test a single Node server on an eligible free host, retaining services and schemas. Free hosting, model quotas and production availability remain unverified. Twiggy Genie is a working name and has no effect on the grader contract.

### 22 Dec — Phase 1 preflight (uncommitted)

- The available brief is `COMPETITION.md` plus the ZIP README. Portal screenshots aren't in the tree. Actual `spice_level` includes 0 despite the stated 1–5. Preserve 0–5; identify by ID even where names collide. The token contract requires budget even though some M6 fixtures omit it; a future runner must supply the documented default. Keep unfamiliar allergy labels. Six catalogue cities have a meaningful simulator location; reject other cities pending organiser clarification.
- Keep one Node App Router app. Registry peer check: Next 16.5.3 + React 19.3.1, TypeScript 6.0.3 because eslint-config-next requires <6.1, Node 26 locally and [on Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). [Official MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk) v1.32.3 declares Zod 4 support; Web Standard stateless Streamable HTTP fits route handlers conceptually. Verify the chosen release with a real client in Phase 3. No MCP or model packages needed here.
- [Drizzle transactions](https://orm.drizzle.team/docs/transactions) with node-postgres allow multi-statement rollback and future row locks. Prefer a small pool over HTTP-only queries. Use a direct connection for migrations and [pooled runtime connections](https://neon.com/docs/connect/connection-pooling). Real disposable PostgreSQL for tests avoids production migrations and SQLite dialect differences.
- Use [iron-session](https://github.com/vvo/iron-session) to seal a random web session handle, and Node scrypt for passwords. Store digests for session revocation and separate bearer access. A purely stateless cookie would allow replay after logout; an external identity provider would add account setup and callback configuration. No OAuth requirement. Deny cookie writes from foreign origins.
- [Vercel Hobby](https://vercel.com/docs/plans/hobby) lists 4 active CPU hours and 1M function invocations; [Neon Free](https://neon.com/docs/introduction/plans) lists 100 CU-hours/project and sleeps after 5 idle minutes. Check account eligibility, cold starts, limits, connection counts and remote transport before relying on them. No paid fallback. Free service through January is unproven.

### 22 Dec — implementation evidence

- Migrations generated from `lib/db/schema.ts`; seed uses the existing Python standard library to read only two ZIP entries after SHA-256 verification. Zod checks the entire input, then a transaction upserts by original ID. Reject extra rows and roll back instead of deleting data. No ZIP extraction directory or third-party ZIP parser. All 430 dishes at spice 0 preserved.
- On disposable local PostgreSQL, reapplying the migration and reloading the catalogue both passed, including restoring a deliberately altered price and comparing every field. An invalid restaurant reference produced SQLSTATE 23503. A forced access-token insert failure returned 503 and left user/profile counts unchanged. This proves rollback with this driver locally; hosted pooling remains untested.
- Passwords use versioned scrypt (N=32768, r=8, p=3, random 16-byte salt, 64-byte output). Opaque 256-bit credentials allow inexpensive SHA-256 lookup and immediate DB revocation on logout. Evaluators have no web credentials. TTLs: evaluator 1 h, web 24 h. Twice the same valid profile produces independent UUIDs. An early test found iron-session accepts text appended to its inert version suffix. Validate the outer format and test both malformed metadata and invalid sealed content. Revisit the format on library upgrades.
- Money is positive to two decimals, limited by signed integer paise. Address text is saved separately from approximate city coordinates (see `lib/profile.ts`); no geocoding or real delivery. Unknown allergies are retained. No allergy compatibility decision is implemented in Phase 1. Exact token TTL, city handling beyond the six cities and budget bounds are local policies.
- Cap issuance in PostgreSQL per shared one-minute window: eval 120, signup 30, login 60. This works across function instances without trusting client IP headers. One abusive client can exhaust a shared bucket. Before public exposure review trusted ingress throttling, cleanup of expired accounts/tokens, observability and quota sizing. Do not delete historical orders via an automatic cleanup job.
- npm initially flagged the legacy esbuild nested under drizzle-kit. Override only `@esbuild-kit/core-utils` to use the kit's own esbuild 0.25.12. Clean npm ci, migration generation and audit succeeded. ESLint 9 is deprecated but the React/import/accessibility plugins here exclude 10; revisit when peers change. The development-only embedded PostgreSQL wrapper has a beta tag; tests use a new loopback cluster with a generated password each run.

### 22 Dec — cloud-only correction (supersedes the local database setup)

- The participant requires cloud-only PostgreSQL to conserve laptop RAM and storage. Removed the embedded engine dependency and local cluster/demo harness. Kept the pg client, Drizzle, SQL migration and validated seed. No new dependencies. Earlier local results are historical.
- Use standard Neon AWS/Azure hosts, certificate verification, pooled runtime connections and separate direct maintenance credentials. Require stage-specific database names, a checked direct/pooled pair and independent write confirmation. No migrations or seed during install, build or deployment. Vercel preview may use its generated HTTPS origin; production requires an explicit canonical origin.
- Historical choice (superseded below): a new database per run avoided relocating migrations with explicit `public` references. The manual database creation required for every run proved impractical.
- Verified offline rejection of ambiguous credentials, malformed targets, privileged identities and Vercel scope conflicts. Actual Neon permissions, transactions, cold starts, browser and remote deployment remain unverified. See [Neon roles](https://neon.com/docs/manage/roles), [Neon pooling](https://neon.com/docs/connect/connection-pooling), [pg TLS](https://node-postgres.com/features/ssl) and [Vercel environments](https://vercel.com/docs/environment-variables/system-environment-variables).

### 22 Dec — reusable `twiggy_testing`, single-use schemas

**Acceptance evidence:** Two simultaneous combined runs and two standalone invocations passed on 22 Dec. [Observed results](TEST_PLAN.md) support retaining the existing per-connection schema checks and single-use journal design. Cleanup releases clients, servers and temporary files and removes the test's injected constraint. Completed schemas remain for inspection. Destructive maintenance still requires independent authorization for each reviewed target. Keep concurrent verification bounded to two invocations on the current setup.

**Decision:** keep the existing database on the testing branch. Claim an unpredictable schema atomically for each invocation. Scope each physical connection, test journal, foreign key, enum, fixture and browser session to the same run. Use separate screenshot paths. No database creation, cleanup key or automated deletion. See [architecture](../ARCHITECTURE.md).

| Alternative | Assessment |
|---|---|
| Roll back a transaction after the suite | Useful for one-client service tests. The HTTP servers and browser workflow open other connections, commit independent transactions and verify persistence after reload. An outer transaction cannot isolate those effects. |
| Shared tables with run IDs or selective deletes | Requires changes to production keys, global counters and every ownership query. The test that intentionally adds a failing constraint would still affect other runs. Interrupted cleanup leaves shared state. |
| Separate database per run | Strong boundary but requires manual provisioning or extra credentials. The limited role must keep `NOCREATEDB`. |
| Single-use schemas in the testing database | Supports concurrent runs and the original assertions. Requires checked migration relocation, controlled search paths and separately approved retention management. |

The target pin combines a confirmed direct host, three excluded endpoint IDs, the testing branch ID and server identity. [Neon's compute configuration](https://github.com/neondatabase/neon/blob/main/compute_tools/src/config.rs) sets the branch and endpoint fields when available. Fail closed if either is absent or inconsistent. The [pg pool setup hook](https://node-postgres.com/apis/pool) verifies each new client. A schema isolates trusted harness operations; database ownership still permits intentionally qualified access outside it. Keep the role restricted to this branch.

Review future migrations before allowing them in live tests. The application migration is unchanged; only a temporary reviewed copy has its five explicit `public` qualifiers redirected. An unknown SQL hash or migration journal stops the test migration. Retained schemas consume free storage. Reassess retention before quota pressure; any destructive action needs a separate review and exact target approval.

### 22 Dec — Phase 2 contract and trade-offs (after `ba84e03`)

Sources: [competition transcription](COMPETITION.md), [build plan](BUILD_PLAN.md), [security acceptance](SECURITY.md), original ZIP README and the distinct intent expectations. The original portal screenshots are absent. The brief fixes `POST /api/eval/token`, `/mcp`, tool names, ID preservation, confirmation before ordering, asking again **above** ₹2,000, structured availability and prep plus travel. The following choices are local policies pending organiser clarification.

| Approach | Why accept or reject |
|---|---|
| Process memory, timers and route-local checks | Low initial latency, but workers can disagree on cart, expiry and order progress. Restart and concurrency tests would be unreliable. Duplicated MCP checks could diverge. |
| Shared services, existing transactional driver, persisted time | Selected. The same schema and operation functions can serve multiple transports. A profile row serializes one owner's writes without locking other customers. PostgreSQL adds network round trips, but keeps ownership and rollback explainable. Bounded city reads, one menu query, no worker or new spending. Revisit SQL pushdown and batching after real hosted latency measurements. |
| Separate service, jobs and distributed locks | Additional credentials, deploys, retries and failure states without a required external delivery integration. Reconsider for real dispatch or payments. |

- **Availability:** `is_open:false` is absolute. No wall-clock dependency in normal matching or checkout. `open_at` filters a requested local time in `[start,end)`; overnight is `time >= start OR time < end`. Malformed hours fail that filter. Enforcing live hours would leave all intents without inventory around 09:00. Confirm before changing. Time filters have no scheduling effect.
- **Food:** Restrictiveness is nonveg → eggetarian → veg → Jain. The stricter diet and union of exclusions win. Jain needs veg plus `jain_friendly`. Egg conflicts check structured type as well as tags. A user allergy outside the seven supplied tags (including fish) blocks even a dish with an empty list. For covered allergies, empty means no listed conflict. There is no independent ingredient or cross-contact evidence. No free-text inference.
- **Request:** One restaurant, 1–99 per dish. Cart restrictions only tighten until the request ends by clearing, removing the final item or ordering. Filters alone do not create conversation memory. `max_total` is inclusive per the intent expectations; `max_price` filters unit prices. No service fees or taxes in the source. All sums and comparisons use paise. Saved budget is a preference with mandatory extra approval if exceeded; hard limits always win. One extra approval covers both threshold warnings. Exactly ₹2,000 alone does not trigger it.
- **Consent:** Five-minute owner-bound previews with an explicit `confirmed:true` request. The extra challenge is generated only after that request. A client can assert consent; only a later trusted Genie controller can tie both steps to distinct genuine user actions. The external evaluator schema for these fields is unknown. No claims about external interoperability.
- **Time:** Great-circle distance, Earth radius 6,371 km, 20 km/h, round travel upward. Use city coordinates from `lib/profile.ts`, even for free-text web addresses. Parallel items use maximum prep, independent of quantity. Simulate ACCEPTED after 15 seconds, PREPARING after 45, OUT_FOR_DELIVERY at prep, DELIVERED at ETA. Cancel before 45 seconds. All original prep values are at least ten minutes. These delays and cutoff are simulator choices.
- **Persistence:** [PostgreSQL locking](https://www.postgresql.org/docs/19/explicit-locking.html) with [Read Committed](https://www.postgresql.org/docs/19/transaction-iso.html) and explicit row locks avoids cross-instance races. Use unique confirmation and reject replay. The profile must exist before locking. Scanning the small list of owned items on edits trades some writes for simple atomic swap semantics. Retained previews and run schemas consume storage; review retention and abuse limits before public traffic.

**Failure and correction:** A stricter preview cap of ₹342.99 for a ₹343 cart correctly rejected the preview, but the exception rolled back the new cap too. A focused live test observed `undefined` on the subsequent cart read. Preserve valid newly declared restrictions and increment the version on domain refusal without replacing the original lines. Report the policy error after commit. Stale version and malformed input still fail before mutation; unexpected failures still abort the transaction.

**Review correction:** Rechecking the whole cart prevented removing any single item if two items had become unsafe. The focused offline case reproduced `FOOD_CONFLICT`. A removal may now leave a blocked cart; it can never add a dish. Other edits must make the resulting cart eligible. Preview and placement still reject all blocked carts. Explicitly empty and rebuild to relax a limit; accepting a larger limit on an ordinary add could silently bypass a previous hard maximum. Live tests verified both repairs and rejection of prior approvals. Review authenticated commerce throttling before public traffic; this phase retains the existing issuance limits.
