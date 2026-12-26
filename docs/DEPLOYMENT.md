# Zero-additional-cost deployment

**Start with the [participant launch checklist](LAUNCH.md).** The [final regression](RELEASE.md) ran on the testing branch only. The participant separately [verified the production database](FEATURE_STATUS.md) and deployed [Twiggy Genie](https://twiggygenie-food.vercel.app). See [hosted acceptance](HOSTED_ACCEPTANCE.md) for measured behavior. Future deployments require separate approval.

## Phase 6H · Singapore release

**Prepared locally. No push, deployment or activation authorized.** [Vercel's `regions` setting](https://vercel.com/docs/project-configuration/vercel-json#regions) allows any **one** function region on Hobby. The root [vercel.json](../vercel.json) selects only [Singapore `sin1`](https://vercel.com/docs/regions) (`ap-southeast-1`), near the existing Neon database. No upgrade, second region, paid failover, database move or dashboard region edit is required. This applies to future builds from this source. The current deployment remains in `iad1`.

1. **Before publication:** record the active Vercel production deployment ID, URL and source `39f970aa62c68e62e6acd1df9e651ba0eebad509`. Keep it available. Confirm Hobby eligibility, remaining free Vercel and Neon allowances, the single region and rollback access. If any paid option is requested, stop. After hosted-check approval, collect the baseline below before changing the alias.
2. **In the existing Vercel project:** verify Production `APP_URL=https://twiggygenie-food.vercel.app`, `TWIGGY_ENV=production`, `GENIE_INFERENCE=off`, `GENIE_BENCHMARK=off`, no `GENIE_MODEL` or `GENIE_GROQ_KEY`. Keep the existing pooled database and session settings, Node 26.x, Fluid Compute, root Next.js preset, install and build commands. No migration, import or seed. Keep Preview isolated. Confirm the organiser can open the app directly; embedding `/` in a frame will fail.
3. **Only with both push and deployment approval:** verify `git status --short --branch`, `git rev-parse HEAD` and `git ls-remote origin refs/heads/main` match the clean local release and the expected previous remote SHA. Stop on drift. Push once with `git push origin HEAD:main`. Watch **Deployments** for the exact approved SHA on Production. Git integration can deploy immediately. If automatic deployment is disabled and no build has started, use **Deployments → Create Deployment** with that exact Git SHA on the production branch. Do not redeploy the old SHA or start a duplicate build.
4. **Before accepting:** confirm Ready, correct SHA, canonical domain, previous rollback target and `sin1` for auth, chat and MCP in deployment/function details. An edge location alone cannot verify function placement. After hosted-check approval, repeat the comparison and checks below. Keep assistance disabled. Preserve the new deployment ID and sanitized outcomes. Request **separate** [AI authorization](AI_ACTIVATION.md#4-participant-activation-sequence) only after hosted acceptance and all other gates pass.
5. **On regression:** stop new writes, preserve evidence and use [Instant Rollback](https://vercel.com/docs/instant-rollback) under incident authority to restore the recorded `39f970a` deployment. Verify the canonical alias, `iad1`, login, local chat, MCP and `inference:false`. No database reversal. Hobby offers only the immediately preceding production deployment. Avoid intervening deployments. After a later AI deployment, the accepted **AI-off Singapore build** must be the immediate target; keep the original release ID and source for recovery.

### Compact hosted comparison

With separate hosted permission, run once per release (`iad1` then `sin1`) from the same client, network, browser and SDK. Use matching synthetic Bengaluru vegetarian profiles, peanut exclusion, ₹500 budget, empty cart and fresh chat. Keep AI off and run sequentially. No order writes or load test.

- Per release: one initial and two warm `view_cart` calls with the same authenticated external client, then one initial and two warm signed-in `menu R001` turns. Confirm equivalent empty carts, successful tool traces, eligible menu rows and local attribution. Measure SDK call to result, UI submit to first NDJSON progress, and submit to final reply. Record all three samples, warm median, errors, UTC and deployment ID. Label cold starts only when supported by logs.
- Check direct HTTPS `/` with `DENY`, working CSS/JS and `nosniff`; anonymous chat/MCP denial, Bearer challenge, both SDK protocol negotiations, eight tools and legacy streaming POST. Check `private, no-store`, chat `no-transform`, progress before final, signed-in `inference:false`, absent Groq action, local comparison, keyboard and voice UI availability or graceful fallback. Stop for buffering, auth failures, incorrect results, unexpected quota usage or repeated latency regression.
- Compare like-for-like observations and disclose warm-up, traffic and build differences. This small sample compares releases; it cannot isolate geography or estimate tail latency. [Phase 6F timings](HOSTED_ACCEPTANCE.md) are context only. Singapore has no measured results yet.

<a id="phase-5f-release-candidate-preparation"></a>

## Phase 6F · hosted production, public inference disabled

**Separate approvals:** GitHub publication, production writes, deployment, hosted checks and external processing. See [GitHub and competition checks](LAUNCH.md#1-confirm-the-contract-and-destination). Start with local assistance only. The earlier [private qualification](RUNTIME_QUALIFICATION.md) and 32/32 Phase 5F loopback checks predate this production path. Neither campaign may be repeated.

### 1. Eligibility and architecture

- Keep the single Next.js 16.5.3 application on Node 26.x with Neon Free PostgreSQL and the real Streamable HTTP `/mcp` route using `@modelcontextprotocol/server` and `@modelcontextprotocol/client` 2.6.0. No paid plan, auto-upgrade, add-on, database engine or extra service.
- Verify current [Hobby terms](https://vercel.com/docs/plans/hobby), [Node 26.x availability](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [function duration](https://vercel.com/docs/functions/configuring-functions/duration) and [Neon Free limits](https://neon.com/docs/introduction/plans) for the actual accounts. Require 60 s chat functions, concurrent same-origin `/mcp` requests, streamed POST responses, HTTPS, free ingress controls, sufficient connections, storage, compute and transfer through **31 Jan 2027**. Stop if uncertain.
- **Participant-verified resources:** Vercel Hobby and Neon Free, AWS Singapore, four branches and the existing non-expiring production branch. Check aggregate Neon usage across all four branches including retained testing schemas, and confirm Hobby terms and available capacity through judging. Do not provision additional resources.
- Use independent Neon branches, endpoints, databases and runtime roles for preview (`twiggy_preview`) and production (`twiggy_production`). Preview must never have production credentials or access. Never point hosted environments at `twiggy_testing` or the test role.
- Install with `npm ci --ignore-scripts`; build with `npm run build`. No migration, seed, catalogue import or database connection may run during install, build or app startup.

### 2. Required environment variables by name

Set server-only values in the hosting dashboard, scoped to each environment; never commit them, put them in client bundles or reuse one secret across scopes.

| Variable | Preview scope | Production scope |
|---|---|---|
| `TWIGGY_ENV` | `preview` | `production` |
| `DATABASE_URL` | Pooled Neon URL for `twiggy_preview`, `sslmode=verify-full` | Pooled Neon URL for `twiggy_runtime` on `twiggy_production`, `sslmode=verify-full` |
| `AUTH_SECRET` | Unique 64 hex characters | Independent 64 hex characters |
| `APP_URL` | Exact canonical HTTPS preview alias, no trailing slash (or omit only if the app's generated `https://<VERCEL_URL>` behavior is verified) | Stable canonical public HTTPS origin, no trailing slash |
| `GENIE_INFERENCE` | `off` | `off` for launch and rollback |
| `GENIE_BENCHMARK` | `off` | `off` always |
| `GENIE_MODEL` | unset | unset at launch |
| `GENIE_GROQ_KEY` | unset | unset at launch |

- Enable platform-provided `VERCEL_ENV` and `VERCEL_URL`; the app rejects mismatched `TWIGGY_ENV` and `VERCEL_ENV`. With protected previews, test under the actual protection policy; the runtime uses the configured `APP_URL`, not arbitrary host headers.
- Verify runtime `NODE_ENV=production` and system `VERCEL_ENV=production` in Production. Use an independent 32-byte random hex-encoded `AUTH_SECRET`. Verify `APP_URL` against the assigned domain before opening traffic.
- Never set in hosting: `DATABASE_DIRECT_URL`, `DB_WRITE_CONFIRM`, `PGOPTIONS`, `TEST_*`, `TWIGGY_*` except `TWIGGY_ENV`, any other `GENIE_*` settings, or any `NEXT_PUBLIC_*` secret. Keep local settings, ZIP and evidence out of hosting and Git.

### 3. Production migration and seeding (manual only)

**Completed on 27 Dec 2026.** This section documents the initial setup for reference. Skip it for the existing production database. Never rerun initialization during import, deployment or rollback.

**Release prerequisites.** Require a reviewed release commit, confirmed ₹0 capacity, an empty dedicated target and explicit production authorization. The [private testing campaign](FEATURE_STATUS.md) is closed and incomplete. Do not rerun it. Keep traffic off. Only the maintenance owner performs initialization. Reconcile TEMP and create only `twiggy_runtime` via SQL, disabled (`NOLOGIN`) with no administrative rights, role memberships or expiry clause. Verify the OID and privileges before commit. Follow [Neon's restricted-role procedure](https://neon.com/docs/manage/roles#create-a-restricted-role-without-exposing-its-password): use a generated disposable first password, then one authorized provisioning rotation while disabled. Confirm the final `apply_config` succeeded and obtain the current pooled URL privately for the exact production branch, role and database. Keep the role disabled through migrations, grants, policies and catalogue verification. Never place the final password in SQL or terminal history.

**Temporary tables.** The production snapshot showed `TEMPORARY` through `PUBLIC`. Removing a direct runtime grant alone leaves this effective. Keep the runtime free of TEMP on the application database: pooled connections reuse sessions and application queries use unqualified relation names. Only on the verified empty, dedicated application database, with specific approval, check other users and provider dependencies and compare effective CONNECT, TEMP and CREATE for every existing login before and after `REVOKE TEMPORARY ON DATABASE twiggy_production FROM PUBLIC;` in the owner transaction. Skip if absent. Roll back on any loss to another login, unexpected user, dependency or uncertainty. Verify the runtime lacks TEMP before committing. Preserve CONNECT and all default database and shared schema grants. No change is authorized by this guide.

Before enabling LOGIN, verify the production OID's effective application grants, no ownership, privileged membership, role switching, schema creation, journal access or RLS bypass. Check for unexpected access to other application data or privileged routines. Stop on evidence of exposure or escalation. No provider-wide audit or default-database connections are required.

**No Phase 6A migration.** `0000_foundation` already defines `request_limits(bucket PRIMARY KEY, hits, resets_at)`. Use only the existing production branch, paired endpoints and `twiggy_production`. For an approved empty first initialization, use a trusted machine with Node 26.x, Python available as `python`, the audited private ZIP at `data/twiggy_genie_v1.zip` and installed dependencies. Stop on any unexpected existing journal or data. Never run maintenance in Vercel.

1. Before any write, privately compare the existing `twiggy-genie` project ID, production branch ID, endpoint ID, direct and pooled hostnames, `twiggy_production`, owner and limited runtime role with independent dashboard records. The CLI checks URL pairing, database name and confirmation; it cannot authenticate the intended branch or role privileges. Stop if any pin is missing, the target is nonempty, traffic is enabled or other writers are active. Verify `Get-FileHash data/twiggy_genie_v1.zip` gives SHA-256 `c05d33d4d9099778d618b759b38c6c995690047e83b50cb12ba56ad35ce5c68f` and review the pinned migrations `0000_foundation`, `0001_commerce`, `0002_genie`.
2. Use an isolated shell with no inherited `VERCEL*`, `PG*`, `TEST_*`, `TWIGGY_*`, `DATABASE_*`, `DB_WRITE_CONFIRM` or Node overrides. The participant procedure uses native masked prompts and keeps credentials in process memory. It calls the existing `scripts/database.ts` operations. For the equivalent manual CLI path only, use a temporary ignored `.env.production-init.local` (deleted after use, never committed) containing only `TWIGGY_ENV=production`, pooled runtime `DATABASE_URL` for `twiggy_production`, direct owner `DATABASE_DIRECT_URL` for the same endpoint/database (both `sslmode=verify-full`), and `DB_WRITE_CONFIRM` equal to the direct hostname/database without scheme, password, port or query. Maintenance refuses when Vercel variables are present or confirmation is wrong.
3. Manual CLI alternative only: run each operation once. Never combine paths or run either from a hosting build.

```powershell
node --env-file=.env.production-init.local scripts/database.ts migrate
if ($LASTEXITCODE) { throw 'Stop and inspect migration state' }
```

Stop here to verify the intended database, the three journal entries and empty application tables. Apply and independently verify the approved application grants and four catalogue policies while the runtime remains NOLOGIN. Only then initialize the catalogue:

```powershell
node --env-file=.env.production-init.local scripts/database.ts seed
if ($LASTEXITCODE) { throw 'Stop and inspect catalogue state' }
```

4. Verify three scoped journal entries, no drift, 120 restaurants and 3,000 dishes matching the source, and empty users/profiles/tokens/carts/orders before launch. Remove the temporary file and maintenance variables. Never reset, drop, truncate or reseed a live production database without separate authorization; never seed from deployment.
5. After separate activation approval, the creator rechecks the disabled OID, zero sessions and normal password validity, then issues `ALTER ROLE twiggy_runtime LOGIN;` once. From a fresh private client use the exact **pooled** runtime URL intended for hosting. In an ordinary transaction verify the production branch, endpoint, database, current and session roles, OID, `public` schema, both catalogue RLS policies and actual `FOR SHARE` locks on matching restaurant and dish rows. Roll back and disconnect. A read-only transaction cannot take these locks. A successful migration, a direct owner login or `SET ROLE` cannot prove pooled authentication.
6. On failure keep ingress blocked. Close clients, use separately authorized same-OID containment and verify session shutdown. Stop on uncertain state. Do not rotate again, switch to the owner or repeat initialization. Resolve a demonstrated configuration mismatch or obtain provider assistance before any further attempt. Only the verified pooled runtime credential goes to the host.

### 4. Public HTTPS verification (after separately authorized deployment)

Record the deployed URL, full commit and timestamp. Use the [hosted acceptance checklist](LAUNCH.md#3-check-the-hosted-service-after-separate-smoke-test-approval), including a working test login, 15-task rate-limit review, observed incremental delivery and separate order-push status. Verify from outside the host using synthetic accounts only:

- `GET /` over HTTPS with the canonical origin; TLS certificate valid, login/signup renders, no deployment protection on the public production link while app authentication remains enabled.
- Signup, logout, login, profile save and reload; secure, HttpOnly, same-origin session cookie over HTTPS; CSRF/origin checks; two synthetic shoppers cannot see each other's carts, previews or orders.
- Signed-in chat returns streamed NDJSON progress and final reply, respects diet/allergen/city restrictions, requires direct approval plus the second amount step above the saved budget or ₹2,000, and maps to the eight MCP tools.
- `POST /api/eval/token` without login returns an opaque bearer. Missing, malformed, expired and revoked credentials must fail on `/mcp`. A valid second bearer has its own account; attempts to use another owner's confirmations and orders must fail.
- Cold wake after idle, no redirect or intermediary caching on `/mcp`, no timeouts on the bounded flow, and phone/desktop layout at 375 px and 1280 px.
- **Authenticated external MCP over HTTPS:** using a real external client with `@modelcontextprotocol/client` 2.6.0 against the canonical origin, obtain a fresh bearer from `POST /api/eval/token`, initialize in both supported protocol eras, list the eight tools (`search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`), call discovery/menu/cart/preview/order/tracking/cancellation with synthetic data, verify explicit consent and second-approval behavior, and confirm wrong Origin, expired tokens and cross-owner access fail. Never run `npm run test:cloud`, `npm run test:integration`, `npm run test:browser` or any `.env.test.local` credentials against a deployed target.

### 5. Optional production activation

**HOLD on `39f970a`.** Follow the [Phase 6G handoff](AI_ACTIVATION.md) for the corrected revision, participant checks, live quota approval, two-call acceptance budget and Hobby rollback constraints.

Only after separate participant approval and all [launch gates](LAUNCH.md#4-optional-ai-release-gate). Verify scoped Groq **Free only**, no paid path, competing use or auto-upgrade, [model availability](https://console.groq.com/docs/model/openai/gpt-oss-120b), [actual organization and project headroom](https://console.groq.com/docs/rate-limits), processing rights, region, [zero data retention](https://console.groq.com/docs/your-data) and host log redaction. The switch records operator intent; it cannot check billing, key validity, retention or remaining capacity. If unverified, leave off.

Keep the verified AI-off deployment for rollback. In **Production only**, on the approved revision, set these exact nonsecret values and add the dedicated server-only `GENIE_GROQ_KEY` through the protected dashboard. No key in CLI arguments, source, chat, client variables or logs.

```text
GENIE_INFERENCE=groq-free-zdr
GENIE_MODEL=openai/gpt-oss-120b
GENIE_BENCHMARK=off
```

Redeploy the approved revision and verify which deployment serves the canonical alias. Signed-in `GET /api/chat` reports only configuration availability via `inference`; a true value does not establish quota. No automatic provider probes. The only eligible action is **Compare once with Groq AI** for an explicit `Help me choose:` preference. Ordinary Send remains local. The adapter sends the validated excerpt and two axes alongside static instructions/schema, with no tools for ordering. Phase 6G requires the exact returned model ID before accepting the decision and usage. Private campaign guards are excluded.

**Admission and monitoring.** Each admitted attempt reserves 5,632 tokens, including failures (11,264/owner, 33,792 global per fixed 86,400 s window from each first hit). This is a planning reservation; verify provider token and request limits independently. One transaction checks owner ≤2, shared spacing and global ≤6. Denial rolls back all writes. The shared interval is 80 s: 70 s minimum spacing plus 8 s provider timeout and 2 s for final admission. A late commit stays charged without dispatch. Zero retries, redirects or alternate providers. Counters survive process restarts. Compare aggregate dashboard attempts, failures, usage, quota and billing with the following read-only check **only with authorized production access**:

```sql
SELECT bucket, hits, resets_at,
       CASE WHEN bucket = 'tradeoff:global' AND resets_at > now() THEN hits * 5632 END AS reserved_tokens
FROM request_limits WHERE bucket IN ('tradeoff:global', 'tradeoff:interval');
```

Expired rows remain until next use. Never export owner buckets, prompts, responses, credentials or raw traces. On quota exhaustion expect a visible local fallback. Stop AI for any unexpected spend, drift, sustained failures, privacy issue or uncertainty. Never reset counters.

### 6. Immediate disable and rollback

**Disable AI immediately:** with incident authority, block assisted traffic (block chat if necessary) and revoke the dedicated Groq key to cover every deployment URL. Already transmitted data cannot be recalled. Route traffic to the verified AI-off deployment. Set Production `GENIE_INFERENCE=off`, keep `GENIE_BENCHMARK=off`, remove `GENIE_GROQ_KEY` and `GENIE_MODEL`, and redeploy. [Environment edits alone do not change running deployments](https://vercel.com/docs/environment-variables/rotating-secrets). Check old aliases and direct URLs, signed-in `inference:false`, absence of the opt-in, continuing local comparison and no new provider usage. Resume only verified local traffic.

1. Before deployment, record the current production deployment ID/URL and previous release commit if available. Establish how to block traffic on first launch.
2. If deployment fails verification, stop traffic and preserve redacted diagnostics. Restore only a previously verified compatible deployment or commit, then verify `/`, login, token issuance and `/mcp`. Without a known good revision keep the app offline.
3. Leave the database intact. Do not automatically down-migrate, reset, drop, truncate or reseed. Suspected data loss or corruption requires a specifically approved recovery.
4. Record the incident, timings and next action. Re-run offline gates for material fixes. [Phase 5F §6](PHASE5F.md#6-final-40-scenario-release-regression-authorization-consumed) is consumed; any future live regression needs a new reviewed commit and separate authorization.

## GitHub-connected Vercel: project settings

Use a reviewed GitHub repository and eligible free account only. Connecting Git may immediately build or publish; the participant must authorize this separately. Keep the ZIP, prototype, environment files and credentials out of Git. Review untrusted PRs before allowing preview builds access to secrets. Retain preview deployment protection.

Select the Next.js preset, repository root, Node 26.x, npm lockfile, `npm ci --ignore-scripts` for install and `npm run build` for build. No postinstall migration, build-time seeding or automatic database provisioning. Enable system environment variables so `VERCEL_ENV` and `VERCEL_URL` are available. Scope secrets independently; never choose All Environments for database credentials or session secrets.

| Variable | Development (local) | Preview scope | Production scope |
|---|---|---|---|
| `TWIGGY_ENV` | `development` | `preview` | `production` |
| `DATABASE_URL` | Pooled `twiggy_development` | Pooled `twiggy_preview` | Pooled `twiggy_production` |
| `AUTH_SECRET` | 64 random hex characters | Unique preview secret | Independent production secret |
| `APP_URL` | `http://localhost:3000` | Exact HTTPS preview alias or omit for generated `https://<VERCEL_URL>` | Stable public HTTPS origin |

No trailing slash. Preview users must open the configured origin. With protected previews, use the authorized preview URL and check access under the actual protection policy. Do not trust incoming host headers. Set no test URL, direct URL, write confirmation or `NEXT_PUBLIC_` secret in Vercel. Verify `VERCEL_ENV` matches the scope. Do not grant preview credentials production access. Preview deployments sharing the preview scope share its database.

Use independent Neon branches, endpoints, databases and credentials. Use the existing initialized production database with its restricted pooled login. The testing branch uses `twiggy_testing` with one isolated schema per invocation. Keep all `TEST_*` and `TWIGGY_TEST_RUN` settings off Vercel. Never run the test suites against a deployed environment. Confirm free plan eligibility and limits first.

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

See [README](../README.md) for current commands, [historical verification](FEATURE_STATUS.md) and [hosted results](HOSTED_ACCEPTANCE.md). Deterministic evaluation is complete.
