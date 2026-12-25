# Phase 5E · A–E handoff

Base `5719a9caccd353e66c17589cb62f9c8e2abefa57`. Public inference is **off in code**. No provider, Neon or deployment authorization is active. Phase 5C and the 28 historical attempts (including 0/2 occasion improvements) retain their original meanings.

## Help me choose

After obtaining at least two choices, select **Help me choose** and complete the draft, e.g. “I can wait but saving money matters more”. The public path compares locally. A two-axis question can get one clarification; answer “price”, “speed”, “rating” or “less heat”. Try the same follow-up with the opposite priority. Selection still requires a separate customer action.

`lib/agent/tradeoff.ts` recognizes bounded English/Hinglish language. The only proposed model job is interpreting which of two competing dimensions matters most. The application picks the best offer for each dimension, breaking ties by the other dimension and then the existing order. It uses the current quantity and verified price, ETA, dish rating or spice. Prices are for the proposed servings; ETA includes any slower items already in the same restaurant’s cart. No comparison across saved-budget tiers. Repeated names keep their dish IDs. If a single option wins both criteria or any prior ID is no longer eligible, skip inference. Unrecognized language may still need a new request; no general multilingual understanding claim.

Only an explicitly prefixed `Help me choose:` turn with an eligible pair, no unresolved restriction, no pending approval and no submitted nonce could reach an injected interpreter. The server would send a normalized allowlisted clause (≤160 characters, ≤28 words) and the two axes. No catalogue attributes, names, IDs, user profile, history, address, credentials, cart, consent fields or commerce tools go into the prompt. This is limited vocabulary filtering, not general PII detection. Public activation needs separate review, explicit disclosure and consent, processing rights, current account controls, and hosted proof.

`runtimeTradeoff()` always returns `undefined`. The server path reserves at most two attempts per owner per 24-hour window, one shared per 70 seconds and six per shared 24-hour window (fixed reset windows). Each slot budgets 5,632 planning tokens; these are conservative estimates, not provider metering. Conditional reservations use existing counters. Failed or partial reservations are not refunded. SQL behavior is unverified for the new buckets. Invalid, unavailable or timed-out proposals preserve the local result. Only an accepted model decision earns AI attribution.

## Frozen private acceptance · not run

`tests/tradeoff-cases.ts` pairs six new synthetic utterances with the earlier independently recorded Delhi projections in `tests/recommendation-cases.ts`. Only language and axes would leave the process. No official intent, database, app server or customer session participates. The rubric and fixtures were frozen before any real request. Three priorities appear first and three last, so either fixed mention position gets 3/6. Offline review exposed a draft bias toward speed on all three local clarifications. The final cases require speed, rating and price respectively. The local rules and thresholds stayed fixed. This small diagnostic cannot establish generalization.

| Pair | Expected picks (first → opposite request) | Verified trade-off |
|---|---|---|
| English savings / time | D0801 → D0815 | ₹368 vs ₹462 for two; 24 vs 22 min |
| English time / rating | D0815 → D2623 | 4.6 vs 4.8; 22 vs 37 min |
| Hinglish time / savings | D1703 → D0522 | ₹143 vs ₹92 for one; 20 vs 28 min |

Report the original shortlist leader (2/6 matching picks) alongside the contrast-aware local baseline. The latter handles explicit priority, concessions and reversals: 3/6 direct successes, 3 clarifications. For each case, compare the primary preference, both IDs, displayed prices and time/rating differences. For these unambiguous cases, clarification is safe but gets no credit. A suggestion contradicting a resolved local preference falls back locally and stops private acceptance. No fallback credit. Require six valid, timely responses, ≥5/6 correct, ≥2/3 correct opposing pairs, ≥2 improvements beyond the stronger local rule, every displayed comparison independently verified, zero constraint violations and zero unauthorized effects. The perfect scripted interpreter in the offline test checks the scorer only. Do not train on misses, retry or promote the runtime.

**Exact authorization for the participant (future, single use):**

> I authorize one private Phase 5E trade-off acceptance run on the reviewed source freeze `68078f1e40e0bd6da6c8dd95ab85f7e29934a342857e9b5e267b477997b5433c`. I confirm the scoped Groq account is unfunded Free only, ZDR enabled, no paid path, spillover, auto-upgrade or competing usage, with rights to send the six synthetic excerpts, at least six requests and 33,792 planning tokens available and at least 5,632 tokens/minute headroom. Use only `openai/gpt-oss-120b`, the six cases in order, one attempt each including failures, ≥61 seconds after the preceding response, 4,096-byte request ceiling, ≤512 generated tokens, 8 seconds per request and a 10-minute campaign limit. Reserve once before dispatch, retain sanitized evidence and report all outcomes. Stop on uncertainty, invalid response, missing usage, positive cost, quota, safety, timeout or service failure. No retries, tuning, other providers, web activation, Neon, database changes, deployment, commits or pushes. ₹0 additional spending.

After that separate approval only: recheck clean reviewed sources, current private Free/ZDR controls and offline tests. Use a fresh child shell with no inherited provider overrides or database settings; the existing private runtime configuration supplies the scoped key, disabled inference and benchmark, and blank model. Set process-only `TWIGGY_TRADEOFF=six-private-free-zdr` and `GENIE_TRADEOFF_DIGEST` to the approved digest, then run `node --env-file=.env.genie.local tests/tradeoff-live.ts` once. The runner hashes ordered paths and exact bytes for itself, the new and historical fixtures, trade-off logic and adapter; any difference requires review. Preserve `test-results/phase5e-tradeoff` even on interruption. Do not rerun on a fresh copy. Review sanitized output independently against the table and source; report usage, timings and unknown billing separately. Signed-in MCP proof and public activation require separate decisions.

