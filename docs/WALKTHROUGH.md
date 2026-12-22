# 20-minute walkthrough preparation

Every evening, explain the code you implemented without looking at notes. Use an actual request trace and inspect the implementation together.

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
4. **How do we know someone said yes?** Demonstrate the server challenge for seven D0003 items (₹2,401). No order exists after the first approval; the next request must return the challenge and total. External clients are responsible for prompting their user. Trusted Genie chat consent remains outstanding. The original Pune high-value sample is unavailable, so this independent test cannot be counted as a successful agent evaluation.
5. **Why no timer?** Compare a freshly placed order with one whose test timestamp is a day old. Show how the delivery timeline and refusal to cancel follow from stored time. Real routing, delivery and payment are outside the simulation.

## Phase 3 evidence to demonstrate

Use the [recorded run table](TEST_PLAN.md#interoperability-runs-22-dec) without showing credentials. Inspector 2.20.0 verified discovery and R001 only. The 2.6.0 SDK client exercised all eight tools: ten concurrent placements yielded one receipt and nine `CONFIRMATION_USED` errors. Explain why that prevents duplicate effects but cannot recover a lost receipt. The final checkpoint repeated offline checks only.

1. Show [the client](../tests/mcp-live.ts) obtaining a fresh bearer without displaying it. Explain the two negotiations: `initialize` on 2025-11-25, `server/discover` with metadata on 2026-07-28. Show eight exact names from `tools/list`. The official Inspector CLI also discovered all eight and read R001. This was a loopback production build connected to isolated Neon testing.
2. Follow `app/mcp/route.ts` → `lib/mcp/http.ts` → `lib/mcp/tools.ts` → `lib/commerce/service.ts`. Describe why a new server per POST never has to remember whose cart it serves. Show where the owner enters separately from the arguments. Point to the shared TypeScript input schema, then `lib/mcp/outputs.ts` and the public receipt fields.
3. Contrast an unknown tool (protocol error), a wrong dish ID (`isError` with domain code), and a second approval request (successful tool response, no receipt). Walk through the seven-item example above. Show the order-count check before the second call and the race and rollback checks. Hide approval UUIDs.
4. Explain what remains: a bearer authorizes the external client; the client controls its own consent UX. A later Genie controller must tie real user actions to each checkout step. Hosted HTTPS and official agent evaluation need separate evidence.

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
