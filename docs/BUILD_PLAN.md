# Execution plan (22–27 December)

The target is 100 project points and strong walkthrough performance. Bonus can recover lost core marks. Each day ends with actual test evidence, a review, an honest commit and a brief explanation aloud. Avoid expanding scope if critical gates fail.

| Date | Phase | End-of-day gate |
|---|---|---|
| 22 | Foundation | Fresh repo, minimal app, DB, seed, auth, eval token and local smoke check. Stage deployment when authorized |
| 23 | Commerce + safety | Real filters, ETA, carts, order lifecycle, transactions and tests |
| 23–24 | MCP | All 8 tools, schemas, remote auth/confirmation, live real client check |
| 24–25 | Genie | Real model via MCP, multidialog edits, clarification, explicit consent, chat/cart/trace |
| 25 | Evals and improvement | 40 cases run where feasible, documented failures, fixes, tracking and memory |
| 26 | Bonus and polish | Hinglish, time suggestions, voice if reliable, docs and final live regression |
| 27 | Buffer and submission | Final production checks, interview rehearsal, submit early |

## Phase prompts
Use the first prompt in START_HERE.md for Phase 1. For each following prompt, read AGENTS.md, load relevant skills, inspect existing code, implement only the named phase, test, explain and update decision/evidence logs.

### Phase 2
Implement typed commerce services and REST routes. Filter eligible dishes from seeded data by profile and explicit constraints, use documented Haversine ETA, enforce ownership, restaurant status and price/diet/allergy on every mutation. Implement versioned carts, quantity changes, safe swap, preview, transactional placement, simulator and cancellation. Add tests for cross-user abuse, expiry, stale preview and race conditions. Prove no duplicates.

### Phase 3
Add real remote /mcp Streamable HTTP transport using compatible official SDK and eight exact tools. Provide typed structured outputs, auth and a documented client example. Use shared services. Keep preview and high-value checks server-side. Use Inspector against local and deployed endpoint, record sanitized real traces and errors. Ensure /api/eval/token returns fresh bearer tokens.

#### Phase 3 handoff

Phase 2 operational checkpoint complete; Phase 3 has not started. [Development](FEATURE_STATUS.md#phase-2-operational-checkpoint) has both migrations and the verified catalogue. Leave maintenance disabled. Keep live tests on separately authorized, fresh testing schemas.

- `lib/auth/identity.ts` resolves the bearer identity; `lib/commerce/service.ts` exposes all eight operations using `lib/commerce/input.ts`. Use this boundary for `/mcp`. Keep owner selection out of tool inputs and catalogue descriptions out of results.
- Check SDK compatibility and actual evaluator schemas before freezing transport fields. Confirm the extra approval flow with a real client. `confirmed:true` is an external client's assertion; genuine Genie message/UI consent belongs to Phase 4.
- Regression references: `tests/commerce-live.ts` for ownership, tighter limits after rejection, replay and concurrency; `tests/commerce.test.ts` for policy boundaries. Preserve the migration allowlist and single-use schema checks. Review commerce throttling before public access.
- No remote server, public URL, model integration or official eval results yet. Deployment and publication require separate authorization.

### Phase 4
Benchmark free model candidates with representative tool calls, choose tested primary/backup. Build Genie chat that invokes real MCP and uses server-managed explicit confirmation. Persist structured context and tool trace, handle edits, ambiguity, invalid results and rate limits. Build responsive chat and live cart with accessible states. Tests must show zero orders before user approval.

### Phase 5
Run actual end-to-end evals for all 40 official cases with independent state and transcript checks; publish genuine usage, task success, failures, violations, latency and calls. Test independent valid high-value and injection cases, fix real failures and rerun. Add previous-order memory (always revalidate) and live order progress via SSE with reconnect/fallback.

### Phase 6
Only after critical tests pass, deliver Hinglish, time-of-day recommendations, then voice input/output with text fallback; weather/group ordering only if remaining time supports full live testing. Polish primary flow. Update README and architecture, include test login, exact client setup and feature status.

### Phase 7
Run final regression and live smoke tests. Verify no secrets or sensitive traces, public repo and link in incognito, uptime and quotas, required docs and honest metrics. Practice walkthrough with real code. Prepare 3-line description reflecting what actually shipped. Participant submits.

## Execution boundaries
Use docs/DESIGN.md for the product direction. The dates are targets. On 23 Dec test the transport and bearer login with one tool before completing the remaining seven. Run a small agent eval on 24 Dec. Cut optional voice and group ordering first if late. Preserve core coverage and walkthrough practice. Target submission by 6 PM IST on 27 Dec. The official cutoff is 11:59 PM IST.
