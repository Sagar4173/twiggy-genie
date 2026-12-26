# Architecture

## Design trade-offs

- Both Genie and external clients use the same eight MCP tools. This keeps validation and checkout rules consistent. A chat turn also depends on the host accepting concurrent requests back to its own HTTPS origin.
- The controller selects tools and enforces consent. This makes refusals and approvals reproducible, but unfamiliar phrasing can require clarification. Optional inference can interpret a preference only.
- The simulator derives progress from persisted order timestamps. This avoids a background worker and survives restarts. Shoppers must refresh to see changes; the chat response stream does not push order updates.

## Phase 6A · optional preference assistance

The signed-in Node `/api/chat` route uses [production configuration](lib/agent/production.ts) and `tradeoffAdapter`. Only the separate **Compare once with Groq AI** action sets `aiConsent:true` in the UI. The server requires a prefixed turn without an approval nonce. It binds the interpreter to the validated excerpt and two axes for that revision. No consent carries forward. The controller rechecks prior IDs via MCP, enforces restrictions and skips inference on refusals, stale offers, interrupted turns and absent trade-offs. A strict priority or clarification is the only model contribution. Code computes facts and controls every tool and confirmation.

**[Phase 6G revision](docs/AI_ACTIVATION.md):** a successful chat revision claim excludes duplicate submissions. Even within that claim, the interpreter is single-use before awaiting quota. The adapter checks the exact returned model against the configured and outbound ID before reading the decision. Failure preserves the local result without model attribution. The historical private runner retains its own frozen digest and refuses this revision.

