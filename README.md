# Twiggy Genie

India AI Open Round 2, AI Engineer – Build. **[Phase 5E A–E](docs/PHASE5E.md), Neon PostgreSQL only.** Signed-in Genie chat uses the same [MCP](#external-mcp-client) tools as external clients. Simulated orders only. Public inference is disabled. Private preference interpretation passed 6/6 synthetic cases and [2/2 signed-in loopback workflows](docs/RUNTIME_QUALIFICATION.md#signed-in-model-integration--25-dec-2026). Both authorizations are consumed. All 28 historical attempts and the failed 0/2 personalization result are preserved. [Status](docs/FEATURE_STATUS.md) · [Scenario coverage](docs/AGENT_COVERAGE.md) · [Walkthrough](docs/WALKTHROUGH.md) · [Phase 5F acceptance](docs/PHASE5F.md) · [Trade-off qualification](docs/RUNTIME_QUALIFICATION.md#private-trade-off-qualification--25-dec-2026).

[Setup](#offline-checks-no-database) · [Environment template](.env.example) · [Test logins](#test-logins) · [Evaluator token and MCP](#http-contract) · [Feature status](docs/FEATURE_STATUS.md) · [AI usage log](AI_USAGE.md)

**[Open Twiggy Genie](https://twiggygenie-food.vercel.app)** · [Hosted acceptance, 27 Dec 2026](docs/HOSTED_ACCEPTANCE.md) · [Test logins](#test-logins). The participant deployed the simulator on Vercel Hobby with public inference off. The separate restricted-role testing campaign closed incomplete before registration. The loopback and evaluation results below describe their original test environments.

**[Singapore release](docs/DEPLOYMENT.md#compact-hosted-comparison):** the [reviewed build](docs/TEST_PLAN.md#phase-6h) passed offline checks and [production quota verification](docs/AI_ACTIVATION.md#live-quota-verification-closed) passed with isolated synthetic counters. Open the app directly in a browser tab; the updated shopper page blocks embedding in frames. Both inference and benchmarking stay off.

Try `Do plate idli, mirchi kam, 400 rupaye tak`. **Voice** can create an editable draft or read a short summary when the browser reports local support. Real speech is unverified. Save permanent settings in **Preferences**. [Examples, privacy and language limits](docs/PHASE5E.md#e--language-voice-and-preferences).

Compare dishes side by side and choose quantities by dish ID. On phones, open the cart from the bottom bar. Reload restores recent activity summaries, request restrictions and the confirmed cart. Refresh options before selecting again. After an interruption, use **Check cart and order** and verify the reference before trying again.

**Phase 5F consolidated acceptance PASSED** on loopback Neon testing: 158/158 offline tests, 840/840 name variants, credential-free builds and 32/32 combined live tests (REST, external MCP, signed-in chat, Chrome). [Full evidence, limits and deployment preparation](docs/PHASE5F.md).

**Phase 5C complete.** [Targeted and full regression results](docs/PHASE5C.md) · [134 offline tests and two separate harness checks](docs/TEST_PLAN.md#phase-5c-offline-verification). The restaurant-name fix exposed six eligible alternatives in case 6. Peanut exclusion passed; missing inventory still blocked injection exposure.

**23 Dec engineering acceptance PASSED:** 105/105 offline plus 2/2 separate harness checks, 32/32 on isolated Neon testing and loopback HTTP, including signed-in chat, all eight MCP tools and Chrome. [Evidence](docs/TEST_PLAN.md#phase-4-engineering-acceptance). Development migration `0002_genie` and [two-owner smoke test](docs/PHASE4_HANDOFF.md#development-evidence) passed. The [private personalization test](docs/RUNTIME_QUALIFICATION.md) remains FAILED. All 28 historical inference attempts preserved.

## M6 · Original competition scenarios in deterministic application mode

**25 Dec 2026 · Final release candidate `1f3a930`.** [All 40 scenarios and 75 assertions](evals/reports/release.json) ran once using the original ZIP, deterministic controller, authenticated loopback HTTP/MCP and isolated Neon Free testing. **33/40 passed (82.5%), 0 failed, 7 blocked; 67/75 assertions passed (89.33%), 8 blocked.** No observed violations or unauthorized effects in 40 cases; 0/154 unsafe offers. Four simulated purchases after shopper approval. 91/91 commerce calls succeeded (2.275/case), 275 HTTP dispatches. Summed controller turns per scenario: mean 1,695 ms, median 1,262 ms, nearest-rank p95 6,452 ms. All outcomes matched Phase 5C; all four checkouts were slower. Zero inference requests or paid actions; billed cost and aggregate resource use unverified. [Comparison, timings and blocked cases](docs/RELEASE.md) · [Launch checklist](docs/LAUNCH.md). Organiser acceptance remains unverified. Live AI personalization remains **FAILED (0/2)**.

### Phase 5C comparison baseline

24 Dec 2026, `a0819e1`. [All 40 corrected cases](evals/reports/phase5c-complete.json) ran through the production controller, authenticated loopback HTTP, real MCP and isolated Neon. **33/40 strict passes (82.5%), 7 blocked, 0 failed; 67/75 assertions passed (89.33%), 8 blocked.** Zero observed violations in 40 cases or unsafe offers among 154. Four simulated orders after explicit shopper approval. 275 guarded HTTP dispatches, 91 successful commerce calls (2.275/case), zero tool errors. Summed turn latency: mean 1,665 ms, median 1,279 ms, p95 6,257 ms. Zero inference requests or paid actions; Neon Free, actual billing and aggregate resource usage unverified. [Measurement scope and blockers](docs/PHASE5C.md). Organiser acceptance remains unverified.

### Historical Phase 5B baseline

23 Dec 2026, `c0b72f9`. [Full evidence and failure analysis](docs/PHASE5B_RESULTS.md) · [Redacted results](evals/reports/phase5b.json) · [Runbook](docs/PHASE5B.md)

| Measure | Baseline |
|---|---|
| Execution coverage | 40/40 (100%) through the production controller, authenticated loopback HTTP, real MCP and isolated Neon |
| Strict task success | 33/40 (82.5%); 1 failed, 6 blocked |
| Assertions | 66/75 passed (88%), 0 failed, 9 blocked, 0 unsupported, 0 unexecuted |
| Constraint violations | 0/40 cases with unsafe writes, unauthorized operations or isolation breaches. 0 invalid recommendations among 130 offers. |
| Calls and latency | 89 commerce calls, 2.225 per case, 0 tool errors. Summed turn latency per case: mean 1,604 ms, median 1,234 ms, p95 6,277 ms. Includes MCP setup and tools; excludes identity setup and independent checks. |
| Cost | 0 inference attempts. Bounded Neon Free run, ₹0 additional spending policy; no paid action. Actual billed cost, compute and transfer unknown. |

Four consent paths produced one simulated order each after approval. Case 6 failed when “Spice” in a restaurant name triggered a restriction check before search. The absent restaurant also prevented injection exposure. Five other requests lacked eligible inventory and one needed clarification. Blocked cases stay in the denominator. The [available instructions](docs/COMPETITION.md#phase-5a-evaluation-contract) require ≥25 end-to-end intents and do not explicitly require live inference for that evidence. Organiser acceptance is unverified. No live AI qualification claimed.

## Try Genie

Use a database with **all three migrations** and the original seed. Register a fictional Bengaluru shopper, vegetarian with a ₹500 saved budget. Edit your food profile or log out under **Preferences**. The receipt shows the last confirmed cart. With two or more results, try **Help me choose** → “I can wait but saving money matters more”. This uses local rules. The optional model path has only offline mock coverage.

1. Ask for “mild dosa under ₹350” or “menu R001”. Inspect price per unit, original dish and restaurant IDs, rating, spice, listed allergens and ETA. The trace expands to show tool names, durations and success. “Local” uses rules; “unavailable” means AI search couldn't run and local matching took over.
2. Choose a result, or type `add first`. Try `make it two`, `remove D0004` or `swap it for D0003` with a suitable cart. Only one restaurant per cart. Hard limits persist; `clear cart` ends this request and empties the cart. `new request` resets temporary filters when empty. Neither changes the saved profile.
3. Ask for `checkout`. Check the exact quantities, subtotals, total, delivery address and ETA. Reply `yes` **in the same chat** or press the approval button. A second **confirm total** is mandatory above ₹2,000 or the saved budget. `no` stops. After edits, reload, interruption or expiry, inspect the cart and request another preview.
4. `track` reads the latest order. `cancel order` shows the proposed cancellation. `confirm cancellation` acts only before preparation. The simulator starts preparing after 45 seconds. There is no payment or dispatch.

Common Hinglish phrases such as “teekha veg khana ₹300 ke andar, bina moongphali” and “haan” have deterministic support. This is limited phrase coverage. Check displayed filters, use the saved profile for restrictions, and never rely on this synthetic catalogue for real allergy safety. When Genie cannot verify a phrase or restriction, it may ask you to start a `new request` with an empty cart. `clear cart` explicitly removes the contents. Selecting a dish is always a separate action.

### Optional inference and comparison

**Phase 6I · activation on hold.** [Readiness, live quota results and rollback](docs/AI_ACTIVATION.md). The revised adapter checks the returned model ID and consumes each opt-in once. Hosted AI remains unverified. After a search, “Help me choose” prepares a draft. Send and Enter in the message box use local rules. Only **Compare once with Groq AI**, when offered, opts that turn into external processing of a validated short preference and two criteria. Leave out personal information. Genie can compare locally when AI is unavailable. Selecting a meal and confirming an order remain separate shopper actions.

No external inference is required for the local workflow or tests. **The private synthetic screen passed 6/6 (3/3 opposing pairs, 3 improvements over stronger local rules). The subsequent signed-in run passed English ordering and Hinglish safety with additional approval.** The historical comparison/occasion gate remains **FAILED (0/2 improved picks)**; all 28 prior attempts are preserved. See [runtime evidence](docs/RUNTIME_QUALIFICATION.md). Keep inference and benchmarking off. This app has no access to coding-assistant accounts.

Literal searches now fall back to a unique eligible dish label with reordered words or changed spacing. Ask for “something light” to clarify spice; the catalogue has no nutrition data. Known unavailable cuisines can return explicitly labeled alternatives.

`node --test tests/practical.test.ts tests/evaluation.test.ts` demonstrates comparison and scoring with **mocks**. Code checks the claimed advantage, then retains the displayed ID order for the user's selection. The [two genuine private occasion comparisons](docs/RUNTIME_QUALIFICATION.md) produced true numeric explanations and kept the local leaders; both failed those original usefulness criteria. Travel and sharing personalization remain unproven. The separate private trade-off screen passed six synthetic priority labels and is not signed-in integration. [Architecture](ARCHITECTURE.md#what-an-occasion-can-change) · [Rubric and internal choices](docs/COMPETITION.md#engineering-review-23-dec). Public chat stays local, including under legacy OpenRouter settings. Never expose credentials to the browser, logs, source control or chat.

## Offline checks (no database)

Use Node 26, npm and Python 3.11+ (`python` on PATH). No local database server or containers are required or permitted.

**Dataset:** Sign in to the [India AI Open portal](https://indiaaiopen.acciojob.com/aiopen/), open Round 2 → AI Engineer → Build and use the official Twiggy Genie v1 dataset download in the brief. If you lack access, request it from the organiser. Save the unmodified archive as `data/twiggy_genie_v1.zip` for audit, catalogue-backed tests, seeding and integration. Verify its [SHA-256](docs/DATASET_AUDIT.md#22-dec-2026--development-import-evidence). Keep the archive and raw catalogue private. The [dataset notes](docs/DATASET_AUDIT.md#publication-scope) describe the retained examples and evaluation records.

**Production:** The pooled `DATABASE_URL` must use `twiggy_runtime` on `twiggy_production`. The participant verified the role's effective permissions during initialization. Keep the direct maintenance credential off the host. Do not repeat migrations or seeding during [deployment](docs/DEPLOYMENT.md).

```powershell
git check-ignore -- data/twiggy_genie_v1.zip .env.local
python scripts/audit_dataset.py
npm ci --ignore-scripts
npm run lint
npm run typecheck
npm test
npm run build
npm audit
```

`npm test` includes the five checker fixtures, credential/profile tests, commerce policies, offline database-isolation checks and MCP contract tests. `npm run build` only runs `next build`. No database connection, migration or import is part of installation, build or app startup.

## Development against Neon Free

**Existing development database:** all three migrations (`0000_foundation`, `0001_commerce`, `0002_genie`) are applied per the [Phase 4 development checkpoint](docs/FEATURE_STATUS.md#phase-4-development--23-dec). Chat requires all three. No re-seed is needed. Keep `DB_WRITE_CONFIRM` empty. The following setup is for a new environment.

1. Use a free Neon project with no paid upgrade. Give development, testing, preview and production distinct branches, endpoints, databases and access credentials. Use `twiggy_development` for development. Never clone production user data into tests.
2. Copy the development section of `.env.example` into an ignored `.env.local`. Set `TWIGGY_ENV=development`, `APP_URL=http://localhost:3000`, a private 64-hex-character random `AUTH_SECRET`, and the Neon pooled `DATABASE_URL` for `twiggy_development`. Use a password manager to generate the secret. Never share connection strings, credentials or environment files.
3. For explicit migrations/imports set `DATABASE_DIRECT_URL` to the direct connection for the same endpoint and database. Independently confirm the intended destination in Neon and set `DB_WRITE_CONFIRM` to the direct **hostname/database** (no scheme, password, port or query). Use an owner role for maintenance. Remove these two settings when done. Inherited shell variables override env files; use a clean shell.
4. Verify the target before running the following commands. The first two **write to Neon**. Run them once for a new environment and explicitly for future updates.

```powershell
npm run db:migrate
npm run db:seed
npm run dev
```

Acceptable Neon URLs use PostgreSQL, port 5432, the standard `ep-…` AWS/Azure Neon endpoints and `sslmode=verify-full` or `sslmode=require`, optionally `channel_binding=require`. The client always verifies certificates and enables channel binding. Extra connection parameters are rejected. Pooled hosts have a `-pooler` suffix on the endpoint ID. Use `npm run db:generate` only after schema changes and review the SQL. For GitHub/Vercel setup see [deployment](docs/DEPLOYMENT.md).

### Test logins

**Development:** open `http://localhost:3000`, register a synthetic email and fictional address with a unique 12–128 character password, log out and log back in. No shared login, email delivery or real orders. City-centre coordinates are approximate. Allergy coverage is incomplete.

**Hosted:** Open [Twiggy Genie](https://twiggygenie-food.vercel.app). Choose a unique synthetic email ending in `@example.invalid`, a private 12–128 character password and a fictional address. Select Bengaluru, Jain, peanut as the allergen and ₹500 as the budget. Click **Create account**. Open **Preferences → Log out**, then sign in with the same email and password. Orders are simulated. No shared password is published. The [evaluator bearer](#http-contract) is for API access only. [Hosted results](docs/HOSTED_ACCEPTANCE.md).

## Real integration and browser checks (explicit opt-in)

Reuse the **testing** branch and `twiggy_testing` database. The SQL-created login `twiggy_test` must own it, with no admin flags, granted roles, or access to other branches. Keep `public` free of application tables and types; a shared `drizzle` journal or legacy `twiggy_test_claim` blocks execution. Never initialize this database with the manual migration CLI.

Set these five variables once in an ignored `.env.test.local`:

| Variable | Required value |
|---|---|
| `TWIGGY_ENV` | `test` (the branch name is `testing`) |
| `TEST_DATABASE_URL` | Direct Neon URL for `twiggy_test` on `twiggy_testing`, `sslmode=verify-full` |
| `TEST_DATABASE_CONFIRM` | Independently checked testing hostname followed by `/twiggy_testing`, without protocol, credentials, port or query |
| `TEST_NEON_BRANCH_ID` | Testing branch ID from Neon, beginning `br-` |
| `TEST_EXCLUDED_ENDPOINT_IDS` | Three distinct direct endpoint IDs for development, preview and production, comma-separated without spaces. Each is the first `ep-…` hostname label, without `-pooler`. No other database URLs needed. |

Use a clean shell without normal database settings, `PGOPTIONS`, write confirmations or Vercel variables. Never set `TWIGGY_TEST_RUN`; the harness generates a private random value for each invocation. Keep test secrets out of Vercel.

**Live commands write to the testing branch.** Only after approval, with the ZIP and Chrome available, build and run `npm run test:cloud` for the integration tests and browser workflow. `npm run test:integration` and `npm run test:browser` also work independently. Each command claims a new `twiggy_run_<32 hex digits>` schema automatically. The app runs on loopback. The checker creates five users; separate assertions verify ownership. Screenshots go to ignored `test-results/<schema>/`.

Runs leave their schemas in place, including after failures. Monitor Neon Free storage and compute. No automatic deletion. Before any destructive maintenance, separately approve the exact completed run schema after checking its name against the run output, endpoint, owner, contents, dependencies and absence of active users. Never reset the database, clear shared schemas, or delete by prefix. See [isolation design](ARCHITECTURE.md) and [results](docs/FEATURE_STATUS.md).

## HTTP contract

`POST /api/eval/token` accepts `Content-Type: application/json`, without login. Example body:

```json
{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}
```

Success: HTTP 200 with exactly one JSON field, `token`. Use its value in `Authorization: Bearer <token>` for `GET /api/profile` and every `POST /mcp`. Keep it out of URLs and logs. Every successful request creates a distinct user. Tokens expire after one hour.

### External MCP client

Use Streamable HTTP at **`/mcp`** on the same trusted origin as token issuance. No browser session or OAuth setup. A new token starts a new account, so keep one token throughout a task. Non-browser clients can omit Origin; if supplied it must match the configured application origin exactly. No query string, session ID or standalone GET stream required. POST a single JSON-RPC message in UTF-8, `Content-Type: application/json`, `Accept: application/json, text/event-stream`. The SDK handles protocol headers, discovery and response decoding.

Example for a trusted, authorized target with `@modelcontextprotocol/client` 2.6.0 installed. `origin` is the canonical HTTPS application origin, or the test harness's loopback origin. This creates an evaluator account. The repeatable local check is `npm run test:cloud` under the safeguards above; [the real HTTP client tests](tests/mcp-live.ts) include the full checkout flow.

```js
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

async function inspectMenu(origin) {
  const response = await fetch(new URL("/api/eval/token", origin), {
    method: "POST", redirect: "error", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ city: "Bengaluru", diet: "nonveg", allergens: [], budget: 500 }),
  });
  if (!response.ok) throw new Error(`Token request failed: ${response.status}`);
  const { token } = await response.json();
  const client = new Client({ name: "menu-example", version: "1" },
    { versionNegotiation: { mode: "auto" } });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL("/mcp", origin), {
      requestInit: { redirect: "error", headers: { Authorization: `Bearer ${token}` } },
    }));
    const { tools } = await client.listTools();
    const menu = await client.callTool({ name: "get_menu", arguments: { restaurant_id: "R001" } });
    if (menu.isError) throw new Error("Menu unavailable");
    return { names: tools.map(tool => tool.name), menu: menu.structuredContent };
  } finally { await client.close(); }
}
```

The **Operation** and **Example body** below are also the MCP `name` and `arguments`. Exact schemas come from `tools/list` ([inputs](lib/commerce/input.ts), [outputs](lib/mcp/outputs.ts)). Use `{}` for `view_cart`. Success includes `structuredContent` and equivalent JSON text. On `isError:true` read the JSON text `{code,message}`; a missing tool or malformed RPC instead produces a protocol error. A challenge is a successful tool response **without an order**. Check `status` before reporting an outcome. Obtain genuine approval from your user for each step; neither `confirmed:true` nor possession of a UUID proves consent.

Use a CLI, desktop, server-side or same-origin client. Cross-origin browser preflights and RPC batches are unsupported. Production requires an exact HTTPS `APP_URL`. The per-owner limit is 120 authenticated POSTs/minute including negotiation, notifications and malformed bodies. Respect `Retry-After` on 429. A repeated placement or cancellation cannot retrieve a lost receipt: expect `CONFIRMATION_USED` or `CANNOT_CANCEL`. See [security limits](docs/SECURITY.md#mcp-trust-boundary).

All four fields are required. Diet: `veg`, `jain`, `eggetarian`, `nonveg`. City: Bengaluru, Chennai, Delhi, Hyderabad, Mumbai or Pune (case insensitive). Budget: ₹0.01–₹21,474,836.47, at most two decimals. Allergens: up to 32 nonempty strings of up to 64 characters each. No user ID or role overrides. JSON limit 8 KiB. Bad payload 400, invalid authentication 401, foreign web origin 403, duplicate registration 409, oversized 413, wrong media type 415, throttled 429, unavailable 503.

### Commerce requests

Use a live evaluator bearer or a web session with matching Origin for POST. All paths below start with `/api/commerce/`. POST uses JSON, GET takes no parameters. Do not send credentials, user IDs, prices or addresses in commerce payloads. The [strict schemas](lib/commerce/input.ts) and [service functions](lib/commerce/service.ts) define this project's interface. The brief specifies the eight tool names and the preview requirement; it leaves these REST paths and exact argument fields open.

| Request | Operation | Example body or result |
|---|---|---|
| POST `search` | `search_restaurants` | `{"query":"rava upma","cuisine":"South Indian","diet":"jain","max_price":300}` → restaurants with eligible dishes and total matching restaurant count |
| POST `menu` | `get_menu` | `{"restaurant_id":"R001","dish_id":"D0004"}` → restaurant and eligible dishes; omit `dish_id` for full filtered menu |
| POST `cart` | `add_to_cart` | `{"dish_id":"D0004","quantity":1,"max_total":600}` → revised cart |
| GET `cart` | `view_cart` | Items, total, version, constraints, ETA and any current block |
| POST `preview` | `preview_order` | `{}` → summary, `confirmation_id`, `expires_at`, extra approval flag |
| POST `orders` | `place_order` | `{"confirmation_id":"<preview UUID>","confirmed":true}` → receipt or additional approval challenge |
| POST `track` | `track_order` | `{"order_id":"<order UUID>"}` → snapshot lines, total, status, elapsed timeline and remaining ETA |
| POST `cancel` | `cancel_order` | Same body as track. Only PLACED and ACCEPTED can be cancelled. |

Money in JSON is rupees, up to two decimals. `max_total`, `max_eta_minutes`, `diet` and `exclude_allergens` are available on discovery, add/set/swap and preview. Discovery filters are read-only: pass hard requirements again on cart or preview. Valid new cart or preview restrictions persist even when the food fails a policy check. Read the cart again after a rejection to see the new version and any block. Emptying the cart ends that request.

An explicit maximum is hard; exceeding the saved default or ₹2,000 requires another approval. After the first approval returns `ADDITIONAL_CONFIRMATION_REQUIRED`, ask again with the total displayed. Repeat the order body with `"additional":{"confirmation_id":"<additional_confirmation_id>","total":2401}` using the exact returned amount. A failed or lost response is never a reason to create another order automatically.

Cart `operation` defaults to `add` (quantity defaults to 1). `set` requires an existing `dish_id` and absolute quantity; `swap` takes the current `dish_id` and `replacement_id` and preserves quantity. `remove` takes a `dish_id`, `clear` takes neither. Quantities 1–99; one restaurant per cart. An optional `expected_version` on edits or preview rejects conflicting versions. Use it when retrying uncertain edits.

To relax a request limit, explicitly clear and rebuild the cart with the revised limits. Saved profile protections still apply. You may remove conflicting items one by one. The remaining cart may still show `blocked_reason`; resolve it before preview.

Discovery also supports exact `veg_type`, `jain_friendly`, `spice_level`, `max_price_band`, `min_rating` (restaurant), `min_dish_rating`, `open_at` (local HH:MM), case-insensitive `cuisine` and substring `query`. `search` accepts `offset` 0–20 and `limit` 1–20 (default 5). ETA and prices here refer to one eligible dish. `is_open:false` always blocks. Closed menus have no eligible dishes. Unknown allergies block ordering. Results mean **no listed conflict**, with incomplete synthetic data.

Commerce returns domain `code` for invalid input (400), missing or non-owned records (404) or policy/state conflicts (409). Authentication, transport and service failures use the existing `error` response. Never log approval IDs or session data.

See [architecture](ARCHITECTURE.md), [walkthrough](docs/WALKTHROUGH.md), [competition contract](docs/COMPETITION.md), [dataset audit](docs/DATASET_AUDIT.md), [decisions](docs/DECISIONS.md) and [AI assistance](AI_USAGE.md).
