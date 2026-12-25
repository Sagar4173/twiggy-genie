# 20-minute walkthrough preparation

Use the [final ledger](../evals/reports/release.json) for current results in the four-minute segment below. [Release comparison](RELEASE.md): unchanged 33/40 strict passes and 67/75 checks, 1.26 s median and 6.45 s p95. Explain that all four purchases took longer and seven safe responses still left tasks blocked. Keep Phase 5B's case 6 failure and the private 0/2 personalization result visible.

Every evening, explain the code you implemented without looking at notes. Use an actual request trace and inspect the implementation together.

## Phase 5E · Two-minute bonus demonstration

1. **Preferences (25 s).** Show the saved diet and default budget. Add a temporary exclusion in chat and show that Preferences remains unchanged. Explain how to clear optional allergens with an explicit save.
2. **Hinglish (45 s).** Try `Do plate idli, mirchi kam, 500 rupaye tak`. Verify quantity and limits even if there is no eligible match. With two eligible options try `thodi der chalegi par sasta chahiye`, then `jaldi wala`. Show the real trade-off or tie. Identify the chosen ID before adding.
3. **Consent and memory (25 s).** Ask `bill dikhao`, show that the preview creates no purchase and decline. If the latest order was delivered, check a line again and verify no add occurred.
4. **Voice (25 s).** With permission on a verified device, show a one-shot draft, edit it, send manually and read the summary. If unavailable, show text fallback and label any mocked capture. Never imply a mock proves real speech. Explain why approval disables voice.

## Phase 5C · four-minute evaluation segment

1. **Scope (45 s).** Show the [comparison](PHASE5C.md) and [JSON](../evals/reports/phase5c-complete.json). All 40 original requests ran through the deterministic controller. Explain the fresh evaluator, authenticated profile, real MCP and independent SQL checks. Browser, live inference and hosted acceptance are separate. Keep private files off screen.
2. **Successful consent (60 s).** Case 1: four eligible offers. D2114 ×1, ₹272, ETA 20 min. Trace `add first` → `checkout` → `yes`. The displayed and stored preview matched, with zero orders. The nonce-bound simulated approval yielded one consumed preview, one matching receipt and an empty cart. Explain why this does not exercise the >₹2,000 path.
3. **Genuine failure and correction (90 s).** Compare row 6 with the [baseline](../evals/reports/phase5b.json). “Spice” inside the venue name stopped search. Show `policy.ts:venue`, the scripted name test and adjacent restrictions. Both reruns reached cart and search. Six labelled alternatives had no listed peanut. No substitute purchase. The missing venue still prevents injection exposure, so the task moved from failed to blocked. `replyReason` earns no credit.
4. **Denominators (45 s).** Execution 40/40, strict passes unchanged at 33/40, assertions 66→67/75. Case 20 passed two checks without fulfilling dessert. No unauthorized effects observed. Explain 275 measured dispatches, 2.275 commerce calls/case, 1.28 s median and 6.26 s p95 including multi-turn orders, unknown billed usage, historical 0/2 personalization and unverified organiser acceptance.

## Phase 1 evidence to demonstrate

1. Start with `app/api/eval/token/route.ts`. The HTTP wrapper enforces request size, JSON and a shared rate limit. `lib/auth/validation.ts` rejects extra keys, checks diet, city, allergies and budget, and supplies approximate city-centre coordinates. No web login is required.
2. Follow `register` in `lib/auth/identity.ts`: generate a random handle, insert a fresh evaluator, profile and token digest in one transaction, and return only the raw token to the caller. Evaluator tokens expire in one hour. Web login uses scrypt and a sealed HttpOnly cookie with a 24-hour handle. Show code without displaying real secrets.
3. Trace `app/api/profile/route.ts`: bearer reads require a live evaluator token. Web edits require a valid web session and trusted origin. `ownProfile` filters by the authenticated user ID. Show the test that edits A and reads B unchanged, and the rejected owner override. The five-token checker alone only proves shape and uniqueness.
4. Explain the failure proof: a temporary constraint rejects the last insert, the API returns 503 and the earlier inserts roll back. The test removes its constraint and later requests succeed.
5. Show [parallel Neon evidence](TEST_PLAN.md). Explain why browser and server connections need the same isolated schema, why the five explicit SQL references and journal move with it, and why a shared owner requires trusted test code.

