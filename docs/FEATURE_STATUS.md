# Feature status

22 Dec 2026: cloud-only Phase 1. See [setup](../README.md), [audit](DATASET_AUDIT.md) and [decisions](DECISIONS.md).

| Requirement | Status | Evidence |
|---|---|---|
| M1 Authentication and profiles | Phase 1 PASSED | Live Neon registration, login, logout, profile persistence and isolation. Cart and order ownership await Phase 2. |
| Catalogue foundation | PASSED | Development import rechecked; testing schemas verified repeat seed, source equality, invalid FK and price rejection. |
| M2 Commerce API and simulator | Planned | — |
| M3 Real remote MCP | Planned | Evaluator token and reusable bearer validation tested on profile GET only |
| M4 Genie agent | Planned | — |
| M5 Guardrails | Planned | — |
| M6 Evals | Planned | — |
| G1 Streaming and trace | Planned | — |
| G2 Preference memory | Planned | — |
| G3 Live tracking | Planned | — |
| Bonus Hinglish | Planned | — |
| Bonus time/context suggestions | Planned | — |
| Bonus speech input/output | Conditional | — |
| Bonus group ordering | Conditional | — |
| Public repo and deployment | UNVERIFIED | No publication, account change or deployment performed |

### 22 Dec 2026 — Phase 1 acceptance

**PASSED for the Phase 1 contract in START_HERE.md.** Production build served on loopback with real Neon testing sessions. No deployment, competition score or later-phase acceptance implied.

| Gate | Observed evidence |
|---|---|
| Dataset and dependencies | Parsed `python scripts/audit_dataset.py` matched recorded JSON. `npm ls --depth=0` passed; all 16 direct versions matched manifest, lockfile and install. `npm audit`: zero findings. |
| Quality | `npm test` 21/21; `npm run lint`, `npm run typecheck`, `npm run build` passed. Next.js 16.5.3 generated 8/8 static pages during build. |
| Testing safety | Certificate-verified direct TLS 1.3, pinned server branch and endpoint, exact database and restricted owner login, protected endpoint exclusions, clean public state, no prior runs. Preflight rolled back. |
| Live checks | `npm run test:integration` 7/7; two simultaneous `npm run test:cloud` executions 8/8 each; `npm run test:browser` 1/1. Eight distinct live cases; 24 executions. Three five-token smoke checks passed. |
| Cleanup | No other testing-role sessions, matching loopback Next servers, temporary SQL folders or injected constraints remained. Four schemas retained under the explicit maintenance policy. See [run evidence](TEST_PLAN.md). |
| Development integrity | Pooled and direct read-only transactions rolled back. Both matched all 31,320 catalogue fields, one original migration row and zero rows across the four other application tables. |
| Secrets | Both private environment files ignored and untracked. No persistent run capability or write confirmation; maintenance refused. No configured database URL, database password or auth secret matched in 11 client static assets. |

No application failures observed. Added coverage for stored password verification, bad credentials, anonymous edits, throttle buckets, database checks, rollback and signed-out reload. **UNVERIFIED:** hosted HTTPS, preview/production, abrupt process termination, full accessibility audit, remote MCP, ordering, Genie and official evaluations.

### 22 Dec — Phase 1 development catalogue import

- **PASSED:** original ZIP checksum, archive integrity and complete offline audit matched. Both certificate-verified TLS 1.3 connections matched the development migration checkpoint (endpoint, branch, database OID, owner login, public schema, definitions, relation identities and one journal row). All six application tables were empty before import. No custom catalogue triggers or rules.
- **PASSED:** two authorized `node scripts/database.ts seed` executions on the direct `twiggy_development` connection. After each, independent read-only transactions on both pooled and direct connections matched all 31,320 fields in 120 restaurants and 3,000 dishes. Zero missing or unexpected IDs, orphan dishes or field mismatches. [Source mapping and anomaly checks](DATASET_AUDIT.md).
- **PASSED:** users, profiles, access tokens and request limits stayed empty; journal unchanged. Each seed CLI received a process-scoped confirmation. A fresh process verified empty `DB_WRITE_CONFIRM` and blocked maintenance. `npm test` 21/21, `npm run lint` and `npm run typecheck` passed.
- **UNVERIFIED:** deliberate rollback and invalid FK tests on Neon, live integration and browser workflows. No other branch connections or Phase 2 work.

