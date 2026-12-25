# Zero-additional-cost deployment

**Start with the [participant launch checklist](LAUNCH.md).** The [final regression](RELEASE.md) ran on the testing branch only. Hosting eligibility, ingress controls, public uptime and available capacity remain unverified. Use only existing approved database targets. No new branch, database, account change, push or deployment is authorized.

## Phase 5F release candidate preparation (not deployed or authorized)

**Status: prepared only.** The reviewed Phase 5F release candidate passed offline gates and one isolated Neon Free loopback run (32/32), including Chrome, REST, signed-in chat and external MCP. No hosting account, Vercel project, domain, environment variable or production database was touched. Complete the checks below only after separate explicit publication authorization.

### 1. Eligibility and architecture

- Keep the single Next.js 16.5.3 application on Node 26.x with Neon Free PostgreSQL and the real Streamable HTTP `/mcp` route using `@modelcontextprotocol/server` and `@modelcontextprotocol/client` 2.6.0. No paid plan, auto-upgrade, add-on, database engine or extra service.
- Verify current Vercel Hobby and Neon Free terms, quotas and Node 26.x support in the participant's dashboards before creating anything. Check free storage, compute, data transfer, cold-start behavior and route duration/streaming limits for the `/mcp` and `/api/chat` responses. If the chosen host cannot provide Node 26.x, HTTPS and streaming POST responses for free, stop and select another eligible ₹0 host after review.
- Use independent Neon branches, endpoints, databases and runtime roles for preview (`twiggy_preview`) and production (`twiggy_production`). Preview must never have production credentials or access. Never point hosted environments at `twiggy_testing` or the test role.
- Install with `npm ci --ignore-scripts`; build with `npm run build`. No migration, seed, catalogue import or database connection may run during install, build or app startup.

### 2. Required environment variables by name

Set server-only values in the hosting dashboard, scoped to each environment; never commit them, put them in client bundles or reuse one secret across scopes.

