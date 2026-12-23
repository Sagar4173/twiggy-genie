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

Original handoff from Phase 2. [Development](FEATURE_STATUS.md#phase-2-operational-checkpoint) has both migrations and the verified catalogue. Leave maintenance disabled. Keep live tests on separately authorized, fresh testing schemas.

- `lib/auth/identity.ts` resolves the bearer identity; `lib/commerce/service.ts` exposes all eight operations using `lib/commerce/input.ts`. Use this boundary for `/mcp`. Keep owner selection out of tool inputs and catalogue descriptions out of results.
- Check SDK compatibility and actual evaluator schemas before freezing transport fields. Confirm the extra approval flow with a real client. `confirmed:true` is an external client's assertion; genuine Genie message/UI consent belongs to Phase 4.
- Regression references: `tests/commerce-live.ts` for ownership, tighter limits after rejection, replay and concurrency; `tests/commerce.test.ts` for policy boundaries. Preserve the migration allowlist and single-use schema checks. Review commerce throttling before public access.
- Deployment and publication require separate authorization.

#### Phase 4 handoff

- Start from the [MCP client example](../README.md#external-mcp-client), [tests](TEST_PLAN.md#phase-3-verification) and [security boundary](SECURITY.md#mcp-trust-boundary). `@modelcontextprotocol/client` is currently a dev dependency. Promote the pinned version when the deployed application needs it. Keep the endpoint fixed by trusted configuration and disable redirects.
- Use `Client` and `StreamableHTTPClientTransport` with `/mcp`. Discover via `listTools`, invoke `callTool({ name, arguments })`, check `isError` and validate `structuredContent`. Keep `lib/commerce/service.ts` behind the tools. Treat catalogue text as data. Repeat hard limits on edits and preview; discovery filters alone do not persist. The service enforces diet, Jain, allergy, availability, city, budget and ownership on the server.
- Design a server-only delegation path for an existing signed-in web owner. The current evaluator-only bearer creates an unrelated owner. Ensure expiry, logout revocation and cross-user denial. No cookie fallback, raw credentials in prompts or caller-supplied user IDs.
- `preview_order` issues a five-minute, single-use ID bound to owner, cart, profile and quote. Show the items and total. Only the trusted controller may send `confirmed:true` after a genuine matching message or UI action. Above ₹2,000 or the saved budget, `ADDITIONAL_CONFIRMATION_REQUIRED` means no order yet. Ask again and bind a distinct approval to the challenge and exact total. Discard consent on edits, rejection or expiry. Never let the model authorize placement or blindly retry uncertain mutations.
- Require same-owner cart parity across REST and MCP, real tool calls, no order before consent and separate evidence for the high-value case. Hosted MCP, provider trials, UI ordering and M6 remain separate gates.

### Phase 4
Build Genie chat with real MCP, structured context, visible cart, trace and server-managed approvals. Validate a bounded comparison decision; the extraction and provider search is closed.

#### Phase 4 verification checkpoint

- See [implementation](../ARCHITECTURE.md#phase-4-one-bounded-chat-turn), [verification](TEST_PLAN.md#phase-4-verification) and [status](FEATURE_STATUS.md). Development migration `0002_genie` and the [bounded smoke test](PHASE4_HANDOFF.md#development-evidence) passed without re-seeding.
- Three extraction campaigns and the [final hybrid screen](RUNTIME_QUALIFICATION.md) are closed. The raw gate failed. Keep public inference off. No held-out dispatch, live model/MCP stage or open-ended retests.
- The [coverage matrix](AGENT_COVERAGE.md) is an inventory. The [M6 runner](TEST_PLAN.md#official-eval-runner-specification) is prepared; no M6 campaign yet.

#### Phase 4 closure

**23 Dec update:** Steps 1–2 below are historical. [The private run failed](RUNTIME_QUALIFICATION.md); unused calls expired. Leave those criteria and results intact. No further qualification or tuning. See [engineering evidence](TEST_PLAN.md#phase-4-engineering-acceptance) and [separately authorized operations](PHASE4_HANDOFF.md). For Phase 5, prioritize the evaluation scope decision and core ordering UX before optional features. Keep inference off.

##### Original sequence

All live steps require fresh explicit authorization. Keep public inference off throughout. No prior campaign slots carry over.

1. **Time-box runtime to 45 minutes and four real calls total** on the existing Groq route only. Before starting, verify unfunded Free, no spillover/upgrades, ZDR, data rights, available quota and single-use reservation. Stop on uncertainty, unsafe output, service/quota failure or timeout. No retry, tuning or provider search. Use two calls on independent synthetic lists: an English sharing preference and a Hinglish travel preference. Predeclare useful trade-offs; compare with the same local shortlist, verify facts and capture usage and timing. Require both decisions valid and useful, at least one genuinely better top choice and no safety regression. Failure leaves M4 open.
2. **Within that same cap**, separately authorize isolated testing and review an ephemeral loopback-only adapter injection. No request switch. Use at most two more calls in real signed-in chat → SDK → MCP workflows. Recheck an occasion follow-up, explicit edit, preview, approve, track and cancel; separately check unsafe food refusal and a feasible high-value cart with zero orders until the second approval. Inspect owner state, traces and what changed vs local. These two workflows must demonstrate useful live decisions. Keep deterministic commands free of inference.
3. **Isolated regression:** rebuild and authorize `npm run test:cloud` with inference off. Fresh `twiggy_testing` schema, scoped journal, reviewed migrations, seed, all eight tools, browser, cross-owner and concurrency checks. Retain schemas. Recheck the release diff, mocks, privacy, quota enforcement and rollback plan.
4. **Development only, separate approval:** compare both development endpoints, owner, branch, DB, TLS, existing journal hashes 0000–0001, tables and catalogue against the prior checkpoint using read-only preflight. Review `0002_genie` and its hash. Stop on drift. Pin the direct hostname/database, use child-only `DB_WRITE_CONFIRM` for one migration invocation, clear it and verify refusal afterward. No seed. Verify three journal entries, 12 tables, conversations PK/FK/unique delegation and unchanged 120/3,000 catalogue on both connections.
5. **Authorized development smoke:** test a fresh simulator owner, sign-in, search, preference follow-up, edit, review, both approval paths, receipt, track and cancellation; reload, logout and second-owner isolation. Record gaps, remove no data. Review files and AI log with the participant; commit Phase 4 only on instruction.
6. **Phase 5:** separately authorize M6 on the reviewed commit and new testing schema. Report genuine metrics, inspect one failure and rerun after a real fix. Prioritize UI work from observed friction: compare options, clarify unavailable requests, keep totals/approval stage visible, then keyboard and mobile checks. Public inference requires separate privacy, licensing, deployment and sustainable rate/token controls.

### Phase 5
Run actual end-to-end evals for all 40 official cases with independent state and transcript checks; publish genuine usage, task success, failures, violations, latency and calls. Test independent valid high-value and injection cases, fix real failures and rerun. Add previous-order memory (always revalidate) and live order progress via SSE with reconnect/fallback.

### Phase 6
Only after critical tests pass, deliver Hinglish, time-of-day recommendations, then voice input/output with text fallback; weather/group ordering only if remaining time supports full live testing. Polish primary flow. Update README and architecture, include test login, exact client setup and feature status.

### Phase 7
Run final regression and live smoke tests. Verify no secrets or sensitive traces, public repo and link in incognito, uptime and quotas, required docs and honest metrics. Practice walkthrough with real code. Prepare 3-line description reflecting what actually shipped. Participant submits.

## Execution boundaries
Use docs/DESIGN.md for the product direction. The dates are targets. On 23 Dec test the transport and bearer login with one tool before completing the remaining seven. Run a small agent eval on 24 Dec. Cut optional voice and group ordering first if late. Preserve core coverage and walkthrough practice. Target submission by 6 PM IST on 27 Dec. The official cutoff is 11:59 PM IST.
