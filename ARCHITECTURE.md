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

All handlers run inside the Next.js Node application. `lib/db/client.ts` lazily creates a bounded pool. Builds need no database. CLI migrations have a separate direct URL. `lib/db/schema.ts` includes six foundation tables from `migrations/0000_foundation.sql` and five commerce tables.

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
4. `tests/migration.ts` pins normalized hashes of both reviewed SQL files and the ordered journal. Private temporary copies target the run schema for both enums and all eleven foreign keys. Drizzle stores `__drizzle_migrations` there too. Only temporary local SQL files are removed. Review any new migration before updating the allowlist.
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

## Phase 2: shared commerce services

```mermaid
flowchart LR
    C[Session or evaluator bearer] --> H[app/api/commerce: authenticate]
    H --> S[service.ts: strict inputs]
    S --> D[catalogue.ts: city and filters]
    S --> X[checkout.ts: profile lock and quote]
    S --> R[orders.ts: tracking and cancellation]
    D --> P[policy.ts]
    X --> P
    R --> P
    D --> DB[(Neon)]
    X --> DB
    R --> DB
```

`0001_commerce.sql` adds:

| Table | Invariant |
|---|---|
| carts | Profile ID as primary and foreign key. Version stays monotonic across emptying. JSONB contains bounded request limits, validated on read. |
| cart_items | Composite owner/dish primary key, FKs to cart and original dish, quantity 1–99. |
| order_previews | Random UUID, owner, cart/profile versions, address, total, quote fingerprint, expiry, optional second challenge and consumption timestamp. |
| orders | UUID, unique confirmation, composite FK to the matching **owner and preview**, restaurant FK, address, total, prep, ETA and timestamps. Owner/time index. |
| order_items | Order/dish primary key with FKs, positive unit price, name and bounded quantity snapshot. Later catalogue edits cannot rewrite receipts. |

### Follow a request

1. `app/api/commerce/http.ts` reuses Phase 1 authentication, JSON size checks, no-store responses and sanitized failures. Authorization selects bearer validation exclusively. Without it a POST needs trusted Origin and a valid web session. `lib/commerce/service.ts` receives the resolved owner separately and parses each operation through `input.ts`. No client-chosen owner or address.
2. `catalogue.ts` joins only the profile's city (up to 500 dishes), selects structured fields, applies profile, cart and query restrictions and orders restaurants by rating, fastest eligible ETA and original ID. Same-name dishes stay separate. Unknown restaurant or other city gives 404. A search miss yields no results. No description is projected.
3. `checkout.ts` locks the owner's profile before reading any cart data. This also serializes the first add, when no cart exists, and profile updates. `editLines` computes candidate quantities in memory. `quote` locks the selected dishes and restaurants FOR SHARE in dish-ID order, then checks the whole candidate including city, availability, single restaurant, diet, listed allergens, budget and ETA. A failed swap leaves the old lines intact. A successful edit writes cart metadata and lines atomically. GET returns the current quote and any safety block.
4. Preview repeats the quote. `withLimits` preserves valid new cart or preview restrictions on a domain rejection: commit the stricter metadata and version with the original lines, then report the rejection. This invalidates older approvals. Invalid payloads, version conflicts and database errors cannot commit that change. The five-minute confirmation binds the owner and versions, address, paise total and a digest of ordered item data, row revisions, constraints, coordinates, budget and ETA. PostgreSQL `xmin` is used only for short-lived change detection, including a price edited and restored. A conservative invalidation requires a fresh preview. Stored addresses stay server-side.
5. Placement locks profile then owned preview, checks versions and recomputes the quote with catalogue locks. The first explicit approval above a threshold returns a fresh UUID challenge. A second call must echo it and the exact total. Expiry is checked using the DB clock at the conditional update. A single transaction consumes the preview, inserts order and item snapshots and empties and versions the cart. Throwing rolls all of it back. A competing request sees consumed or stale state. Unique confirmation protects against duplicate inserts even if application logic regresses.
6. `orders.ts` joins through the authenticated order for tracking. Cancellation locks the owned order then conditionally stamps it before preparation. `policy.ts` derives timeline and remaining ETA from persisted timestamps. Restart requires no replay worker. A lost placement response can be ambiguous: a replay gives `CONFIRMATION_USED`; there is no automatic retry or history UI.

## Phase 3: one authenticated MCP endpoint

```mermaid
flowchart LR
    X[External MCP client] -->|profile| T[POST /api/eval/token]
    T -->|fresh bearer| X
    X -->|each POST| M[app/mcp/route.ts]
    M --> A[Origin, evaluator identity and quota]
    A --> H[lib/mcp/http.ts: bounded request and SDK]
    H --> L[lib/mcp/tools.ts: discovery and dispatch]
    L --> S[lib/commerce/service.ts]
    R[Commerce REST] --> S
    S --> DB[(Neon)]
    L --> V[lib/mcp/outputs.ts: strict projection check]
    V --> X
```

1. The Node route checks the configured Origin when present, accepts no query parameters and resolves only an active evaluator bearer. The existing `request_limits` table now also holds `mcp:<verified owner UUID>` counters. No schema change. Neither credentials nor token digests enter the tool arguments.
2. `lib/auth/requests.ts` counts actual bytes before UTF-8 decoding. `lib/mcp/http.ts` admits one SDK-recognized request or notification at a time. `createMcpHandler` handles version negotiation, headers and JSON/SSE framing. Its factory captures only the authenticated owner for this exchange. No durable SDK object holds a customer identity; separate workers can handle every POST.
3. `lib/mcp/tools.ts` builds the catalogue once from strict commerce inputs in JSON Schema input mode (before defaults and allergen transformations). Object roots preserve the five cart variants and two checkout results via `anyOf`. The official `Server` validates protocol parameters. Only own keys of the eight-tool registry dispatch. Each operation parses untrusted arguments in the same `service.ts` used by REST.
4. `lib/mcp/outputs.ts` checks returned fields before exposing JSON. Catalogue descriptions, addresses, internal versions of catalogue rows and authentication data are excluded. `CommerceError` codes are returned as tool errors; unexpected failures get an opaque `SERVICE_UNAVAILABLE`. A failure while returning a committed mutation can still leave its outcome uncertain. Never assume that repeating it is safe.

See the [decision log](docs/DECISIONS.md), [client example](README.md#external-mcp-client) and [future agent architecture](docs/ARCHITECTURE.md).
