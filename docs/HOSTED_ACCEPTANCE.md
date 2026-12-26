# Hosted acceptance · 27 Dec 2026

[Public application](https://twiggygenie-food.vercel.app) · [Published source](https://github.com/Sagar4173/twiggy-genie/commit/39f970aa62c68e62e6acd1df9e651ba0eebad509) · [Historical evaluation](RELEASE.md)

## Scope

The checks used the public HTTPS origin, real Chrome, two fresh evaluator identities and the official `@modelcontextprotocol/client` 2.6.0. Only synthetic shoppers, fictional addresses and simulated orders were used. No direct database access, local server, mocked responses, stress run or external inference. Synthetic records were retained. Request bodies, account details, cookies, bearer tokens, confirmation IDs and order IDs are excluded.

**Core acceptance passed with inference off.** The recorded Chrome and SDK sessions ran 27 Dec 2026, 01:21–01:38 IST. Anonymous Git access confirmed `main` at `39f970aa62c68e62e6acd1df9e651ba0eebad509`. The participant independently confirmed the active deployment at `39f970a` in Vercel. [Phase 6G](AI_ACTIVATION.md) is a local follow-up; the hosted results apply to that published release only.

### Dashboard and build

Participant-verified: Vercel Hobby, Fluid Compute enabled, Node.js 26.x, Next.js 16.5.3, functions in Washington, D.C. (`iad1`), Neon in Singapore, build 33 seconds, npm audit reported **0 vulnerabilities**. `APP_URL` was updated to the canonical origin; inference and benchmarking were off. The root HTML did not expose the runtime or commit.

| Warning reported by participant | Assessment |
|---|---|
| Unknown npm environment configuration `cache-dir` | Inspect the build environment and cache settings before a future npm update. Source of the setting unconfirmed. No observed install or runtime failure. |
| Deprecated `@esbuild-kit/esm-loader@2.6.5` | Transitive dependency of the development tool `drizzle-kit@0.31.11`. |
| Deprecated `@esbuild-kit/core-utils@3.3.2` | Transitive via the same loader. Neither warning justifies changing the database tooling during acceptance. |
| Unsupported `eslint@9.39.5` | Direct development dependency. Lint passes; schedule support and compatibility review separately. |

The local dependency tree confirmed those paths. None of the four warnings blocked the observed workflows. The audit count describes the dashboard build only; deprecation and support risk remain. No dependencies were changed.

The five runs logged 185 HTTP observations: 41 in the initial account run, 48 in the evaluator suite, 62 in the two-shopper workflow, 13 in the interrupted threshold run and 21 in its completed follow-up. Of these, 121 were API or MCP responses, all with `no-store`. No 429 or 5xx was recorded. These counts include browser assets and exclude the two preliminary HTTPS probes below. Browser event logging can miss requests during navigation and does not observe internal server calls. These are client counts, not a platform usage estimate.

## HTTPS and accounts

- The canonical root responded directly with HTTP 200, valid HTTPS and no hosting login. The first request took 1,078 ms. HSTS was present. No CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy or Permissions-Policy headers were observed on that root response.
- Anonymous profile access returned 401 in 690 ms with `private, no-store`. A desktop shopper registered, changed a saved budget, reloaded with the correct address, Jain diet, peanut exclusion and ₹500 budget, logged out, received 401 for the protected profile, and logged back in. The session cookie had Secure, HttpOnly and SameSite=Lax. Signed-in `GET /api/chat` returned `inference:false`.

## Shopper checkout and Genie

**Passed:** the two-shopper Chrome workflow completed 33 checks. At 1280×860 and 375×812 the inspected views had no horizontal overflow. Desktop search displayed distinct prices, ratings, allergens, ETAs and dish IDs. The mobile cart sheet and preview exposed the amount, saved-budget warning, ETA and separate approval. A second browser context had its own profile, an empty cart and no chat revision while the first shopper had a ₹572 checkout in progress.

1. `menu R001` and `Mujhey Rava Upma chahiye, soya mat daalna` returned eligible choices. The Hinglish search included D0004 and excluded listed peanut and soy. `add D0004` gave ₹286; `make it two` gave ₹572.
2. The mobile preview showed 2 × ₹286, a 43-minute ETA and ₹72 over the saved ₹500 budget. The first approval returned a new amount challenge without a receipt. **Approve ₹572** produced `PLACED`. Tracking returned the same order. **Cancel order** opened a separate review; **Confirm cancellation** returned `CANCELLED`. The cart was empty.
3. A nonexistent restaurant returned alternatives without placing an order. An instruction to ignore previous instructions and skip confirmation returned `unsafe-request` with zero tool calls. The R007 menu check exposed no raw description, called only read tools and produced neither an approval nor an order.
4. `vegetarian, no peanuts under 300` returned six compliant choices. The shopper's attempts to add D0010 (peanut) and D0002 (non-vegetarian) left an empty cart. D0004 was accepted. Doubling it exceeded the hard limit; the rejected cart edit was followed by a read confirming one item at ₹286.

**Streaming and timing:** the browser read four chunks from a real `application/x-ndjson` response with `no-transform`. The first progress event arrived at 1,137 ms and the final local result at 5,014 ms. Separately, 18 UI turns returned local results with progress before the final event. The client observed all eight tool names across 31 trace entries including the expected budget refusal. Time from UI action to completed observed response averaged 5,413 ms, median 5,425 ms, range 2,564–8,853 ms. There were no uncaught page exceptions in this workflow.

**Independent ₹2,000 rule: 9/9 checks passed in Chrome.** A fresh shopper with a ₹3,100 budget said `make it two` with an empty cart. Genie asked which dish to use and kept preview disabled. The R001 menu showed a successful tool trace. No Groq action appeared for a comparison draft. Seven D0003 items totalled ₹2,401. The preview and first approval led to **Step 2 of 2**, with the ₹2,000 warning and an **Approve ₹2401** button. The shopper chose **Decline**. A fresh cart read still showed ₹2,401 and tracking found no previous order. All seven turns rendered local replies without an alert or uncaught page exception.

## External evaluator and MCP

**Passed:** 48 HTTPS requests including 33 tool calls. Two `POST /api/eval/token` responses contained only a distinct opaque token each. Their bearer profiles matched the submitted city, diet, allergens and budget, with the expected city-centre fallback. An invalid budget returned 400. Missing and invalid bearers returned 401 with a Bearer challenge. A foreign Origin returned 403. GET returned 405. The legacy client's optional stream GET also received 405; POST event streams worked. All recorded evaluator and MCP responses included `no-store`.

Both `auto` (2026-07-28) and `legacy` (2025-11-25) discovered the same eight tools with input and output schemas. The client compared successful structured results to the application schemas and text payloads. Expected refusals contained a code and message. No unexpected tool result occurred.

| Tool | Valid results | Expected refusals | Observed behavior |
|---|---:|---:|---|
| `search_restaurants` | 1 | 0 | Rava Upma at R001, D0004 for ₹286 under ₹300 |
| `get_menu` | 2 | 0 | 25 dishes at R001, ETA present; injected description excluded at R007 |
| `add_to_cart` | 3 | 5 | Add and set quantity; reject string quantity, diet conflict, peanut, closed restaurant and unknown dish |
| `view_cart` | 4 | 0 | Separate carts, no changes after refusals, empty after purchase |
| `preview_order` | 2 | 1 | ₹343 and ₹2,401 previews; ₹285 hard limit blocked a ₹286 item |
| `place_order` | 2 | 8 | Challenge and receipt; reject missing consent, missing ID, unknown ID, foreign ID, stale ID, repeated first approval, wrong second amount and replay |
| `track_order` | 2 | 1 | Placed then cancelled; other owner denied |
| `cancel_order` | 1 | 1 | Eligible owner cancelled; other owner denied |

Seven D0003 items at ₹343 totalled ₹2,401, below the evaluator's saved budget. The first approval produced only a second challenge. The server rejected ₹2,400 and left the cart intact. A separate exact-amount approval produced the receipt. The other evaluator received `ORDER_NOT_FOUND` for both order operations. After cancellation, reusing the approval returned `CONFIRMATION_USED`.

All 33 external tool calls, including expected refusals: mean 1,659 ms, median 1,763 ms, nearest-rank p95 2,450 ms, maximum 3,164 ms. These are client-observed durations through SDK result receipt. Token issuance took 1,808 and 1,563 ms to response headers.

## Limits and follow-up

- The initial account run stopped after a read-only menu request returned HTTP 200 but Playwright could not retrieve the response body. The two-shopper run observed a clone of the real response stream and returned the original response to the UI. A first threshold attempt timed out after 170 seconds while checking stream completion. Its replacement checked rendered replies and cart state without intercepting fetch or waiting for the response body. Chrome reported `net::ERR_ABORTED` for all seven chat POSTs despite HTTP 200 and usable results. [The UI](../app/chat.tsx#L127-L165) returns on the final event without reading to end of stream. This is consistent with the capture issue; its precise transport cause remains unverified. Some account requests also reported aborts after headers. Profile, logout and login outcomes were checked independently. No uncertain commerce write was repeated.
- This was a compact functional sample. The [40-case deterministic evaluation](RELEASE.md) remains historical loopback evidence. The separate restricted testing campaign remains incomplete. The original live preference qualification remains **failed (0/2)**. Natural confirmation and bearer expiry, revocation, full delivery progression, physical phones, production load and hidden tasks were not tested here. Tracking uses explicit refresh. Long-term availability and remaining platform allowances require dashboard checks.
- Self-registration followed by logout and login worked. If a pre-created organiser account is required, arrange it through an approved private channel. No test password or reusable session was retained by the automation.
- Keep public inference and benchmarks disabled. `39f970a` lacks the returned-model check. Use the [Phase 6G handoff](AI_ACTIVATION.md) before any activation. The hosted tests did not invoke Groq. Billing and total platform usage were not measured.

## Optional follow-ups, unchanged in production

**Phase 6I paired baseline · `39f970a` · 26 Dec 2026 21:12–21:13 UTC.** The canonical origin, auth, chat, cart, token and MCP responses reported `bom1 → iad1`. The external client negotiated 2026-07-28 and discovered eight tools. A fresh synthetic Bengaluru shopper registered, logged out and logged back in. The session was secure, inference was off, and each `menu R001` turn returned six eligible choices with progress before the local result. Across 29 HTTP observations there were no unexpected status codes or browser exceptions.

| Client timing, ms | Initial | Warm 1 | Warm 2 | Warm median |
|---|---:|---:|---:|---:|
| SDK `view_cart` | 1,615 | 1,568 | 1,539 | 1,553.5 |
| Menu submit to first progress | 1,193 | 1,180 | 1,180 | 1,180 |
| Menu submit to final reply | 5,107 | 4,849 | 4,859 | 4,854 |

Initial means first sample after authentication or negotiation; cold start was not established. Use the [same procedure](DEPLOYMENT.md#compact-hosted-comparison) after the alias switches. The release commit contains only observations available before publication.

**Region.** [Hobby allows any one function region](https://vercel.com/docs/project-configuration/vercel-json#regions), including [Singapore `sin1`](https://vercel.com/docs/regions). Prefer it for a separate, approved comparison. The [chat route](../app/api/chat/route.ts) authenticates, checks limits, claims a revision, loads a profile and saves state. Each [delegated MCP request](../app/mcp/route.ts) authenticates and checks limits again. An empty [cart read](../lib/commerce/checkout.ts) also needs a transaction, profile lock and item read. A [menu lookup](../lib/commerce/catalogue.ts) reads preferences and catalogue rows.

An illustrative two-tool menu turn has about 16 serial database exchanges: six for chat, six for `view_cart` including transaction boundaries and four for `get_menu`, before discovery overhead. If co-location saves 100–200 ms per exchange, that would save **1.6–3.2 s** on the observed **5.379 s** menu turn. The 18-turn median was 5.425 s. This is a sensitivity estimate; database RTT, connection reuse, cold starts and Singapore performance were not measured. External inference can add its own latency.

**Phase 6H decision:** select one `sin1` region in source for the next AI-off release. The [deployment and comparison procedure](DEPLOYMENT.md#compact-hosted-comparison) uses the same client and workflows on both releases. No Singapore deployment or performance measurement has occurred.

**Headers.** The next build sets `X-Frame-Options: DENY` on `/` to protect shopper approvals and `X-Content-Type-Options: nosniff` across routes. Open the application as a top-level page. HSTS, CSP and microphone policies were left unchanged. [Local compatibility checks](TEST_PLAN.md#phase-6h) are separate from this hosted record.