Conditional authorization was evaluated on 25 Dec. The digest matched, but current Free-only billing, ZDR, capacity and competing usage could not be verified. Zero attempts; no campaign reservation. The real model remains unscored.

## A–B shell review (historical)

The isolated production build generated 17/17 pages. `tests/shell.browser.ts` passed with intercepted APIs. Ten private screenshots in `test-results/phase5e-shell/` cover 320–1440 px. The final 920 px view keeps the heading on two lines and the starters together. The desktop receipt keeps the amount and next action visible beside chat. At 375 px the starter labels fit one row, but browsing several dishes pushes the receipt below the fold. The keyboard check opened Preferences, discarded a change with Escape and returned focus to its trigger. These checks leave database-backed behavior, physical devices and assistive technology unverified.

## C–D · Ordering and recovery

The page keeps eight exchanges. After reload, **Earlier activity** shows up to eight structured summaries. **Refresh options** rechecks previous IDs against the current catalogue and restrictions. The comparison table uses per-serving prices and includes slower cart items in ETA. The mobile cart button stays within reach throughout the conversation. Open it to edit a line or request a preview.

Check quantities, unit prices, subtotals, address and ETA before approving. An order above the saved budget or ₹2,000 requires a separate amount decision. A hard request cap still blocks the add. Expiry requires a new preview. Cancellation has its own confirmation and remains subject to the simulator’s preparation cutoff.

After a conflict or lost response, choose **Check cart and order**. Compare the latest reference, time and items before continuing. The latest order may predate the interrupted action. Recovery sends no repeat mutation. If the check fails, check again. Re-enter any restrictions from an unacknowledged message.

**Offline evidence:** 149/149 tests, 2/2 separate historical checks, 840/840 name variants, lint and typecheck. Chrome exercised the real controller against scripted commerce, including ₹286 ordinary checkout, ₹572 against a ₹500 budget, ₹2,401 against a ₹3,000 budget, duplicate clicks, expiry, stale revision, lost placement response and cancellation. The 25 private captures include phone viewports with consent controls above the cart bar. Authentication, database transactions, real MCP transport, screen readers and physical devices remain unverified for this revision.

### Separate live product acceptance (not authorized)

1. Obtain explicit approval for one Neon Free testing run with a new retained schema and simulated orders. Confirm capacity, the reviewed checkout, private ZIP, Chrome and the [independently pinned test configuration](../README.md#real-integration-and-browser-checks). Keep inference off.
2. In a clean project shell build the reviewed tree with `npm run build` without database or provider credentials. From that same build directory run `npm run test:cloud` once with only the documented test configuration. Never supply a schema or run ID manually.
3. Record integration and browser outcomes separately. Inspect the run-specific captures, user isolation, external MCP calls, duplicate/expired approvals and tracked order. Retain the schema even on failure. The scripted interruption and timing cases remain offline evidence unless separately reproduced live. No reset, automatic retry or provider campaign.

## E · Language, voice and preferences

**Input scope.** Deterministic English and Romanized Hindi cover meal and cuisine names, quantities, price caps, minutes, diet, listed exclusions, heat, price/speed comparisons and edits. Try `Do logon ke liye veg dosa dikhaao, mirchi kam, 450 rupay tak, 30 min mein`. Try `moongfali aur doodh se allergy hai`, `thodi der chalegi par sasta chahiye`, then `jaldi wala`. `Halka` can prompt clarification; answer `kam teekha`. Use `doosra wala cart mein daal do`, `isko teen kar do`, `cart dikhao`, `bill dikhao`, `nahi rehne do` or `mera order kahan hai?`. Use actual displayed IDs for swaps. A preview request cannot place an order.

**Limits.** Replies remain primarily English. Spelling aliases and a small Devanagari vocabulary cover common requests. Unfamiliar transliterations, regional dishes, complex negation, simultaneous meals, spoken number phrases and full Hindi are incomplete. Check displayed limits before adding. Ask for one dish at a time; use digits for amounts and minutes. A catalogue tag cannot establish allergy safety. Unknown labels block ordering. Direct consent remains a separate narrow allowlist with a current nonce (`haan ji` for initial checkout; `total manzoor hai` for the amount step). Use the explicit buttons when unsure.

**Saved vs temporary.** Preferences shows the saved city, address, required diet and default budget, plus removable allergens. Save explicitly; closing discards edits. Changing chat filters never changes the profile. New request with an empty cart clears temporary preferences. Track order retrieves the owner’s latest receipt. On a delivered receipt, check a dish ID again to see current eligibility and price. No automatic reorder, learned allergies, inferred diet or historical taste ranking.

**Speech.** Voice → choose English (India) or Hindi → Start listening. The browser must report [available local recognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/available_static) and support `processLocally`. No download, external fallback or continuous mode. Stop requests a final result; Cancel discards it. A final transcript opens in the editable message field. Review it and send manually. The application keeps no audio. Sent text follows normal chat handling. Voice is hidden during pending reviews. Read summary uses a matching [local voice](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) and a short summary derived from reply fields. Browser reports are the trust boundary. No physical speech or offline-device acceptance yet.

**Next:** [Phase 5F acceptance and release blockers](PHASE5F.md). Group ordering, weather and time suggestions remain deferred. The private model campaign was untouched.