[Shared admission](lib/auth/requests.ts) uses the existing `request_limits` keys, conditional upserts and a single transaction before dispatch. Denial rolls back, and a committed attempt stays charged through failure or restart. Quota, timeout, malformed output or unsupported wording leaves the local answer or clarification available. See [operating limits and rollback](docs/DEPLOYMENT.md#5-optional-production-activation). Public inference remains off.

## Phase 5E Stage E

`lib/agent/hinglish.ts` normalizes discovery phrases for `ground` and recognizes complete cart commands. The controller routes normalized comparison variants locally. Approval reads the original text and session-bound nonce. Neither the frozen interpreter nor the public inference setting changed. The existing owner-scoped profile PUT is the only profile edit path. An explicit delivered-item check submits the exact dish ID to current discovery; the controller filters the returned IDs again. It never copies a purchase, allergen or budget from history.

`app/voice.tsx` checks local browser recognition after a user gesture, requests one final result and limits listening to 15 seconds. Closing invalidates callbacks. No audio recorder, remote fallback or new persistence. Dictated drafts carry no approval nonce. Playback selects local language-matched voices and speaks only templated counts, prices, totals or instructions. Capability detection and permissions are browser-dependent. [Acceptance](docs/PHASE5F.md).

## Phase 5E C–D

`GET /api/chat` with `X-Genie-Workspace: 1` projects owner-scoped filters, holds, review and refresh flags, and eight activity summaries from existing conversation state. Raw exchanges stay in page memory. The projection omits private search text, choices, address, trace, confirmation references and nonces. Recommendations are rechecked through authenticated discovery. The cart hydrates separately. Browser edits and previews include the displayed cart version; the controller checks it against `view_cart` before forwarding the expected version. Checkout still depends on the original lease, nonce and transactional checks.

An interrupted lease replaces the next action with a read of the cart and latest order. Explicit recovery fetches the current revision first. Both consume pending approval and preserve unresolved restrictions. Partial reads leave the UI in recovery. The latest order is evidence for the user to inspect; it cannot establish which turn created it.

## Phase 5E A–B

The [trade-off path](docs/PHASE5E.md) sits after authenticated discovery. It intersects the previous IDs with freshly eligible offers and only considers the preferred budget tier. A private interpreter can suggest one axis or clarification. Code chooses the comparison, calculates differences and records displayed IDs. No model-selected tools or commerce writes. The old comparison schema remains for historical evidence. Both public model factories are closed.

The [two private signed-in workflows](docs/RUNTIME_QUALIFICATION.md#signed-in-model-integration--25-dec-2026) exercised this path with an in-memory test hook, isolated sessions and a real Groq interpreter. The test hook stays out of the Phase 6A production path.

`app/account.tsx` owns the profile dialog. `app/chat.tsx` reads the current cart through the existing authenticated GET on load and after a checkout receipt; ordinary Genie operations continue over the delegated MCP client. `app/order-receipt.tsx` renders confirmed data independently of the latest message. No additional schema, transcript archive or restored consent.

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

All handlers run inside the Next.js Node application. `lib/db/client.ts` lazily creates a bounded pool. Builds need no database. CLI migrations have a separate direct URL. `lib/db/schema.ts` includes six foundation tables, five commerce tables and one conversation table.

| Table | Invariant |
|---|---|
| users | UUID primary key. Normalized unique web email and scrypt hash; evaluator rows require both to be null. No role grants. |
| profiles | One per owner via PK/FK, version incremented on each save, integer paise, diet enum, text array of allergies and address plus approximate coordinates. |
| access_tokens | SHA-256 digest as primary key, owner FK, creation, expiry and revocation. Web and evaluator credentials resolve only for their respective account kind. |
| request_limits | One counter per issuance route with atomic conditional updates, shared across instances. |
| restaurants | Original text ID, structured availability and location, raw untrusted description, city/cuisine/open index. |
| dishes | Original text ID, restaurant FK, original food attributes, integer paise and restaurant/price index. |

## Environment boundaries

`lib/db/neon.ts` validates host, TLS settings and stage before creating pg options. Development, preview and production have separate named databases and pooled URLs. Production requires the exact decoded login `twiggy_runtime`. The participant [verified effective grants and pooled authentication](docs/FEATURE_STATUS.md) separately from URL validation. On Vercel the scope must agree with `VERCEL_ENV`. Manual migrations and ZIP imports use a confirmed direct endpoint paired with that environment's pooled URL; the CLI refuses Vercel and test environments.

### Reusable Neon testing database

1. `lib/db/neon.ts` requires the testing branch ID, independent direct host/database confirmation, and exclusions for all three protected endpoints. The only accepted test database is `twiggy_testing`. The regular maintenance CLI refuses test targets. Tests use direct connections for session-level schema selection.
2. `tests/cloud.ts` creates a private 256-bit run value. `lib/db/test-run.ts` derives a schema identifier using 128 bits of its SHA-256 digest. The bootstrap client checks the server's `neon.endpoint_id`, `neon.branch_id`, database, login, current role, ownership, privilege flags, role grants and absence of public application state. Missing metadata blocks the run. Plain `CREATE SCHEMA` claims the name atomically. A collision fails; no prior schema is reused.
3. The harness and each loopback Next.js process use the same run value. The asynchronous pg pool `onConnect` hook repeats the identity checks on every new physical connection, sets `search_path` to the validated run schema alone and checks the effective schema and owner. There is no `public` fallback. Normal connection variables are blanked in the child. No caller supplies a schema name.
4. `tests/migration.ts` pins normalized hashes of the three reviewed SQL files and the ordered journal. Private temporary copies target the run schema for both enums and all twelve foreign keys. Drizzle stores `__drizzle_migrations` there too. Only temporary local SQL files are removed. Review any new migration before updating the allowlist.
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

See the [decision log](docs/DECISIONS.md), [client example](README.md#external-mcp-client) and [original proposed architecture](docs/ARCHITECTURE.md).

## Phase 4: one bounded chat turn

```mermaid
flowchart LR
    B[Signed-in chat] -->|text, revision, optional action nonce| R[api/chat]
    R -->|claim and finish| S[(conversations)]
    R --> C[Controller and policy]
    C -->|eligible shortlist only, currently off| L[Optional meal comparison]
    L -->|two slots and a reason| C
    C -->|verified choices and explicit actions| K[SDK client]
    K -->|short-lived delegated bearer| M["POST /mcp"]
    M --> D[Shared commerce]
    D --> P[(Neon)]
    R -->|progress and final data| B
```

1. `app/chat.tsx` loads an opaque revision. `app/api/chat/route.ts` accepts only a same-origin web session, `text`, `revision` and optional `nonce`. The browser can send an approval only in the context of the displayed stage. The last six exchanges are held in component memory. Reload drops the presentation and requires another preview.
2. `lib/agent/store.ts` compares the revision and atomically inserts or updates a single row per profile. A 55-second lease keeps another worker from advancing the same conversation. No open database transaction across model or MCP requests. Completion compares the claimed revision again, rotates it and removes the delegate. A worker that dies leaves an expiring lease. The first accepted turn after such a crash checks the cart, discards pending consent and warns the user. No automatic order replay.
3. `controller.ts:runChatTurn` is the application entry. `policy.ts:ground` derives filters locally. `applyRequest` intersects limits with prior state, replaces supported soft preferences, clears stale choices and records unresolved input. A clean “light” request can be clarified as mild spice. Unknown nutrition or allergy coverage cannot be resolved this way. Only the direct command grammar routes cart, tracking, preview and cancellation. Commerce independently intersects profile and cart constraints. The old `plan_meal` path remains for historical tests only.
4. `lib/agent/mcp.ts` connects to the configured application origin, discovers all eight names, validates input and returned `structuredContent`, and records operation, outcome and milliseconds. Every MCP POST resolves the grant and its active parent session. Only the chat server sees the grant. Two owner-scoped metadata reads are outside MCP: the exact preview address and an order ID for latest-order tracking or reconciliation by confirmation. All commerce actions including cancellation go through the real SDK client.
5. `discover` checks eligible city menus (≤20 × 25) or a specific menu. Literal whole phrases win. `uniqueLabel` can reorder identical words with multiplicity or join/split the exact same characters for one complete eligible dish label. Keep every distinct offer ID. Known cuisine and explicit restaurant misses can offer labeled alternatives. Unknown residue stays blocked. Rank checks quantity, remaining cap, restaurant, ETA, rating and spice (mild 0–2, hot 4–5, no spice 0), then budget preference, requested speed or price, ratings, ETA, price and ID. An occasion-only follow-up intersects freshly eligible IDs with the prior list. `comparison.ts` can reorder within the preferred budget tier before storing up to six IDs. A user must still select a dish.
6. A valid preview returns a fresh public action nonce. The actual preview and optional second challenge IDs stay in the conversation row. The displayed address comes from the same owned preview, independent of any profile changes during rendering. Commerce verifies the complete quote again. The second approval uses another nonce and exact server total. `cancel order` first tracks the latest order and binds its ID to a separate cancellation stage. See [security](docs/SECURITY.md).
7. NDJSON streams tool progress and one final structured result or safe error. A tool can fail after committing. Check the cart with a fresh read budget; for placement look up the owned order by the precise confirmation before `track_order`. For cancellation check the original order. A lookup without a receipt cannot establish rollback. A disconnect, database failure or a transaction that finishes later may still require manual inspection.

`0002_genie` adds `conversations(user_id PK/FK, revision, state, delegation UNIQUE, session_digest, lease_until)`. Validated JSON stores current preferences, previous result IDs, an optional unresolved reason (`quantity`, `limits`, `light` or `search`), pending stage with cart summary and the last bounded trace. No new migration for this optional field. No message archive, profile copy, model transcript or copied address. A pending session digest persists only to bind the next approval. Signed-in users share one request across tabs; stale revisions return 409.

### Phase 5C discovery and evidence

`venue` separates a bounded restaurant phrase before measurements and restrictions. Discovery checks the normalized name against eligible open menus. Dish words in restaurant names cannot stand in for the requested dish. A complete recognized phrase with no eligible result can yield labelled alternatives from the same search; an unknown phrase keeps the safety hold. Dessert uses the Desserts cuisine category. Existing selection, recheck, preview and approval gates apply. No new service, persistence or model path.

The deterministic evaluator can reserve the fixed regression subset or the full source after separate preflight. Its guarded fetch counts dispatches by route and method. `redact` retains an allowlisted reply reason. Neither field enters `follow`, `assess` or `summarize`. See [comparison procedure](docs/PHASE5C.md).

### Comparison boundary

`runtimeAdvisor()` always returns `undefined`. `comparisonAdapter` is prepared for private verification. When injected, it gets one short preference from a fixed vocabulary or a general trade-off request, serving count and 2–6 offers with slot, dish name, price for that quantity, ETA, rating and spice. The only output considered is a strict `compare_meals` decision: preferred slot, comparison slot, cheaper/faster/higher-rated reason. Code checks membership, distinctness, numerical evidence and worse offers for the same label and spice. It renders the comparison itself. Explicit price/speed sort skips inference. Unsupported or unavailable decisions preserve local ranking. No tool registry, mutations, prose, filters, addresses, restaurant descriptions or consent enter this decision. [Mock evidence and limits](docs/WALKTHROUGH.md#show-the-comparison-offline).

### What an occasion can change

- **Input:** `runChatTurn` recognizes “for a picnic”, “on the go”, “easy to share”, “for the train”, “safar mein” and “baant ke khana”. The phrase applies to that turn. Structured limits and choice IDs can persist; there is no learned occasion profile. A follow-up can narrow the previous shortlist. Local ranking has no portability or sharing score.
- **Judgment:** the private instruction invites a suitability judgment from names. A label like “Vada Pav” might suggest handheld food. “Combo” is a label, and ordering two units establishes their combined price. None establishes packaging, spillage, separate portions, cutlery or how many people a dish feeds. Delivery ETA measures arrival, not convenience during travel. A potentially useful dish may already be outside the six offers.
- **Explanation:** a different pick is possible, but even spice has no reason code. A true numeric comparison can accompany a context-sensitive choice or a generic one. The application cannot express a tentative inference about suitability, distinguish these explanations or ask which travel constraint matters through this schema. A shopper can instead specify a checkable preference such as arrival within 30 minutes or two units under ₹500. Never present a guessed property as a catalogue fact.
- **Evidence:** [both real calls](docs/RUNTIME_QUALIFICATION.md) returned valid advantages and retained the local leader. Neither met the frozen usefulness test. Agreement alone says little about reasoning; the observations cannot isolate model ability from the shortlist, competing numeric instructions and narrow output. No change to ranking, prompt or historical scoring.

## Phase 5A: private evaluation boundary

`evals/run.ts` selects an explicit mode outside the application, verifies the source and isolated build, then reserves one run per commit before importing the existing scoped test harness. The deterministic runner supplies no advisor. Its fetch guard allows only loopback issuance, authenticated profile lookup and authenticated MCP. The private comparison branch retains its own approval and runtime gates. Neither path changes the public runtime.

Each case starts with a new evaluator bearer and empty serialized controller memory. `exercise.ts` calls `runChatTurn` with production SDK tools. `database.ts` checks persisted state and ownership independently; `measure.ts` compares the displayed offers, trace and writes with the ZIP inventory. The test runner simulates separate shopper messages and never gives the controller expected assertions. Evaluator bearers cannot access cookie-only chat. The [runbook](docs/PHASE5B.md) describes evidence, limitations and retention. [Phase 5B](docs/PHASE5B_RESULTS.md) exercised this path for 40 scenarios in deterministic mode.