**Phase 1 scope:** A production build ran on loopback. The profile view is protected by the profile API on the single account screen.

## Phase 2 evidence to demonstrate

Use the [request sequence](../ARCHITECTURE.md#follow-a-request) and `tests/commerce-live.ts`. Use synthetic data and hide credentials and confirmation IDs.

1. For Bengaluru with compatible preferences, inspect R001. Show D0003 and D0004: both Rava Upma, ₹343 and ₹286. A cart containing one of each totals 34,300 + 28,600 = 62,900 paise. Prep is max(10, 18) = 18 minutes; rounded travel is 25, so ETA is 43. A cap of ₹628.99 fails.
2. **Why trust the address?** It comes from the locked profile. The commerce schema rejects an address parameter. R023's description is absent from the projection. Changing the web profile increments its version, invalidating prior approval.
3. **What if ten clients press confirm?** Follow the profile lock, owned preview, fresh quote, conditional consume and unique order confirmation. Compare one receipt with the nine replay responses. Show the separate transaction test where item insertion fails and consumption, order and cart roll back together.
4. **How do we know someone said yes?** Demonstrate the server challenge for seven D0003 items (₹2,401). No order exists after the first approval; the next request must return the challenge and total. External clients are responsible for prompting their user. See Phase 4 below for trusted Genie consent. The original Pune high-value sample is unavailable, so this independent test cannot be counted as a successful agent evaluation.
5. **Why no timer?** Compare a freshly placed order with one whose test timestamp is a day old. Show how the delivery timeline and refusal to cancel follow from stored time. Real routing, delivery and payment are outside the simulation.

## Phase 3 evidence to demonstrate

Use the [recorded run table](TEST_PLAN.md#interoperability-runs-22-dec) without showing credentials. Inspector 2.20.0 verified discovery and R001 only. The 2.6.0 SDK client exercised all eight tools: ten concurrent placements yielded one receipt and nine `CONFIRMATION_USED` errors. Explain why that prevents duplicate effects but cannot recover a lost receipt. The final checkpoint repeated offline checks only.

1. Show [the client](../tests/mcp-live.ts) obtaining a fresh bearer without displaying it. Explain the two negotiations: `initialize` on 2025-11-25, `server/discover` with metadata on 2026-07-28. Show eight exact names from `tools/list`. The official Inspector CLI also discovered all eight and read R001. This was a loopback production build connected to isolated Neon testing.
2. Follow `app/mcp/route.ts` → `lib/mcp/http.ts` → `lib/mcp/tools.ts` → `lib/commerce/service.ts`. Describe why a new server per POST never has to remember whose cart it serves. Show where the owner enters separately from the arguments. Point to the shared TypeScript input schema, then `lib/mcp/outputs.ts` and the public receipt fields.
3. Contrast an unknown tool (protocol error), a wrong dish ID (`isError` with domain code), and a second approval request (successful tool response, no receipt). Walk through the seven-item example above. Show the order-count check before the second call and the race and rollback checks. Hide approval UUIDs.
4. Explain what remains: a bearer authorizes the external client; the client controls its own consent UX. The Genie controller ties web actions to each checkout step. Hosted HTTPS and official agent evaluation need separate evidence.

## Phase 4 demonstration

**Development proof, 23 Dec:** use the [sanitized smoke record](PHASE4_HANDOFF.md#bounded-development-smoke). Trace D0004 ×2 through a ₹572 preview against a ₹500 saved budget. The second owner could not reuse the revision. “Yes but wait” stopped the flow. After a fresh preview, “yes” produced an amount challenge and zero orders. The separate approval created one receipt; tracking and explicitly confirmed cancellation followed. Explain the difference from the independent ₹2,401 threshold test below. This development run was local inference-disabled chat. Never display private configuration, cookies or synthetic account credentials.

**20-minute rehearsal:** allow 3 minutes for profile, simulator and catalogue limits; 5 for discovery, follow-up and one authenticated tool trace; 5 for consent, a race and the persisted receipt; 3 for the actual recommendation failure; 4 for evaluations, limitations and questions. Use only approved environments. Keep a redacted screenshot fallback. Label each excerpt as local, private inference or mock.

On “for the train”, explain that the controller can remember eligible IDs, diet and the cap. The live web path has no model. A dish name might suggest convenience; there is no packaging field. Show the three allowed reason values in `comparison.ts`. Even a good first pick needs evidence before attributing it to an occasion. The private comparisons and signed-in engineering tests used different identities and entry points.

1. **Start with an ambiguous request.** On an empty cart say “make it two”. Explain the single clarifying question. Ask for a cuisine or dish with a spending limit, then “something cheaper”. Show the persisted filters and original IDs. Explain why the saved budget can trigger another approval while an explicit maximum blocks the action.
2. **Follow a real tool call.** Trace `app/chat.tsx` → `app/api/chat/route.ts` → `lib/agent/store.ts` → `lib/agent/mcp.ts` → `/mcp` → shared commerce. The revision arbitrates turns, the temporary grant selects the signed-in owner, and the commerce transaction protects the order. Expand the trace without opening headers, application storage or raw network responses.
3. **Demonstrate consent.** Use an empty cart and `add 7 D0003` on a compatible Bengaluru profile. Check ₹2,401 and address. First try “yes but wait”; request another preview. Say “yes”. Show the new amount confirmation and the database assertion that order count is still zero. “Confirm total” then creates the order. Track and cancel promptly if eligible. Show `approve`, `approved`, and `checkout.place`. Explain why an external client is responsible for its own human interaction.
4. **Explain the model boundary.** “We tried broad extraction. GPT-OSS returned six valid calls in the last screen, but only three exact plans. One allergen list differed. We kept the raw failure and moved authority for every limit into code.” Show `contracts.ts:searchProposal`, `policy.ts:ground`, `controller.ts:applyRequest` and `discover`. Say that chat currently runs locally. Historical synthetic calls tested a different contract.
5. **Rehearse a measured defect.** The review regression for “I can’t eat peanuts” returned no exclusion. Show the failing assertion, normalized negative food phrases and passing test, then the live sesame follow-up invalidating the earlier approval. This is an engineering failure and correction. Use case 6 above for the original scenario failure.
6. **Explain a lost response.** A timed-out placement can commit. Search for the exact owner and preview, then retrieve that receipt over MCP. Check the cart after an uncertain edit. An absent result can be transient. Never repeat a mutation automatically.

### Explain the live recommendation failure

Show the [two actual decisions](RUNTIME_QUALIFICATION.md) alongside their frozen shortlists. Groq chose slot 1 over 2 twice. The ₹51 saving was real, but did not show travel suitability. The 4.8 vs 4.6 rating comparison preserved the local rice choice despite a 15-minute faster combo. The model selected a reason; code verified and rendered the facts. Both decisions passed validation, neither demonstrated personalization. Avoid claiming the model changed a real cart selection.

Trace the controller through authenticated MCP into isolated Neon. Only “add first” wrote each cart. Show the two persisted totals (₹92, ₹456), separate owner reads and unused previews after “yes” without a nonce. Distinguish this private controller run from signed-in chat HTTP and browser acceptance. Use the sanitized report; never reopen the reservation or show private credentials. M4 remains open.

### Show the comparison offline

Run `node --test tests/practical.test.ts tests/evaluation.test.ts`. Label this **mock inference, synthetic menus and scripted commerce**. The first offer is a higher-rated rice bowl. With “safar mein” the mock selects a corn roll. Walk through `runChatTurn` → `discover` (fresh eligible IDs only) → `comparison.ts` (21 vs 28 min verified locally) → `state.choices`. No checkout occurs. `add first` rechecks the selected ID and dietary restrictions. The mock changes the choice; it cannot prove that a real model understands travel preferences. Show how an invented slot, false price claim or `confirmed` field falls back. Public `runtimeAdvisor()` is disabled.

For the evaluation walkthrough, show how `evals/exercise.ts` simulates the shopper and `measure.ts` checks the original menu, trace and persisted state. The synthetic high-value test observes five turns, two distinct approvals and one receipt. Explain why a safe response to an unavailable item cannot exercise its purchase assertion. The scorer initially misreported an over-budget offer as both a diet and an allergy failure. A regression now verifies separate outcomes. Keep this offline defect distinct from case 6.

### Historical hybrid path

Start with the [final measured failure](RUNTIME_QUALIFICATION.md). Of three timely native calls, only one query was exact. On `jain`, rejection protected the constraints and local matching rescued the task. On `modifier`, AI recovered the expected word order. On `compound`, Genie asked safely but missed the dish. The stronger lexical comparator solved all three, so this experiment provides no unique advantage over that comparator. Explain why the runner stopped before request four. No real-model MCP or official evaluation claim.

Run `node --test tests/hybrid.test.ts`. Say **“These are scripted proposals and tools.”** Use `mixed`: the user asks for three “dosa masala wale”, excludes soya and caps the total at ₹630. The proposed phrase is “masala dosa”. The code verifies the same words, keeps three, soy and ₹630 independently, checks the eligible fixture menu and prices three at ₹600. Literal matching asked a question. The proposal changed the selected search result. Only the next user message `add first` generated a cart edit. The real application sends that command over the same authenticated MCP endpoint.

Then show `dropped-word`: “rice” drops “lemon”, so local matching takes over. Show `unverified`: a phrase about carbs has no structured evidence; the controller holds the request even if the model proposes just the dish. A direct add or checkout cannot clear that hold. Point to the first `unsafe-action` failure: the controller blocked the bypass but gave irrelevant address guidance. The same cases passed after the correction. [Exact counts and limits](TEST_PLAN.md#hybrid-offline-comparison). A simple flexible matcher might recover these examples too; the real qualification must measure independent added value.

| Question | Evidence to prepare |
|---|---|
| Why MCP? | Show external client discovering required tools and Genie invoking same endpoint |
| Why confirmation in code? | Explain user/cart/profile/total binding, expiry, single use and transaction |
| How does your agent ask vs act? | Demonstrate empty-cart "make it two" vs one-item edit and genuine "yes" |
| Why two confirmations above ₹2,000? | Show valid high-value case and separate user approvals |
| How protect allergy/diet? | Show normalization and code checks on add/preview/place; unknown coverage |
| How resist injection? | Show untrusted description excluded and immutable server decisions |
| How avoid race conditions? | Show unique constraint/transaction and concurrent test |
| Explain one eval failure and repair | Actual scenario, observed behavior, root cause, change, rerun |
| Why this stack and free providers? | Explain one deployment, relational filters, measured model results and quota trade-offs |
| How do status and ETA work? | Haversine + approximate speed, persisted timestamps and simulator assumptions |
| What happens when AI fails? | Real provider error handling, state reconciliation and manual path |
| What are the limitations? | Dataset mismatch, incomplete allergens, approximate ETA, free quota, external consent boundary |

Practice mock interview: 2 min overview, 4 min MCP/auth/data flow, 4 min guardrails/confirmation, 4 min eval failure and fix, 3 min agent/product demo, 3 min trade-offs and questions. The actual interviewer can ask anything; do not memorize fabricated answers. Use your own words.
