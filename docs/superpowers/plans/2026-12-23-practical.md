# Phase 4 practical completion implementation plan

**Goal:** Improve discovery, demonstrate a consequential comparison decision offline and prepare end-to-end measurement.

**Architecture:** Use the existing controller, actual signed-in chat boundary and authenticated MCP tools. Isolate historical extraction tests from the application matcher. Keep validation and consent in code.

**Tech stack:** Existing TypeScript, Node tests, audited private ZIP reader and isolated cloud harness. No new dependencies.

## Global constraints

Base `5eb3de5`, preserve the dirty tree and closed campaigns. ₹0, no live inference, database, migration, official execution, publication or commit. Public inference stays disabled.

- [x] Test ambiguity, duplicate labels, limit persistence and unavailable cuisines in `tests/practical.test.ts`. Add literal-first matching and explicit alternatives in `lib/agent/policy.ts` and `controller.ts`. Keep unknown residue blocked.
- [x] Prove a mock comparison changes the next selected ID, rejects unverified claims and never issues writes. Connect the bounded comparison to `app/api/chat/route.ts` with no active provider.
- [x] Test independent scoring and scripted follow-ups against invented results in `tests/evaluation.test.ts`. Prepare the guarded driver in `evals/` for verified ZIP inputs, real controller/MCP and per-turn owner state. No `expect` data to the agent.
- [x] Record the rubric, readiness, walkthrough and remaining release gates. Check targeted tests, `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` and diff hygiene. Live results stay unverified.