| Variable | Preview scope | Production scope |
|---|---|---|
| `TWIGGY_ENV` | `preview` | `production` |
| `DATABASE_URL` | Pooled Neon URL for `twiggy_preview`, `sslmode=verify-full` | Pooled Neon URL for `twiggy_production`, `sslmode=verify-full` |
| `AUTH_SECRET` | Unique 64 hex characters | Independent 64 hex characters |
| `APP_URL` | Exact canonical HTTPS preview alias, no trailing slash (or omit only if the app's generated `https://<VERCEL_URL>` behavior is verified) | Stable canonical public HTTPS origin, no trailing slash |

- Enable platform-provided `VERCEL_ENV` and `VERCEL_URL`; the app rejects mismatched `TWIGGY_ENV` and `VERCEL_ENV`. With protected previews, test under the actual protection policy; the runtime uses the configured `APP_URL`, not arbitrary host headers.
- Keep public inference off: `GENIE_INFERENCE=off` and no `GENIE_MODEL` or provider API keys (`GENIE_OPENROUTER_KEY`, `GENIE_GROQ_KEY` and equivalents stay unset). The code closes public model factories; do not enable provider traffic or the six-case private campaign.
- Never set in hosting: `DATABASE_DIRECT_URL`, `DB_WRITE_CONFIRM`, `PGOPTIONS`, `TEST_DATABASE_URL`, `TEST_DATABASE_CONFIRM`, `TEST_NEON_BRANCH_ID`, `TEST_EXCLUDED_ENDPOINT_IDS`, `TWIGGY_TEST_RUN`, `TWIGGY_M6_*`, `TWIGGY_TRADEOFF`, provider keys, or any `NEXT_PUBLIC_*` secret. Keep `.env.local`, `.env.test.local` and `.env.genie.local` out of the repository and hosting upload.

### 3. Production migration and seeding (manual only)

Run once from a trusted machine with the audited private ZIP at `data/twiggy_genie_v1.zip` and installed dependencies. Do not use Vercel builds or running functions for maintenance.

1. Individually verify the existing production Neon endpoint, branch, database and owner role; check free capacity and confirm no other writes. Verify `Get-FileHash data/twiggy_genie_v1.zip` gives SHA-256 `c05d33d4d9099778d618b759b38c6c995690047e83b50cb12ba56ad35ce5c68f` and review the pinned migrations `0000_foundation`, `0001_commerce`, `0002_genie`.
2. In an isolated shell with no inherited `VERCEL*`, `PG*`, `TEST_*`, `TWIGGY_*`, `DATABASE_*`, `DB_WRITE_CONFIRM` or Node overrides, use a temporary ignored `.env.production-init.local` (deleted after use, never committed) containing only `TWIGGY_ENV=production`, pooled runtime `DATABASE_URL` for `twiggy_production`, direct owner `DATABASE_DIRECT_URL` for the same endpoint/database (both `sslmode=verify-full`), and `DB_WRITE_CONFIRM` equal to the direct hostname/database without scheme, password, port or query. Maintenance refuses when Vercel variables are present or confirmation is wrong.
3. Run the reviewed CLI once each (not via a hosting build):

```powershell
node --env-file=.env.production-init.local scripts/database.ts migrate
if ($LASTEXITCODE) { throw 'Stop and inspect migration state' }
```

Stop here to verify the intended database, the three journal entries and empty application tables. Only then initialize the catalogue:

```powershell
node --env-file=.env.production-init.local scripts/database.ts seed
if ($LASTEXITCODE) { throw 'Stop and inspect catalogue state' }
```

4. Verify three scoped journal entries, no drift, 120 restaurants and 3,000 dishes matching the source, and empty users/profiles/tokens/carts/orders before launch. Remove the temporary file and maintenance variables, then confirm a fresh process refuses maintenance. Never reset, drop, truncate or reseed a live production database without separate authorization; never seed from deployment.

### 4. Public HTTPS verification (after separately authorized deployment)

Record the deployed URL, full commit and timestamp. Verify from outside the host using synthetic accounts only:

- `GET /` over HTTPS with the canonical origin; TLS certificate valid, login/signup renders, no deployment protection on the public production link while app authentication remains enabled.
- Signup, logout, login, profile save and reload; secure, HttpOnly, same-origin session cookie over HTTPS; CSRF/origin checks; two synthetic shoppers cannot see each other's carts, previews or orders.
- Signed-in chat returns streamed NDJSON progress and final reply, respects diet/allergen/city restrictions, requires direct approval plus the second amount step above the saved budget or ₹2,000, and maps to the eight MCP tools.
- `POST /api/eval/token` without login returns an opaque bearer. Missing, malformed, expired and revoked credentials must fail on `/mcp`. A valid second bearer has its own account; attempts to use another owner's confirmations and orders must fail.
- Cold wake after idle, no redirect or intermediary caching on `/mcp`, no timeouts on the bounded flow, and phone/desktop layout at 375 px and 1280 px.
- **Authenticated external MCP over HTTPS:** using a real external client with `@modelcontextprotocol/client` 2.6.0 against the canonical origin, obtain a fresh bearer from `POST /api/eval/token`, initialize in both supported protocol eras, list the eight tools (`search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`), call discovery/menu/cart/preview/order/tracking/cancellation with synthetic data, verify explicit consent and second-approval behavior, and confirm wrong Origin and foreign/expired tokens fail. Never run `npm run test:cloud`, `npm run test:integration`, `npm run test:browser` or any `.env.test.local` credentials against a deployed target.

### 5. Rollback

1. Before deployment, record the current production deployment ID/URL and previous release commit if available. Establish how to block traffic on first launch.
2. If deployment fails verification, stop traffic and preserve redacted diagnostics. Restore only a previously verified compatible deployment or commit, then verify `/`, login, token issuance and `/mcp`. Without a known good revision keep the app offline.
3. Leave the database intact. Do not automatically down-migrate, reset, drop, truncate or reseed. Suspected data loss or corruption requires a specifically approved recovery.
4. Record the incident, timings and next action. Re-run offline gates for material fixes. [Phase 5F §6](PHASE5F.md#6-final-40-scenario-release-regression-authorization-consumed) is consumed; any future live regression needs a new reviewed commit and separate authorization.

## GitHub-connected Vercel: Phase 1 configuration (not deployed)

Use a reviewed GitHub repository and eligible free account only. Connecting Git may immediately build or publish; the participant must authorize this separately. Keep the ZIP, prototype, environment files and credentials out of Git. Review untrusted PRs before allowing preview builds access to secrets. Retain preview deployment protection.

Select the Next.js preset, repository root, Node 26.x, npm lockfile, `npm ci --ignore-scripts` for install and `npm run build` for build. No postinstall migration, build-time seeding or automatic database provisioning. Enable system environment variables so `VERCEL_ENV` and `VERCEL_URL` are available. Scope secrets independently; never choose All Environments for database credentials or session secrets.

| Variable | Development (local) | Preview scope | Production scope |
|---|---|---|---|
| `TWIGGY_ENV` | `development` | `preview` | `production` |
| `DATABASE_URL` | Pooled `twiggy_development` | Pooled `twiggy_preview` | Pooled `twiggy_production` |
| `AUTH_SECRET` | 64 random hex characters | Unique preview secret | Independent production secret |
| `APP_URL` | `http://localhost:3000` | Exact HTTPS preview alias or omit for generated `https://<VERCEL_URL>` | Stable public HTTPS origin |

No trailing slash. Preview users must open the configured origin. With protected previews, use the authorized preview URL and check access under the actual protection policy. Do not trust incoming host headers. Set no test URL, direct URL, write confirmation or `NEXT_PUBLIC_` secret in Vercel. Verify `VERCEL_ENV` matches the scope. Do not grant preview credentials production access. Preview deployments sharing the preview scope share its database.

Use independent Neon branches, endpoints, databases and credentials. Initialize only the three application targets above manually from a trusted machine with the ZIP using the [README procedure](../README.md), substituting the stage, pooled and direct URLs, and matching `DB_WRITE_CONFIRM`. Use isolated shell settings. Verify the database and review SQL before production writes. Give the runtime role only needed permissions. The testing branch uses `twiggy_testing` with one isolated schema per invocation. Keep all `TEST_*` and `TWIGGY_TEST_RUN` settings off Vercel. Never run the test suites against a deployed environment. Confirm free plan eligibility and limits first.

## Recommended starting point

- Vercel Hobby Next.js deployment for this personal simulated competition demo. Verify plan terms and limits; use free personal subdomain. No auto-upgrade, no paid plan. https://vercel.com/docs/plans/hobby and https://vercel.com/docs/functions/configuring-functions/duration
- Neon Free Postgres using pooled connections and verified transaction support. Check current free storage, compute and idle limits before deploying. Test cold wake. https://neon.com/docs/introduction/plans
- `/mcp` runs in the same Node app using the official SDK 2.6.0. After separate deployment authorization, verify the canonical HTTPS endpoint from outside the app, with a fresh evaluator token, both protocol eras, `Authorization` and `Mcp-*` forwarding, no redirect or intermediary caching, legacy SSE delivery, cold starts and pool limits. Verify the [ingress checklist](SECURITY.md#mcp-trust-boundary). Loopback results do not establish these properties.
- No paid model billing or auto-recharge. Actual availability must be tested before declaring ready.

## Historical planning notes · inactive

The following model options and early deployment ideas predate the release. They are outside the launch procedure. Public inference stays disabled. Use the [current checklist](LAUNCH.md).

### Candidate model providers

| Provider | Published free limits checked 21 Dec 2026 | Action |
|---|---|---|
| Groq | GPT-OSS-120B 10 RPM, 100 RPD, 8K TPM, 200K TPD; actual org quota may differ | Test tool calls, context and cost; https://console.groq.com/docs/rate-limits |
| Gemini | Free eligible models; account-specific quotas | Check AI Studio dashboard; https://ai.google.dev/gemini-api/docs/rate-limits |
| Cloudflare Workers AI | 10,000 neurons/day; some models require paid plan | Select free tool-capable model and monitor usage; https://developers.cloudflare.com/workers-ai/platform/pricing/ |
| OpenRouter | 50 free model requests/day without paid credit | Use explicitly free tool-capable model, validate availability; https://openrouter.ai/collections/free-models |

Benchmark a small representative set including simple recommendation, multi-turn edit, ambiguous request, high-value warning and prompt injection. Measure actual calls, latency, schema validity and success. Select primary and a tested backup. No account cycling or quota evasion. Provider limits can change, and this plan cannot guarantee continuous free inference until January. Use bounded agent steps and context, throttles per user, global quota reservations for evaluator traffic consistent with fair access, and readable 429 errors. Keep direct commerce and MCP independent of model availability.

ChatGPT Plus in OpenCode is for coding assistance; deployed API billing is separate. https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform
Check legitimate promo credits or student benefits if eligible, without relying on credits that expire. https://education.github.com/pack

### Deploy early (historical)

1. Create the public repo under your account after brief unlock; push genuine code with no raw secrets, ignored raw data if necessary.
2. Set up isolated Neon targets and explicitly initialize the intended application databases as described above. Only the test harness initializes run schemas in `twiggy_testing`.
3. Import repo into Vercel, set server-only configuration variables in dashboard, deploy. Verify no deployment protection on the public production link, while retaining app authentication.
4. Run deployed route checks for POST /api/eval/token, MCP initialization/list/call over Streamable HTTP, signup, login and ownership isolation.
5. Test one end-to-end chat and external MCP workflow against the live host. Check remote client headers, CORS if relevant, cold start and timeout.
6. Check manual order-status refresh and persistence across server restarts. Order-status push remains unimplemented.
7. Check production in incognito and mobile viewport. Verify deployment doesn't depend on laptop or local tunnel. Record production URL, commit and test timestamp.
8. Monitor usage for January; run a small health check periodically without defeating free-plan sleep or creating excessive traffic. Watch cold starts, quota and runtime errors.
9. Before submission, inspect repository history and secret scanning, check docs and test logs, and verify links locked by submission are correct. App should stay up through 31 Jan 2027.

## Production command checklist

See [README](../README.md) for current commands and [verification record](FEATURE_STATUS.md) for evidence. Deterministic evaluation is complete. Deployment verification remains outstanding.