### 22 Dec — Phase 1 development migration, before seed

- **PASSED (participant dashboard evidence):** development `ep-floral-brook-bikwgvmu`, preview `ep-orange-meadow-biq5a8lx`, production `ep-holy-field-bix9jeoo`, testing `ep-polished-truth-bi0c2sx7`. The testing configuration matched all four IDs offline. This resolves item 8 below. Preview and production connectivity remain **UNVERIFIED**.
- **PASSED:** pooled and direct sessions reported the pinned development endpoint, same branch, `twiggy_development` database OID and configured owner login. Both used certificate-verified TLS 1.3. Read-only preflight found zero non-system relations, public application types or migration/test markers. The initial offline confirmation omitted the `c-5` hostname segment and was safely rejected before connection. Full direct hostname plus `/twiggy_development` passed.
- **PASSED:** `node scripts/database.ts migrate` applied `0000_foundation` via the direct connection. `DB_WRITE_CONFIRM` was scoped to each CLI child. A fresh process confirmed it was empty and `maintenanceConfig` refused writes afterward.
- **PASSED:** compared PostgreSQL catalog definitions with the SQL and application schema: six empty application tables, 43 columns including types, nullability and defaults, two enums, six primary keys, one unique email constraint, six checks, three foreign keys and ten valid, ready indexes including seven backing keys. `drizzle.__drizzle_migrations` had exactly one row matching the SQL SHA-256 and journal timestamp `1797941581094`.
- **PASSED:** second CLI invocation left the catalog fingerprint unchanged (definitions, relation OIDs and file nodes, journal, aggregate application row count and database identity). Pooled and direct reads agreed. Inspection transactions rolled back. `npm test` 21/21; `npm run lint` and `npm run typecheck` passed.
- **UNVERIFIED:** catalogue load, constraint enforcement against inserted rows, live HTTP and browser workflows. No seed, other branch connections, deployment or Phase 2 work.

### 22 Dec — read-only Neon testing preflight

The probe used `testConfig` and the harness's identity SELECT with `pg`. It did not import the write-enabled harness. PostgreSQL 19.0 confirmed a read-only transaction and acknowledged `ROLLBACK`. Development write confirmation remained empty. No schema claims, migrations, seed, cleanup or live test workflows ran.

| Check | Result | Evidence |
|---|---|---|
| 1. Environment file protection | PASSED | `.env.local` and `.env.test.local` exist as regular files, are ignored and have no Git index entries. |
| 2. Existing safety validator | PASSED | Configuration accepted; all server-side identity and occupancy predicates passed. |
| 3. Database | PASSED | `current_database()` matched `twiggy_testing`. |
| 4. Direct TLS | PASSED | Direct host, `verify-full`, authorized TLS 1.3 socket. |
| 5. Role and ownership | PASSED | Session and effective roles both `twiggy_test`; database owner, with schema creation privilege. |
| 6. Admin privileges | PASSED | Superuser, CREATEDB, CREATEROLE, replication and BYPASSRLS all false. No Neon admin membership, explicit role grants or other effective memberships beyond implicit database ownership. INHERIT is enabled but confers no admin membership. |
| 7. Testing endpoint isolation | PASSED against configured targets | Direct hostname/database confirmation and server branch/endpoint pins matched. Testing differed from all three exclusions and the independently checked development configuration. |
| 8. Exclusion list attribution | UNVERIFIED in part | Three distinct, valid direct IDs, all excluding testing. First matched development. Independently compare IDs two and three to the preview and production compute IDs in the Neon console; no separate mapping was available locally. |
| 9. Empty application state | PASSED | Zero non-system tables, sequences, materialized views, domains or enums; no app relations, Drizzle schema/journal, legacy claims or run schemas. |
| 10. Reusable lifecycle | PASSED for policy and offline checks | 12/12 isolation and policy tests passed. Fixed database, exclusive per-run schemas and no automated reset. Repeated and concurrent live writes remain UNVERIFIED. |

No failed checks. No application or validator changes. No development, preview or production database connections during this preflight.

### 22 Dec — reusable Neon test harness

