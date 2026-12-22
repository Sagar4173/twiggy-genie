# Engineering decision log

| Decision | Rationale | Status |
|---|---|---|
| Single Next.js app + Neon | One app, shared services and a transactional database | Selected starting point, deployment unverified |
| Real remote MCP client for Genie | Required architecture | Planned |
| City-centre ETA fallback | Eval profile lacks address coordinates | Proposed; document constants |
| is_open as primary simulated availability | README explicit, opening hours all closed at 09:00 | Pending clarification |
| Explicit request budget enforced until changed | Prevent silent overrun | Pending clarification |
| Free model adapter | No paid API, measured provider selection | Pending benchmark |
| Atomic single-use preview | Prevent unauthorized / duplicate orders | Planned |
| Raw restaurant description excluded from model | Untrusted data, protects agent context | Planned |

Append date, decision, considered alternatives, test evidence, relevant commit and known limitations. Keep a separate failure-and-fix entry for each real evaluation failure.

## 22 Dec — implementation choice
Start with Next.js and TypeScript, PostgreSQL, Drizzle, Zod and the official MCP SDK. Use a maintained authentication library verified for the chosen session strategy. One application keeps UI and endpoint schemas together. A separate React and FastAPI deployment adds a second build and cross-service credentials without a Python-specific need. A local SQLite file cannot provide the intended shared durable state on the proposed serverless host.
Verify transactions with the actual driver and remote Streamable HTTP on the proposed free host early. If transport fails, first test a single Node server on an eligible free host, retaining services and schemas. Free hosting, model quotas and production availability remain unverified. Twiggy Genie is a working name and has no effect on the grader contract.

### 22 Dec — Phase 1 preflight (uncommitted)

