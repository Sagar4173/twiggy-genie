# Participant launch checklist

**Preparation only.** No publication, production access, account change, deployment or submission is authorized here. Use [deployment settings and maintenance commands](DEPLOYMENT.md) with the checks below. Stop at any missing permission, unsafe target, paid path or unknown capacity for public traffic. The bounded testing exception does not cover hosting.

**Execution order:** confirm eligibility and disclosure, then freeze a clean reviewed commit. The private shopper harness is closed with [incomplete results](FEATURE_STATUS.md). Complete §2 initialization and verify the actual production pool with traffic off. Return to §1 for the authorized first push. Confirm the remote commit before the separately approved Vercel import. Run the priority checks in §3 before announcing the link. Keep the optional provider disabled throughout.

## 1. Confirm the contract and destination

1. Use the [confirmed Round 2 contract](COMPETITION.md). Clarify the login format, evaluator schemas and eligibility of deterministic M6 evidence privately. Preserve genuine commits and dates.
2. Use only `https://github.com/Sagar4173/twiggy-genie.git` for both fetch and push. On 25 Dec GitHub reported a public non-fork created `2026-12-22T11:57:39Z`, default branch `main`, with no advertised refs. This meets the creation window. Recheck immediately before a first push; stop on drift or unexpected history.
3. **Participant confirmed:** publication of the existing author email and genuine history is approved. No Twiggy Genie project exists in Vercel and the repository has never been imported. Leave integrations unchanged and recheck if the account state changes.
4. **Publication review:** clear disclosure of four Neon endpoint IDs and one testing branch ID in earlier commits. These are non-secret resource identifiers. Current signed-in checks use fingerprints of the original pins. Review the [limited dataset excerpts and remaining uncertainty](DATASET_AUDIT.md#publication-scope), including earlier revisions. Keep the ZIP, raw files, prototype, private evidence, screenshots and local settings excluded.
5. Once cleared, verify a clean reviewed `main`, both URLs, unchanged deployment conditions and an empty remote. Use the following only with separate publication approval. Never force-push. Check README links, `.env.example`, architecture and AI log signed out.

```powershell
$approved = Read-Host 'Full approved release commit'
$head = git rev-parse --verify HEAD
if ($LASTEXITCODE -or $approved -cnotmatch '^[0-9a-f]{40}$' -or $head -cne $approved) { throw 'Release mismatch' }
$state = @(git status --porcelain=v1 --branch --untracked-files=all)
if ($LASTEXITCODE -or $state.Count -ne 1 -or $state[0] -cne '## main') { throw 'Review branch and working tree' }
$expected = 'https://github.com/Sagar4173/twiggy-genie.git'
$fetch = @(git remote get-url --all origin)
if ($LASTEXITCODE -or $fetch.Count -ne 1 -or $fetch[0] -cne $expected) { throw 'Unexpected origin' }
$push = @(git remote get-url --push --all origin)
if ($LASTEXITCODE -or $push.Count -ne 1 -or $push[0] -cne $expected) { throw 'Unexpected push destination' }
$refs = @(git ls-remote origin)
if ($LASTEXITCODE -or $refs.Count) { throw 'Stop: destination unavailable or already populated' }
git push -u origin main
if ($LASTEXITCODE) { throw 'Inspect remote before any further action' }
$published = git ls-remote --exit-code origin refs/heads/main
if ($LASTEXITCODE -or $published -cne "$approved`trefs/heads/main") { throw 'Remote revision unverified' }
```

## 2. Establish a free and safe production path

- **Vercel Hobby verified by the participant in the hosting workspace.** Confirm competition use complies with the applicable terms, including any prize, recruiting or commercial conditions. Check remaining allowances, with no billable overage, upgrades, paid controls or integrations. Confirm Node 26.x, install/build settings, stable public HTTPS, streaming POSTs, route duration, concurrency for nested requests, bandwidth and logs for the entire judging period. If any requirement cannot be met for ₹0, pause.
- Verify Neon Free capacity in the participant dashboard, including retained schemas, connection limits, storage, compute and transfer. Use only the **existing** production branch and `twiggy_production`. Compare the full direct and pooled hosts, branch, owner, limited runtime role and database to the participant's records. The CLI checks URL pairing and database name; it cannot attest the production branch ID. Stop on drift, existing application data, unexpected migration history or missing roles. Create no database or branch.
- Decide the canonical HTTPS origin before enabling traffic. For each scope generate **32 cryptographically random bytes encoded as 64 hex digits** in a trusted password manager. Store the independent production value as server-only `AUTH_SECRET`; never print it or put it in shell history. Use [the environment table](DEPLOYMENT.md#2-required-environment-variables-by-name) for `TWIGGY_ENV=production`, the pooled runtime `DATABASE_URL`, `APP_URL` and `GENIE_INFERENCE=off`. Keep production settings out of preview and PR builds. Leave preview disconnected unless its separate configuration is approved.
- With separate production write approval, block traffic, verify the ZIP and SQL, and follow [manual initialization](DEPLOYMENT.md#3-production-migration-and-seeding-manual-only). Keep the owner connection private. Resolve TEMP and provision `twiggy_runtime` disabled. Migrate once, verify three journal rows, apply the exact grants and four catalogue policies, check effective access and seed once. Verify original IDs R001–R120 and D0001–D3000, fields and paise conversion, 25 dishes per restaurant, no orphans and empty application state. Clear maintenance settings. Obtain LOGIN approval and confirm the actual pooled identity and both locks. On any error preserve state and stop.
- Record the previous compatible deployment and commit, or document first launch and a tested way to block ingress. After deployment approval, import only the approved GitHub repository and revision, root Next.js preset, Node 26.x, `npm ci --ignore-scripts`, `npm run build`, system environment variables on, no storage provisioning or migration hooks. Confirm the production alias, ingress controls and scoped settings before allowing public access. Treat connecting Git as a possible deployment.

## 3. Check the hosted service after separate smoke-test approval

Use synthetic accounts and an external network. Record UTC time, deployment ID, commit, canonical URL, statuses, timings and outcomes only. Never publish tokens, approvals, customer data or raw traces. Keep test harnesses and testing credentials away from production.

**First pass:** verify public HTTPS, login and isolation, evaluator token issuance, unauthenticated denial, real external MCP discovery and all eight tools, signed-in streaming chat, a diet/allergen refusal, explicit approval, high-value second approval, cancellation and replay refusal. Check the submission login and links signed out. Stop exposure for broken authorization, unsafe orders or credential leakage. Use the table for details and record outstanding coverage separately. Keep previous loopback evidence distinct from hosted results. No new full campaign, hidden-task simulation or one-hour wait is required to make the release decision.

| Check | Expected evidence |
|---|---|
| Public page and headers | Incognito HTTPS without a hosting login, valid certificate and canonical origin. Check HSTS, anti-framing policy, `nosniff`, referrer policy, and permissions restricting microphone use to intended origins. Review CSP compatibility and host log redaction. Site-wide policies are unverified; chat's `nosniff` alone does not cover the site. Verify private responses stay `private, no-store` at the edge. |
| Web identity | Sign up two fictional shoppers in separate sessions; save and reload preferences, log out and back in. Check Secure, HttpOnly, SameSite=Lax cookies, rejection of foreign-origin writes and logged-out requests, isolated carts and previews. Repeat at phone and desktop widths. |
| Working hosted test login | Confirm the organiser's required access method. Prepare a synthetic, unprivileged shopper on the canonical deployment. From a fresh private window follow the exact proposed README steps, sign in, verify profile and cart access, sign out and sign back in. Publish verified instructions and URL in [Test logins](../README.md#test-logins); deliver any required password privately through an approved channel. Keep this check open if only local registration or a bearer was tested. |
| Token endpoint | Use the [README JSON example](../README.md#http-contract) twice without login at `POST /api/eval/token`. Require HTTP 200, sole `token` field, distinct opaque tokens and matching isolated bearer profiles via `GET /api/profile`. Invalid fields → 400. Retain credentials in memory only. |
| External MCP | Adapt the [README client](../README.md#external-mcp-client) on a trusted machine with the pinned SDK. Use `legacy` (2025-11-25) and `auto` (2026-07-28) with one fresh bearer per workflow on every `POST /mcp`. Verify discovery, schemas, `Authorization` and `Mcp-*` forwarding, JSON and legacy event-stream delivery, no redirects or caching. Missing/invalid/expired bearer → 401 with challenge; wrong Origin → 403; GET → 405. A different **valid** bearer authenticates its own user and cannot access the first user's resources. Check natural expiry after one hour; leave revocation as loopback evidence unless independently authorized. |
| All eight tools | With the example Bengaluru profile and empty cart, `search_restaurants` for Rava Upma, `get_menu` R001, verify D0004 ₹286, `add_to_cart` ×1, `view_cart`, `preview_order`. Check owner B cannot use A's preview. After human approval call `place_order` with A's confirmation and `confirmed:true`. Verify one matching receipt; `track_order`, then promptly `cancel_order` with permission before 45 seconds and recheck terminal status. Use [argument examples](../README.md#commerce-requests). For the other workflow use `{"dish_id":"D0003","quantity":7}` with no hard cap, and verify ₹2,401. First approval must return a challenge only. Ask again, then include the additional ID and exact total. Never automatically replay an uncertain write. |
| Chat and self-fetch | In signed-in Genie, observe incremental `application/x-ndjson` progress **before** the final reply, `no-transform`, local attribution, trace and live cart. Test ambiguity, refusal, decline, saved-budget second approval, stale state and refresh. Confirm `/api/chat` can POST back to the exact `APP_URL/mcp` with its delegated bearer and no redirects, challenges, buffering or deadlock. Check cold wake and warm requests against 10 s MCP calls, 40 s turn signal, 50 s UI timeout, 55 s lease and 60 s route setting. Monitor connections (up to four per runtime pool). Tracking uses manual refresh; order push is unavailable. |
| Streaming evidence and order push | Record client arrival times for a progress event and the later final reply. A buffered response fails streaming acceptance. **Order push is unimplemented.** To claim it in future, observe a new status on an open receipt over SSE or WebSocket without another request, refresh or polling. Chat progress, MCP response SSE and a client timer cannot establish order push. |
| Ingress and quotas | Review body/time limits, aggregate and per-source throttling, unauthenticated lookups, REST traffic and log redaction **before** exposure. Inspect policy and existing 429 evidence; avoid production load tests. Application limits/minute: issuance 120, login 60, signup 30 shared; chat 24, evaluator MCP 120, delegated MCP 240 per owner. JSON 8 KiB, MCP 32 KiB. Respect `Retry-After` on MCP 429. No provider credentials. |
| 15 legitimate hidden MCP tasks | Check a 15-task burst from one source against host policies. As a planning example, the [recorded loopback cases](../evals/reports/release.json) used 4–19 HTTP requests each. Fifteen at that observed maximum would mean 285 requests, including 15 fresh issuances. Hidden traffic can differ. Use approved hosted smoke timings and counts for negotiation, notifications, discovery, tool calls and extra approvals. Check token reuse, shared traffic, edge/IP limits, concurrency, pool capacity and timeouts. Verify allergen, budget and injected-text checks reach the application without throttling. No hidden-test pass claim, bypass or production load test. |

**Rollback:** On auth, data, quota or transport failure, stop exposure and writes first. Preserve redacted evidence. Reconcile uncertain orders before any new action. Restore only a verified compatible prior deployment, then recheck HTTPS, auth, token issuance and MCP. On first launch without a known good deployment, stay offline. No automatic database reversal, reseed or cleanup. Obtain separate recovery authorization.

## 4. Optional AI release gate

Keep `GENIE_INFERENCE=off`, `GENIE_BENCHMARK=off`, no model and no key during initial acceptance. Confirm signed-in `GET /api/chat` returns `inference:false`, normal comparisons work, no Groq action is offered and no provider traffic occurs. Preserve the verified deployment ID as the local-only fallback.

Before requesting activation:

- Complete [hosted mandatory-feature acceptance](#3-check-the-hosted-service-after-separate-smoke-test-approval) with inference off. Record any gaps, including the separate unimplemented order-push capability. Obtain explicit public inference authorization before enabling any provider.
- Confirm participant rights to send minimized customer text, privacy notice and opt-in suitability, applicable regional/age restrictions, Groq Free-only organization and dedicated project key, model access, ZDR, no paid spillover or auto-upgrade, and remaining limits across all consumers. Previous private approvals and historical quota snapshots have expired. Six shared attempts per day may run out before judging. Clarify whether optional, quota-limited assistance and deterministic M6 evidence satisfy the organiser.
- Verify the host, proxy, telemetry and support tooling exclude request/response bodies, headers, addresses, identifiers and secret values. Verify only production functions have key access. Rehearse the [immediate disable procedure](DEPLOYMENT.md#6-immediate-disable-and-rollback) with the participant.
- **Returned model identity:** the adapter pins the outbound model but does not verify the model ID in the response. Before activation require a reviewed identity check and offline evidence that missing or mismatched identity prevents use and attribution of the result. Keep AI off while this gap remains.
- **Outstanding live SQL check:** after separate testing approval, use a new scoped schema on pinned `twiggy_testing`, multiple independent connections and simulated provider failures only. Race same and distinct owners; verify one admission, no partial charges on denial, owner/global caps, at least 70 s global spacing, and committed charges across failures, timeouts and worker replacement. Retain the schema. Offline mocks cannot prove these properties on Neon. Never run a load test against production or reopen a qualification campaign.
- After these checks and separate activation permission, follow [Production configuration and quota monitoring](DEPLOYMENT.md#5-optional-production-activation). Only with explicit hosted inference approval, use a synthetic signed-in shopper to verify keyboard disclosure, ordinary Send without inference, refusal without inference, single-turn opt-in, attribution, local calculations and separate checkout approvals. Confirm spacing and aggregate usage without raw traces. On uncertainty disable AI. Do not spend quota on health checks.

## 5. Submission and walkthrough

- Add verified public links, deployment commit and hosted outcomes to README after launch. Confirm whether synthetic self-registration satisfies “test logins”; use the organiser's approved secure channel if a separate account is mandated. Keep access secrets out of Git. Explain the private ZIP prerequisite and link to the official download.
- Verify every link incognito and from another device without the laptop. Rehearse the [20-minute walkthrough](WALKTHROUGH.md) worth 50%: show when Genie clarifies or acts, consent in code, MCP isolation, case 6 before and after correction and the failed 0/2 personalization experiment. Keep live, mocked and deterministic evidence distinct.
- Participant submits verified links and required fields by **27 Dec 2026, 11:59 PM IST** per the recorded brief. Links lock on submission. Keep the independent public URL and database available through **31 Jan 2027**. Check the HTTPS page from outside the host and review errors, cold starts, storage, compute, transfer and any AI usage daily; keep free-plan sleep intact. Preserve local ordering and MCP when AI runs out. Portal-only rules, capacity and hidden tests remain unverified.

Three-line draft (under 600 characters; verify portal format):

```text
Twiggy Genie helps shoppers compare meals and place simulated orders with explicit approval.
I built a deterministic chat controller and eight authenticated MCP tools backed by Next.js and PostgreSQL. All 40 supplied scenarios ran; 33 passed and seven were blocked.
Next I would verify whether personalization improves choices while preserving the same safety checks.
```
