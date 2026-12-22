# Architecture

## Phase 1: local or Vercel application, cloud-only database

```mermaid
flowchart LR
    B[Browser] -->|same-origin JSON| W[Signup / login / logout]
    E[Evaluator] -->|profile JSON| T[POST /api/eval/token]
    W --> A[Validation and identity service]
    T --> A
    B -->|sealed cookie| P[GET or PUT /api/profile]
    E -->|bearer, GET only| P
    P --> A
    A --> D[(Neon PostgreSQL via Drizzle and pg)]
    Z[Private ZIP] --> S[Digest check and validated seed]
    S --> D
```

All handlers run inside the Next.js Node application. `lib/db/client.ts` lazily creates a bounded pool. Builds need no database. CLI migrations have a separate direct URL. `lib/db/schema.ts` defines six tables; `migrations/0000_foundation.sql` is the initial reviewed migration.

| Table | Invariant |
|---|---|
| users | UUID primary key. Normalized unique web email and scrypt hash; evaluator rows require both to be null. No role grants. |
| profiles | One per owner via PK/FK, version incremented on each save, integer paise, diet enum, text array of allergies and address plus approximate coordinates. |
| access_tokens | SHA-256 digest as primary key, owner FK, creation, expiry and revocation. Web and evaluator credentials resolve only for their respective account kind. |
| request_limits | One counter per issuance route with atomic conditional updates, shared across instances. |
| restaurants | Original text ID, structured availability and location, raw untrusted description, city/cuisine/open index. |
| dishes | Original text ID, restaurant FK, original food attributes, integer paise and restaurant/price index. |

## Environment boundaries

`lib/db/neon.ts` validates host, TLS settings and stage before creating pg options. Development, preview and production have separate named databases and pooled URLs. On Vercel the scope must agree with `VERCEL_ENV`. Manual migrations and ZIP imports use a confirmed direct endpoint paired with that environment's pooled URL; the CLI refuses Vercel and test environments.

### Reusable Neon testing database

1. `lib/db/neon.ts` requires the testing branch ID, independent direct host/database confirmation, and exclusions for all three protected endpoints. The only accepted test database is `twiggy_testing`. The regular maintenance CLI refuses test targets. Tests use direct connections for session-level schema selection.
2. `tests/cloud.ts` creates a private 256-bit run value. `lib/db/test-run.ts` derives a schema identifier using 128 bits of its SHA-256 digest. The bootstrap client checks the server's `neon.endpoint_id`, `neon.branch_id`, database, login, current role, ownership, privilege flags, role grants and absence of public application state. Missing metadata blocks the run. Plain `CREATE SCHEMA` claims the name atomically. A collision fails; no prior schema is reused.
3. The harness and each loopback Next.js process use the same run value. The asynchronous pg pool `onConnect` hook repeats the identity checks on every new physical connection, sets `search_path` to the validated run schema alone and checks the effective schema and owner. There is no `public` fallback. Normal connection variables are blanked in the child. No caller supplies a schema name.
4. `tests/migration.ts` checks the normalized hash of the reviewed SQL and the one-entry journal. A private temporary copy targets the run schema for both enums and all three foreign keys. Drizzle stores `__drizzle_migrations` there too. Only temporary local SQL files are removed. Normal migrations, schema definitions and seed logic are unchanged. Review any new migration before updating the allowlist.
5. Integration and Chrome tests share a schema within a combined run. Concurrent invocations use separate schemas and screenshot directories. Each may commit real transactions, change its own catalogue rows and test constraint failures. No routine drops, truncates or resets a database or run schema. Partial and completed schemas remain for inspection until separately authorized maintenance.

This prevents accidental cross-run interference in the reviewed code. A shared database owner could still issue deliberately schema-qualified SQL. Keep the credentials confined to trusted tests and isolated from other branches. See [setup](README.md) and [deployment scopes](docs/DEPLOYMENT.md).

## Walk through a token request

1. Start at `app/api/eval/token/route.ts`. The wrapper in `lib/auth/http.ts` caps streamed JSON at 8 KiB, rejects query parameters and checks the shared issuance limit. Requests here need no cookies or browser Origin. Web writes require the configured Origin.
2. In `lib/auth/validation.ts`, `evalProfile` rejects extra fields, canonicalizes the city and allergy labels and converts exact rupee amounts to paise. ₹199.99 becomes 19,999. Delhi resolves to `Delhi city centre`, 28.6139, 77.209. An unsupported allergy such as fish survives validation.
3. `register` in `lib/auth/identity.ts` generates 32 random bytes. A single database transaction writes the evaluator user, profile and token digest. The handler returns the raw value only after commit, with `Cache-Control: private, no-store`. Repeating the payload allocates a fresh UUID. A failed last insert rolls back all three writes. The rate counter is separate so failed attempts still count.
4. Follow `GET /api/profile`. The presence of Authorization selects `authenticateBearer`; invalid headers cannot fall back to a browser cookie. `lookup` matches the digest, expiry, revocation and user kind. `ownProfile` filters by the resulting owner ID and returns only profile fields. Token expiry and revocation are checked at authentication time.
5. Open `tests/integration.test.ts`. Two concurrent identical submissions map to two different UUIDs. A forced database constraint failure demonstrates rollback. Two browser users start with identical preferences; changing A leaves B unchanged. Requests carrying an owner selector fail. A mixed cookie/bearer read returns the evaluator's profile; mixed writes fail. Expired, revoked, malformed and logged-out credentials are rejected.

## Browser path

`app/account.tsx` posts `{email,password,profile}` to `/api/auth/signup` or `{email,password}` to `/api/auth/login`. The web profile adds `address` to the evaluator fields. Passwords use asynchronous salted scrypt and constant-time verification. Successful authentication sets an HttpOnly, SameSite=Lax cookie containing an iron-session sealed random handle. Secure is required for HTTPS; HTTP is permitted only on loopback. `PUT /api/profile` is cookie-only. `POST /api/auth/logout` with `{}` revokes the handle and clears the cookie. Replay fails even if a client saved the old cookie.

The [decision log](docs/DECISIONS.md) explains trade-offs and remaining operational risks. [Later architecture](docs/ARCHITECTURE.md) describes proposed commerce, MCP and agent components. No cart, checkout, model or tool path runs in this phase.