- **PASSED offline:** `npm test` 21/21, `npm run lint`, `npm run typecheck`, `npm run build`. Unconfigured cloud, integration, browser and maintenance entry points rejected before connection. All six existing HTTP/database cases and one browser workflow remain in place.
- **PASSED with synthetic inputs:** `twiggy_testing` accepted only with the test role and required pins; protected targets rejected. Scripted driver responses exercise privilege checks, collisions, reconnects and schema isolation. Temporary SQL inspection verified five relocated references and a private journal without applying migrations.
- **UNVERIFIED live:** testing branch settings, privileges, schema claims, migrations, seed, HTTP/browser behaviour, repeated and simultaneous Neon runs. No live connection or data change during this revision. [Configuration](../README.md) · [Live verification plan](TEST_PLAN.md).

### 22 Dec — Neon development checkpoint, before migrations

- **PASSED:** `pg` 8.23.1 connected to both the Singapore development pooler and direct endpoint. Both reported `twiggy_development`, matching configured current/session roles, PostgreSQL 19.0 and authenticated TLS 1.3. Each transaction confirmed read-only mode and ended with `ROLLBACK`. Neither `drizzle.__drizzle_migrations` nor `public.users` was present. Write confirmation stayed empty.
- **PASSED:** 16/16 direct dependency versions matched the manifest, lockfile and installed packages. No project PostgreSQL binaries or running PostgreSQL processes found after manual cleanup. Offline tests 15/15, lint and typecheck passed; npm audit returned zero findings.
- The old database naming rule rejected `twiggy_testing`. Superseded by the schema isolation revision above. `.env.test.local` was absent at inspection; both secret file paths are ignored and untracked.
- **UNVERIFIED:** migrations, seed, test branch identity and permissions, application workflows on Neon, preview and production. No connection was made to those other branches.

### Cloud-only correction

| Check | Result |
|---|---|
| Parsed dataset audit and private ZIP reader | PASSED: 120 restaurants and 3,000 dishes |
| `npm test` | PASSED: 15/15 offline, including six environment and safety checks |
| Lint, typecheck, build, migration generation consistency | PASSED; no database required |
| `npm audit`, dependency tree, offline lockfile dry run | PASSED: zero audit findings, no engine dependencies |
| Missing-config rejection for CLI and all three cloud test entry points | PASSED without opening connections |
| `npm run test:cloud` | Subsequently verified with the expanded suite; see Phase 1 acceptance above |
| Vercel, production HTTPS and production pooling | UNVERIFIED; no deployment |

### Historical Phase 1 results (retired local harness)

The following commands and results predate the cloud-only change. `npm run demo` was removed. These results do not validate Neon.

| Check | Result | Observed |
|---|---|---|
| `python scripts/audit_dataset.py` and parsed JSON equality | PASSED | Entire object equal, including ZIP SHA-256, 120/3000/40 |
| `npm ci --ignore-scripts --prefer-offline --no-fund`, `npm ls --depth=0`, `npm audit` | PASSED | Clean locked install; audit reported 0 vulnerabilities; dev deprecations documented |
| `npm run db:generate` after initial migration | PASSED | Six tables, no schema changes |
| `npm run lint`, `npm run typecheck`, `npm run build` | PASSED | Zero lint warnings, TypeScript exit 0, production build with root page and five API paths |
| `node --test scripts/check-token.test.mjs` | PASSED | 5/5 fixture tests |
| `npm test` | PASSED | 9/9 including those five fixtures |
| `npm run test:integration` | PASSED | 6/6 real local PostgreSQL + HTTP tests; HTTPS origin simulated to inspect Secure flag |
| `npm run demo` + `node scripts/check-token.mjs <loopback-origin>` | PASSED | 5 distinct token strings, demo exit 0. No MCP assertion. |
| `npm run test:browser` | PASSED | Chrome 1/1, keyboard focus, edit and reload, sign out/in, network failure, 1280 and 375 px; screenshots reviewed |
| Hosted PostgreSQL, remote HTTPS, public availability, MCP, agent and M6 metrics | UNVERIFIED | Outside Phase 1. No official intent run. |

Earlier failures: npm network reset recovered on retry; resolved the transitive esbuild advisory via a scoped override; rejected malformed cookie metadata after a failing test; used the accessible combobox name after Chrome's exact label selector included option text. No scores inferred from local checks.