- The available brief is `COMPETITION.md` plus the ZIP README. Portal screenshots aren't in the tree. Actual `spice_level` includes 0 despite the stated 1–5. Preserve 0–5; identify by ID even where names collide. The token contract requires budget even though some M6 fixtures omit it; a future runner must supply the documented default. Keep unfamiliar allergy labels. Six catalogue cities have a meaningful simulator location; reject other cities pending organiser clarification.
- Keep one Node App Router app. Registry peer check: Next 16.5.3 + React 19.3.1, TypeScript 6.0.3 because eslint-config-next requires <6.1, Node 26 locally and [on Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). [Official MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk) v1.32.3 declares Zod 4 support; Web Standard stateless Streamable HTTP fits route handlers conceptually. Verify the chosen release with a real client in Phase 3. No MCP or model packages needed here.
- [Drizzle transactions](https://orm.drizzle.team/docs/transactions) with node-postgres allow multi-statement rollback and future row locks. Prefer a small pool over HTTP-only queries. Use a direct connection for migrations and [pooled runtime connections](https://neon.com/docs/connect/connection-pooling). Real disposable PostgreSQL for tests avoids production migrations and SQLite dialect differences.
- Use [iron-session](https://github.com/vvo/iron-session) to seal a random web session handle, and Node scrypt for passwords. Store digests for session revocation and separate bearer access. A purely stateless cookie would allow replay after logout; an external identity provider would add account setup and callback configuration. No OAuth requirement. Deny cookie writes from foreign origins.
- [Vercel Hobby](https://vercel.com/docs/plans/hobby) lists 4 active CPU hours and 1M function invocations; [Neon Free](https://neon.com/docs/introduction/plans) lists 100 CU-hours/project and sleeps after 5 idle minutes. Check account eligibility, cold starts, limits, connection counts and remote transport before relying on them. No paid fallback. Free service through January is unproven.

### 22 Dec — implementation evidence

- Migrations generated from `lib/db/schema.ts`; seed uses the existing Python standard library to read only two ZIP entries after SHA-256 verification. Zod checks the entire input, then a transaction upserts by original ID. Reject extra rows and roll back instead of deleting data. No ZIP extraction directory or third-party ZIP parser. All 430 dishes at spice 0 preserved.
- On disposable local PostgreSQL, reapplying the migration and reloading the catalogue both passed, including restoring a deliberately altered price and comparing every field. An invalid restaurant reference produced SQLSTATE 23503. A forced access-token insert failure returned 503 and left user/profile counts unchanged. This proves rollback with this driver locally; hosted pooling remains untested.
- Passwords use versioned scrypt (N=32768, r=8, p=3, random 16-byte salt, 64-byte output). Opaque 256-bit credentials allow inexpensive SHA-256 lookup and immediate DB revocation on logout. Evaluators have no web credentials. TTLs: evaluator 1 h, web 24 h. Twice the same valid profile produces independent UUIDs. An early test found iron-session accepts text appended to its inert version suffix. Validate the outer format and test both malformed metadata and invalid sealed content. Revisit the format on library upgrades.
- Money is positive to two decimals, limited by signed integer paise. Address text is saved separately from approximate city coordinates (see `lib/profile.ts`); no geocoding or real delivery. Unknown allergies are retained. No allergy compatibility decision is implemented in Phase 1. Exact token TTL, city handling beyond the six cities and budget bounds are local policies.
- Cap issuance in PostgreSQL per shared one-minute window: eval 120, signup 30, login 60. This works across function instances without trusting client IP headers. One abusive client can exhaust a shared bucket. Before public exposure review trusted ingress throttling, cleanup of expired accounts/tokens, observability and quota sizing. Do not delete historical orders via an automatic cleanup job.
- npm initially flagged the legacy esbuild nested under drizzle-kit. Override only `@esbuild-kit/core-utils` to use the kit's own esbuild 0.25.12. Clean npm ci, migration generation and audit succeeded. ESLint 9 is deprecated but the React/import/accessibility plugins here exclude 10; revisit when peers change. The development-only embedded PostgreSQL wrapper has a beta tag; tests use a new loopback cluster with a generated password each run.

### 22 Dec — cloud-only correction (supersedes the local database setup)

- The participant requires cloud-only PostgreSQL to conserve laptop RAM and storage. Removed the embedded engine dependency and local cluster/demo harness. Kept the pg client, Drizzle, SQL migration and validated seed. No new dependencies. Earlier local results are historical.
- Use standard Neon AWS/Azure hosts, certificate verification, pooled runtime connections and separate direct maintenance credentials. Require stage-specific database names, a checked direct/pooled pair and independent write confirmation. No migrations or seed during install, build or deployment. Vercel preview may use its generated HTTPS origin; production requires an explicit canonical origin.
- Historical choice (superseded below): a new database per run avoided relocating migrations with explicit `public` references. The manual database creation required for every run proved impractical.
- Verified offline rejection of ambiguous credentials, malformed targets, privileged identities and Vercel scope conflicts. Actual Neon permissions, transactions, cold starts, browser and remote deployment remain unverified. See [Neon roles](https://neon.com/docs/manage/roles), [Neon pooling](https://neon.com/docs/connect/connection-pooling), [pg TLS](https://node-postgres.com/features/ssl) and [Vercel environments](https://vercel.com/docs/environment-variables/system-environment-variables).

### 22 Dec — reusable `twiggy_testing`, single-use schemas

**Acceptance evidence:** Two simultaneous combined runs and two standalone invocations passed on 22 Dec. [Observed results](TEST_PLAN.md) support retaining the existing per-connection schema checks and single-use journal design. Cleanup releases clients, servers and temporary files and removes the test's injected constraint. Completed schemas remain for inspection. Destructive maintenance still requires independent authorization for each reviewed target. Keep concurrent verification bounded to two invocations on the current setup.

**Decision:** keep the existing database on the testing branch. Claim an unpredictable schema atomically for each invocation. Scope each physical connection, test journal, foreign key, enum, fixture and browser session to the same run. Use separate screenshot paths. No database creation, cleanup key or automated deletion. See [architecture](../ARCHITECTURE.md).

| Alternative | Assessment |
|---|---|
| Roll back a transaction after the suite | Useful for one-client service tests. The HTTP servers and browser workflow open other connections, commit independent transactions and verify persistence after reload. An outer transaction cannot isolate those effects. |
| Shared tables with run IDs or selective deletes | Requires changes to production keys, global counters and every ownership query. The test that intentionally adds a failing constraint would still affect other runs. Interrupted cleanup leaves shared state. |
| Separate database per run | Strong boundary but requires manual provisioning or extra credentials. The limited role must keep `NOCREATEDB`. |
| Single-use schemas in the testing database | Supports concurrent runs and the original assertions. Requires checked migration relocation, controlled search paths and separately approved retention management. |

The target pin combines a confirmed direct host, three excluded endpoint IDs, the testing branch ID and server identity. [Neon's compute configuration](https://github.com/neondatabase/neon/blob/main/compute_tools/src/config.rs) sets the branch and endpoint fields when available. Fail closed if either is absent or inconsistent. The [pg pool setup hook](https://node-postgres.com/apis/pool) verifies each new client. A schema isolates trusted harness operations; database ownership still permits intentionally qualified access outside it. Keep the role restricted to this branch.

Review future migrations before allowing them in live tests. The application migration is unchanged; only a temporary reviewed copy has its five explicit `public` qualifiers redirected. An unknown SQL hash or migration journal stops the test migration. Retained schemas consume free storage. Reassess retention before quota pressure; any destructive action needs a separate review and exact target approval.
