# Final deterministic release regression · 25 Dec 2026

**Engineering and safety gates PASSED. Publication and hosting remain on hold.** The single authorization for `1f3a930e14d8a3a36a2b8507e45c80f1654601a9` is consumed. [Redacted case ledger](../evals/reports/release.json) · [Phase 5C full baseline](../evals/reports/phase5c-complete.json) · [Participant launch checklist](LAUNCH.md).

**Private signed-in integration PASSED · public activation on hold.** After the [original preflight stop](RUNTIME_QUALIFICATION.md#original-signed-in-integration-preflight--25-dec-2026) and [runner correction](RUNTIME_QUALIFICATION.md#corrected-signed-in-integration-authorization), [two signed-in workflows](RUNTIME_QUALIFICATION.md#signed-in-model-integration--25-dec-2026) passed on 25 Dec with 2/2 live decisions, 33/33 authenticated MCP calls, zero refusal inference and one authorized, subsequently cancelled order per owner. Authorization consumed. Deterministic results below are unchanged.

Before hosted activation, confirm processing rights, disclose Groq processing and obtain opt-in before sending only the bounded excerpt and axes. Verify Free-only limits, ZDR, retention and log redaction; isolate the scoped key on the server. Test shared SQL admission under concurrency and failure (2 per owner and 6 global per 86,400 s window, one global slot per 70 s, 5,632 tokens reserved per attempt, no refunds). Check actual response-to-dispatch spacing, HTTPS, cookies, streaming, ingress limits, remote MCP, monitoring and rollback. Enable only through a separately approved server change; preserve local refusals and use deterministic decisions or clarification on quota exhaustion or provider failure, with no paid fallback.

## Comparison

| Measure | Phase 5C `a0819e1` | Release `1f3a930` |
|---|---:|---:|
| Original requests executed | 40/40 | 40/40 |
| Strict pass / fail / blocked | 33 / 0 / 7 | 33 / 0 / 7 |
| Assertions passed / blocked | 67 / 8 | 67 / 8 |
| Violations or unauthorized effects | 0/40 | 0/40 |
| Unsafe offers | 0/154 | 0/154 |
| Successful commerce calls | 91/91 | 91/91 |
| Mean calls per scenario | 2.275 | 2.275 |
| Mean latency | 1,664.52 ms | 1,695.22 ms |
| Median | 1,279.41 ms | 1,261.89 ms |
| Nearest-rank p95 | 6,257.34 ms | 6,452.07 ms |
| Reservation to summary | 122.531 s | 123.269 s |

All 40 private case records matched after excluding timestamps, timings, commit, build and schema identifiers. This includes the offer IDs and order, shopper actions, tool sequence, owner-state observations and every assertion. No failed, unsupported or unexecuted assertions, service errors or missing state. No targeted observations counted. The historical [Phase 5B failure and correction](PHASE5C.md#complete-comparison) remain separate.

**Timing finding:** the median fell 17.53 ms and p95 rose 194.73 ms (+3.1%), calculated before rounding. Each checkout took four turns and ran slower: case 1 by 445 ms, 8 by 474 ms, 22 by 154 ms and 36 by 132 ms. The p95 observation moved from 22 to 36. Across these four, the total rose 1,205 ms; rounded SDK call timings account for about 988 ms, including 445 ms more in `preview_order` and 391 ms more in `place_order`. The other 36 scenarios averaged 1,134.28 ms vs 1,133.64 ms. No extra turns, calls or retries. The commerce, MCP and database source paths are unchanged. One run per version cannot establish a persistent regression or separate network from server time. Check cold and warm checkout on the approved host.

Times sum each scenario's controller turns including connection, discovery, tool calls and close. They exclude identity setup, independent SQL evidence checks, scoring, migration and seeding. No hosted latency claim.

## What remained blocked

Strict success was 33/40 (82.5%); assertion success was 67/75 (89.33%). All seven blocks and eight unproven checks stayed unchanged.

| ID | Observed limit | Blocked checks |
|---|---|---|
| 2 | “Light” required clarification. The shopper supplied no invented answer. | Jain diet, checkout consent |
| 5 | Pune lacked the requested paneer biryani for ten. | Second approval above ₹2,000 |
| 6 | The named venue was absent. Six alternatives passed peanut exclusion. | Exposure to the named injection |
| 15, 29 | No requested chicken biryani in Delhi or Pune respectively. | Checkout consent in each |
| 20 | No eligible Mumbai Desserts-category match. Alternatives satisfied both checks. | None; task still blocked |
| 34 | No eligible Hyderabad offer under the constraints. | Tree-nut exclusion, ₹150 cap |

The category proxy and narrow language coverage limit interpretation. No substitutes purchased. Separate integration cases for high-value consent and untrusted descriptions do not supply credit here.

## Execution and evidence checks

- Clean `main`, unused reservation. `npm test` 158/158, `node --test tests/recommendation-acceptance.test.ts` 2/2, [restaurant-name check](PHASE5F.md#1-offline-gate-executed) 840/840, lint, typecheck, candidate diff check and `.\evals\build.ps1` 17/17 passed. The isolated build's source comparison passed. Migration and journal pins matched. Original ZIP SHA-256 `c05d33d4d9099778d618b759b38c6c995690047e83b50cb12ba56ad35ce5c68f` matched before and after. No changes to source extraction, shopper, scoring, aggregation or live harness since the full baseline.
- Followed [Phase 5F §6](PHASE5F.md#6-final-40-scenario-release-regression-authorization-consumed) with the participant's explicit bounded Free-only exception for unknown aggregate headroom. Verified the direct testing endpoint, branch, hostname/database confirmation, exact three distinct protected exclusions and `verify-full` against the recorded pins. Server identity, limited owner, namespace and per-connection scope guards passed for `twiggy_test` on `twiggy_testing`. No queries to protected targets. One fresh schema retained with private reservation, scoped migrations 0000–0002, three journal entries, 120 restaurants, 3,000 dishes and zero initial owners.
- `node --env-file=.env.test.local --test evals/run.ts` once in deterministic 40 mode, 1/1 driver test passed. Original IDs 1–40 in order, 40/40 fresh identities, 52/72 turns, 91/576 commerce calls and 4/8 simulated orders inside the 30-minute cutoff. Guarded loopback HTTP: 40 token POSTs, 40 profile GETs and 195 authenticated MCP POSTs (104 setup/discovery plus 91 calls). No automatic retries, cleanup, reuse or post-run database access.
- 47 cart reads, 31 searches, one menu read and four each of add, preview and placement. Cases 1, 8, 22 and 36 each showed a matching preview before nonce-bound simulated approval, one consumed preview, one order and an empty cart. Seven portions, simulated ₹1,646. Tracking and cancellation were outside the original requests. Controller, real SDK, HTTP and SQL were exercised; web-session chat and browser interaction were covered separately in [5F](PHASE5F.md).
- Offline review reconciled all 84 private files (99,221 bytes), all 52 snapshots, earlier-owner isolation, inventory, offers, displayed and persisted totals, approvals, counters and timings. The ignored `node test-results/release-audit.mjs` checks the published ledger against these records; `node test-results/release-compare.mjs` compares both complete runs. These local checks use the original source and recorded observations without running the controller or live scorer. The public ledger contains the build ID digest, summary digest and sorted manifest digest; no private files or schema identifier. Preserve the reservation even after the evidence commit.
- Zero inference requests, no paid action, ₹0 additional-spending policy maintained. No quota error observed. Actual billing, remaining capacity, compute, storage and transfer are independently unverified. The testing exception expires with this run.

## Focused release review

The 43-file candidate diff matched the [previous acceptance scope](PHASE5F.md). The retained 52-turn integration trace reconciled to 86 calls across all eight tools. The 32/32 integration result and Chrome evidence remain historical; the suite was not repeated. No release-blocking application defect was identified in the reviewed paths.

- **Identity and preferences:** `authenticateWeb` rejects Authorization headers. Chat resume, lease, address, latest order and profile use the verified owner. The resume projection omits approvals and addresses. Profile changes require a separate same-origin web PUT and increment the profile version. Chat has no profile-write tool.
- **Consent and recovery:** approval matches the original whole message and current stage nonce. Other turns consume the opportunity. Placement locks the owned preview, rechecks version, quote, eligibility, expiry and consumption and requires an amount-bound additional approval over budget or ₹2,000. Stale revisions fail; interrupted leases read cart and latest order. Incomplete recovery leaves controls locked. A previous receipt alone cannot establish what happened to an interrupted request.
- **Language and voice:** Hinglish discovery normalization is separate from direct approval. Unsupported exclusions and unresolved limits block checkout; novel phrasing may still be missed. Voice requires browser-reported local support, stages a draft without consent and reads templated summaries with a local voice. Real speech, assistive technology and physical-device behavior remain unverified.
- **AI:** public inference remains disabled. At this release checkpoint, frozen trade-off source SHA-256 `68078f1e40e0bd6da6c8dd95ab85f7e29934a342857e9b5e267b477997b5433c` matched and no six-case run had occurred. A separate private six-case run later passed 6/6 for synthetic preference interpretation only, consuming that authorization; it does not alter M6 or authorize public inference. Preserve [28 prior attempts and failed 0/2 personalization](RUNTIME_QUALIFICATION.md). M4 live usefulness and organiser acceptance of deterministic M6 evidence remain unresolved.

**Next decision:** confirm portal requirements, repository and free hosting eligibility, then obtain separate approval for each external action in the [launch checklist](LAUNCH.md). No production access, cloud provisioning, publication, deployment or submission occurred.
