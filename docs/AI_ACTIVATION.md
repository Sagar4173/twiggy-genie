# Phases 6G–6I · Groq activation handoff

**27 Dec 2026 · AI remains off.** [Hosted core acceptance](HOSTED_ACCEPTANCE.md) passed on `39f970a`. Do **not** activate that commit. The reviewed application revision `1730849a2214820af5bf262d3eac0bf8c4e7477d` includes the response check, single-use interpreter, Singapore configuration and browser protections. Phase 6I authorizes publication, automatic deployment and narrow hosted checks only.

## 1. What changed

- [The adapter](../lib/agent/inference.ts) requires an own top-level [`model`](https://console.groq.com/docs/api-reference#chat-create) equal to the exact outbound ID `openai/gpt-oss-120b` before using any tool arguments. The production configuration must match that same ID. No aliases, trimming, case folding, missing values or other types. This checks provider-reported identity; it cannot independently verify the weights.
- [The chat route](../app/api/chat/route.ts) claims an authenticated conversation revision before constructing the [interpreter](../lib/agent/production.ts). Concurrent or stale submissions of that revision lose the claim (409). The interpreter now consumes the consent before its first asynchronous step, including on denial or failure. A new revision requires a new explicit opt-in. A client can still submit a fresh valid request; authenticated clients cannot prove a human click.
- An unavailable or rejected result keeps the [local decision or clarification](../lib/agent/tradeoff.ts) with fallback attribution. The existing prompt, vocabulary, axes, schema, ranking, amount calculations, safety filters and checkout authority are unchanged. A model may choose one of two eligible priorities or clarify. It cannot invoke commerce, change limits, authorize an order or provide a price.
- **Evidence boundary:** The [historical qualification](RUNTIME_QUALIFICATION.md) remains 6/6 private synthetic interpretations and 2/2 private signed-in workflows. The earlier personalization result remains **0/2**. The signed-in runner still pins the original five-file SHA-256 `68078f1e40e0bd6da6c8dd95ab85f7e29934a342857e9b5e267b477997b5433c`. The same file set with the revised adapter hashes to `aab1289c4787a1fa4712e319b2730293475cd7864487f050fe5a51bf597d379f` (LF). The old runner rejects this revision. Neither digest covers the entire application. No old approval carries forward.

**Offline evidence.** `node --test tests/production-ai.test.ts tests/tradeoff.test.ts tests/signed-in.test.ts` passed 36/36. The new negative tests first reproduced false model attribution and repeat use of one interpreter after failure. Coverage includes six invalid identities, valid priority and ranking, sensitive input, same-revision races and replay, concurrent owners, caps, spacing at 79.999/80 seconds, rollback, late commit, HTTP, network, timeout and malformed replies. These use simulated provider responses and a mocked PostgreSQL transport with real Drizzle query generation. `npm run lint`, `npm run typecheck` and the credential-free `.\evals\build.ps1` passed (17/17). Ten generated browser JS files contained none of the server key name, provider endpoint, enable value, interpreter tool name or private harness hook. Hosted AI remains **unverified**.

## 2. Free access and privacy

Public sources checked 27 Dec 2026. **Participant confirmation:** all seven Groq prerequisites were reported satisfied, including Free-only access, model availability, sufficient allowances, Zero Data Retention and applicable account requirements. The account settings were not independently inspected. Recheck any changed conditions and remaining headroom immediately before activation.

| Check | Public evidence and participant action |
|---|---|
| Model | Groq lists [GPT OSS 120B](https://console.groq.com/docs/model/openai/gpt-oss-120b) under [Production Models](https://console.groq.com/docs/models), with tool use. Confirm the exact ID is allowed at both [organization and project](https://console.groq.com/docs/model-permissions) levels. Restrict the dedicated project to that ID where available. Do not send a probe. |
| Recurring Free plan | [Published organization limits](https://console.groq.com/docs/rate-limits): **10 requests/min, 100/day, 8,000 tokens/min, 200,000/day**. [Groq Free FAQ](https://community.groq.com/t/do-i-get-charged-for-anything-on-the-groq-free-plan/832): exceeding Free limits returns 429; dashboard dollar estimates can represent hypothetical charges. Confirm [Free plan](https://console.groq.com/settings/billing/plans), no trial, payment path, auto-upgrade, paid overflow or top-up, and no competing use. Check [effective limits](https://console.groq.com/settings/limits), including project overrides and split input/output limits. No assumption of permanent limits or uptime. |
| Use terms | [Groq Services Agreement](https://console.groq.com/docs/legal/services-agreement), modified 22 June 2026, §§2, 3.1, 6 and [Acceptable Use Policy](https://console.groq.com/docs/legal/ai-policy) allow API integration for authorized end users subject to the agreement. Direct services are for developers/businesses, with 18+ access requirements. Check the actual account agreement, authorized audience, minors, regional rules, privacy notices, lawful processing and any transfer requirements. Avoid sensitive health information and high-risk uses. [Apache 2.0 model licensing](https://openai.com/open-models/) does not replace provider terms. Confirm [Vercel Hobby eligibility](https://vercel.com/docs/plans/hobby) for this personal competition demo, including any prize or commercial conditions. Stop if uncertain. |
| Retention | [Groq data policy](https://console.groq.com/docs/your-data): inference inputs and outputs can otherwise be logged for reliability or abuse for up to 30 days, longer if legally required. All customers can enable ZDR. Verify [Data Controls](https://console.groq.com/settings/data-controls) for the exact organization and chat completions, with retention-dependent features disabled. Usage metadata remains. Groq describes US storage for retained data; Singapore database hosting does not establish provider processing location. The environment flag cannot enforce ZDR. |

Only a signed-in shopper's **Compare once with Groq AI** action opts in. Send, Enter and ordinary ordering stay local. The entire normalized preference must pass the vocabulary gate (≤160 characters, ≤28 words, exactly two axes). The user payload contains only that excerpt and the two axes. No transcript, account identifier, address, saved profile, allergies, catalogue, cart, session, confirmation or credentials enter the prompt. The key is used only for server authorization. Ordinary words can still carry personal meaning; use synthetic inputs for acceptance, keep the explicit disclosure and verify consent and privacy arrangements for public use. Check platform logs, analytics, error capture and support access for body, header and secret exclusion. Never export a HAR, raw trace, cookies or provider response.

## 3. Quota evidence and separate approval

[Admission](../lib/auth/requests.ts) performs owner → interval → global conditional upserts in one transaction. The lock order is fixed. Denials roll back. Dispatch follows commit, with a two-second deadline from the interval step. The database sets an 80-second interval, budgeting two seconds for commit and eight for inference to leave 70 seconds between normal completion and the next dispatch. Late commits remain charged even when no call is made. No retry, redirect, refund or alternate provider.

Limits are **2 per owner and 6 globally per fixed 86,400-second window** anchored at each bucket's first hit. Each attempt budgets 5,632 tokens (512 completion maximum, 4,096-byte request cap). This plans for 11,264 per owner and 33,792 globally per window. Fixed windows can straddle a provider day: conservatively allow **12 requests / 67,584 tokens** across two windows, plus other organization traffic. Check ≥5,632 combined tokens and one request of minute headroom before dispatch, including applicable split limits. Actual token counts and billing are controlled by Groq. The application counters are admission controls, not a billing guarantee.

### Live quota verification closed

**PASS · participant-operated production PostgreSQL, 26 Dec 2026 20:43:23.699–20:51:50.505 UTC (27 Dec IST), 506.806 seconds.** The single-use authorization is consumed. Do not repeat the check or remove the retained rows.

The reviewed verifier SHA-256 `4d609185513f9f48d1fb1396a6eeeb536434d0a4d22bbd97b96e716b705ab26c` matched the saved source and run record. Offline reconciliation matched both timestamps, nine cumulative counter observations, both simulated failure events and the final totals against the participant's report. The private log is not a signed database attestation.

**11 attempts, 6 commits, 5 expected denials, 5 retained synthetic counters, 0 provider requests.** The private verifier used `reserveTradeoff` unchanged, with at most two concurrent clients and isolated synthetic bucket names bound at the driver. Real shopper and global quota buckets were outside its scope. The checks covered concurrent same-owner and different-owner reservations, spacing, per-owner and global caps, rollback and persistence after reconnect. Provider failure and timeout were simulated.

| Slot | Calls, in order | Verified outcome |
|---|---|---|
| 1 | Race A/A; then B immediately | One A commit, one A denial and one B denial. Simulate HTTP failure. Reconnect and verify A=1, global=1, no B row. |
| 2 | Race B/C | One winner W, other L absent. Simulate an eight-second timeout. W=1, global=2 after reconnect. |
| 3 | A | A=2, global=3. |
| 4 | A, then W | Third A denied despite free interval. W=2, global=4. |
| 5 | L | L=1, global=5. |
| 6 | L | L=2, global=6. |
| 7 | D | Global cap denies; D absent, previous interval unchanged, A/B/C each 2. |

Each race required distinct PostgreSQL backends before either transaction wrote. The verifier used fresh client connections; no hosted worker was restarted. This pass grants no activation permission.

## 4. Participant activation sequence

1. Review the source diff and [hosted limitations](HOSTED_ACCEPTANCE.md#limits-and-follow-up). Confirm remaining Neon and Vercel capacity, safe log handling and emergency access. Public signups can consume the shared six attempts. Arrange a quiet acceptance window and hold if traffic cannot be bounded.
2. Complete the [Singapore deployment and hosted checks](DEPLOYMENT.md#compact-hosted-comparison) first with `GENIE_INFERENCE=off`, `GENIE_BENCHMARK=off` and neither key nor model. Record the full SHA and deployment ID. This must be the **immediately previous** production deployment for [Hobby rollback](https://vercel.com/docs/instant-rollback). Make no further region or header changes during activation.
3. Only after separate authorization for public AI and its bounded smoke check, open Vercel **Project → Settings → Environment Variables**. Confirm `TWIGGY_ENV=production`, platform `VERCEL_ENV=production`, runtime `NODE_ENV=production` and `APP_URL=https://twiggygenie-food.vercel.app` without a trailing slash. Keep database and session settings unchanged. Set only these four `GENIE_*` entries in **Production**:

| Name | Production value |
|---|---|
| `GENIE_INFERENCE` | `groq-free-zdr` |
| `GENIE_MODEL` | `openai/gpt-oss-120b` |
| `GENIE_BENCHMARK` | `off` |
| `GENIE_GROQ_KEY` | Enter the dedicated private production credential directly as a [Secret](https://vercel.com/docs/environment-variables/sensitive-environment-variables). Never paste it into chat, Git, a shell or a public variable. |

4. No shared, preview, development, wildcard or `NEXT_PUBLIC_` key. Keep inference and benchmarking off elsewhere. Production builds may read [environment variables](https://vercel.com/docs/environment-variables); require trusted source and build steps. Redeploy the same reviewed SHA once and check the canonical alias and previous rollback target. A signed-in `GET /api/chat` showing `inference:true` proves configuration only.

### Bounded hosted acceptance

Use two fresh synthetic Delhi vegetarian shoppers excluding soy, fictional addresses, empty carts and no personal text. **At most three button opt-ins (one deliberately ineligible), two provider calls, 11,264 planned tokens, no orders, no retries.** Record aggregate provider usage beforehand and after each action. Stop on unexpected activity. Use the [historical cases](../tests/signed-in-cases.ts) as reference expectations; do not rerun their private harness.

1. **A, ₹500:** search `veg street food under ₹500 within 45 minutes`. Verify keyboard access to the disclosure. Use **Compare once with Groq AI** for `Help me choose: price`. This single criterion must produce **AI unavailable**, local price ordering and **zero** Groq requests. Refresh the same search. Enter `Help me choose: A lower bill sounds better even if it arrives late` using ordinary Send. Expect local clarification and zero Groq requests. Submit the same draft using **Compare once with Groq AI**. Expect price preference: D0522 ₹92, 28 min versus D1703 ₹143, 20 min (₹51 saved for 8 minutes more). Verify against current eligible rows. No cart change.
2. **B, ₹5,000:** wait ≥81 seconds after A completes. `Mujhe veg street food chahiye bina mustard ke, 45 minute mein` must stop for unverified allergy with no inference. Send `new request`, then `Mujhe veg north indian khana chahiye, 45 minute mein`. Opt in once for `Help me choose: Rating zyada ho toh thoda mehenga chalega`. Expect rating preference: D2007 over D2623, 0.1 stars higher for ₹44 more. Check fresh prices, ratings and restrictions. Only a separate shopper action may select a dish. If desired within the approved scope, add D2007 ×8, preview ₹2,176, continue to the second challenge and **decline**; verify no order.
3. For **each of the two eligible comparisons** require the UI's **AI-assisted comparison**, final `source` equal to the exact model, `reply.comparison=accepted`, correct locally computed recommendation and one matching new model request in the dedicated Groq project's usage. Check the final event in memory without retaining raw payloads. A clarification, local result or usage discrepancy cannot count as an assisted recommendation. If the expected trade-off is missing, stop before opt-in. No invented alternatives or backfill.
4. **Fallback:** ordinary Send with a clear preference such as `Help me choose: I can wait but saving money matters more` must work locally with no additional provider usage. On denial, error, timeout or invalid response expect **AI unavailable** and the same local recommendation or clarification. Stop and reconcile; never retry. Faults were simulated offline. Do not create outages, burn through quotas or change credentials to provoke them on production.

### Emergency disable

With incident authority, stop assisted traffic and revoke the dedicated Groq key immediately to cover old deployment URLs. In Vercel roll back to the preceding verified AI-off deployment. Set Production `GENIE_INFERENCE=off`, keep `GENIE_BENCHMARK=off`, remove `GENIE_MODEL` and `GENIE_GROQ_KEY`, and deploy the reviewed off configuration under rollback authority. Existing deployments retain their original variables. Verify the canonical alias, old URLs, `inference:false`, absent button, local search and comparison, and no new provider usage. If rollback is unavailable, keep the key revoked, block exposure and serve only a verified AI-off build. Preserve sanitized evidence. No database changes.
