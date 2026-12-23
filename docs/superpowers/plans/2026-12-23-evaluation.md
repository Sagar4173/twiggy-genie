# Phase 5A evaluation runner implementation plan

**Goal:** Prepare a reproducible, independently scored run of the supplied requests. Stop after offline verification.

**Architecture:** Keep the existing evaluator identity, production controller, SDK and scoped cloud harness. Separate admission, per-turn observations, independent scoring and redacted evidence. Preserve private comparison requirements.

**Tech stack:** Existing Node/TypeScript, Python ZIP reader, PostgreSQL and Next production build. No dependency or runtime changes.

## Global constraints

₹0 additional spending. No original scenario execution, credentials, inference, database connections, commits or deployment in 5A. Keep original data and historical evidence unchanged.

### 1. Admission and transport

- [x] In `tests/evaluation.test.ts`, require `admission({ ...local, TWIGGY_M6_RUNTIME: "comparison-verified" })` to throw. Test absent, ambiguous and mixed settings, outbound dispatch and authenticated profile denial. Run `node --test tests/evaluation.test.ts` before and after implementation.
- [x] In `evals/admission.ts` and `evals/run.ts`, select a single mode before private configuration, reservation and cloud import. Bind deterministic traffic to the loopback origin and verify the authenticated profile. Refuse credentials, public runtime activation and reused reservations.

### 2. Scoring and evidence

- [x] Use invented records to reproduce false credit for empty evidence, missed inventory, unrequested operations, incorrect quantities and uncertain replies. Require `assess(sample, [], menu).status === "unexecuted"`.
- [x] In `evals/source.*`, `exercise.ts` and `measure.ts`, compare displayed, persisted and source facts; stop before any unsupported approval. Check corresponding owner state, preview and order in the live driver. Keep lifecycle and exposure gaps separate from the 75 original assertions.
- [x] Test interrupted summaries, explicit assertion counts, sanitized reports and repeat refusal offline. Preserve every assigned slot.

### 3. Verification and handoff

- [x] Verify original ZIP inventory only. Run `npm test`, `node --test tests/recommendation-acceptance.test.ts`, `npm run typecheck`, `npm run lint`, `npm run build` in a clean credential-free build directory and `git diff --check`.
- [x] Update `docs/TEST_PLAN.md`, competition interpretation, architecture, status, decision log, README and AI log. Give the exact Phase 5B authorization, execution and retention procedure. Report live checks as unverified.
