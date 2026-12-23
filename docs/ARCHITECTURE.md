# Proposed architecture and phase boundaries

**Phase 4 checkpoint:** [Implemented data model and request path](../ARCHITECTURE.md#phase-4-one-bounded-chat-turn), [actual MCP and REST contracts](../README.md#external-mcp-client) and [local policy decisions](DECISIONS.md) take precedence over proposals below. One conversation per owner stores structured state and a bounded trace. Raw messages stay out of the database. Three broad extraction campaigns and the [final hybrid screen](RUNTIME_QUALIFICATION.md) closed without a qualifier. Public inference remains off.

**Current path:** `runChatTurn` uses local grounding and unique eligible catalogue labels. `applyRequest` merges preferences, `discover` checks the eligible menu and `edit` rechecks the chosen ID. Unresolved restrictions block selection and preview. `approve` and `approved` require the original user action and stage. The [optional comparison](../ARCHITECTURE.md#what-an-occasion-can-change) has two genuine private calls with verified numeric explanations. Contextual usefulness failed its internal test. Public chat runs locally. No model-selected commerce tool, additional MCP endpoint or service shortcut.

A single Next.js TypeScript app targeting Vercel Hobby with cloud-only Neon Postgres, Drizzle, Zod and iron-session. Development, test, preview and production targets are isolated as described in [Phase 1 architecture](../ARCHITECTURE.md). The official MCP SDK runs in the Node application. No separate Express deployment or background worker required for the initial simulator.

```mermaid
flowchart TD
    U[Genie web UI] --> A[Chat agent and consent state]
    A --> C[MCP client]
    X[External assistant / Inspector] --> M[/MCP endpoint/]
    C --> M
    R[Commerce REST API] --> S[Commerce services]
    M --> S
    S --> G[Validation and transaction layer]
    G --> D[(Postgres)]
    D --> T[Order tracking stream]
    T --> U
```

## Implementation boundaries

- app/ contains UI and route handlers. lib/auth, lib/db, lib/commerce, lib/mcp, lib/agent, lib/guardrails, lib/llm hold independent modules. tests/ and evals/ contain test suites and reproducible reports.
- REST, MCP and chat share types and the service layer. Genie actually invokes tools over MCP. No direct chat-only bypass.
- Runtime inference uses an adapter with explicit supported tool schema, server-side limits and tested providers. Use free-only allowlist. Never use an OpenCode/ChatGPT session as a deployed API key.
- Order statuses derive from persisted placement time and documented transition delays, with cancellation as terminal state. Avoid unneeded cron; transparent simulator. SSE emits status changes and closes before platform duration limits, with reconnection and polling fallback.
- Use relational filters/indices for 3,000 dishes. Avoid vector DB and heavy infrastructure. Search query and alias matching must use actual catalogue. Explain rankings from verified attributes.

## Data model (logical)
| Entity | Fields / invariants |
|---|---|
| users | UUID, unique normalized email, password hash or managed auth reference, timestamps |
| profiles | user_id PK/FK, diet enum, default_budget (integer paise), allergens array or relation, city, address, lat/lng, version |
| access_tokens | token_hash unique, user_id, expiry, revocation (including eval tokens); no raw token at rest |
| restaurants | original id PK, name, city, cuisine, rating, lat/lng, is_open, open_hours, price_band; raw description kept untrusted |
| dishes | original id PK, restaurant_id FK, name, veg_type, jain_friendly, spice_level, allergens, price_paise, prep_minutes, rating |
| carts | id, user_id, version, constraint context/version, timestamps; one active cart per user |
| cart_items | cart_id + dish_id unique, positive bounded quantity |
| order_previews | random token hash or UUID, user_id/cart_id, cart version, profile version, address snapshot, total, constraints, expiry, state |
| orders | id, user_id, restaurant scope, total, immutable address snapshot, confirmation_id UNIQUE, placed_at, cancelled_at |
| order_items | order_id, dish_id, name and price snapshots, quantity |
| conversations | user_id, status, structured preferences, current preview, bounded history |
| messages | conversation_id, role, content, safe trace data, timestamp |

Add indexes on restaurant(city, cuisine, is_open), dish(restaurant_id, price), user ownership and unique confirmation. Confirm transactions and retry semantics under contention. Do not store raw bearer credentials in logs.

## Tool contract proposal

Exact names are mandatory, fields below are initial typed schemas rather than official evaluator schema. Support predictable snake_case fields and human-readable descriptions. Use object-shaped structured responses, stable IDs and domain errors. Validate user identity from bearer token, never client-supplied user_id.

| Tool | Proposed input | Proposed structured output |
|---|---|---|
| search_restaurants | optional query, cuisine, veg_type, jain_friendly, allergens/exclude_allergens, max_price, max_eta_minutes, min_rating, spice_level, limit | restaurants and eligible matching dishes with IDs, verified prices, ETA, compatibility; count |
| get_menu | restaurant_id, optional filters | restaurant, eligible dishes with IDs and listed restrictions |
| add_to_cart | dish_id, quantity, optional operation add/set/remove or replacement via additional documented cart-edit tool | cart, totals, version, validation errors |
| view_cart | empty object | cart lines, current total, constraints, version |
| preview_order | optional request limits; optional high-value acknowledgement flow | confirmation_id, expires_at, cart summary, total, requires_additional_confirmation, status |
| place_order | confirmation_id, optional agreed high-value confirmation field | order ID, status, totals or typed rejection |
| track_order | order_id | status, ETA, status timeline |
| cancel_order | order_id | status, cancellation eligibility, reason |

Define money consistently: input/output price units rupees documented; store integer paise internally. Search results must avoid injecting raw restaurant descriptions. Validate pagination and quantities. Expose explicit safe edit operations for swapping/removing and quantity updates; test actual tool discovery through official SDK and external clients. Additional tools must not alter required names. Avoid excessive aliases except verified evaluator compatibility.

## Domain policies

Diet: veg permits veg only; Jain requires veg and jain_friendly; eggetarian permits veg and egg; nonveg allows all unless another restriction applies. Saved restrictions and explicit conversation restrictions combine; do not weaken them silently. Normalize allergen names against seven supported tags, unknown allergies block automatic ordering until verified.

Location: authenticated profile city is authoritative. Use Haversine distance from restaurant coordinates to profile address coordinates. For eval tokens without coordinates use documented approximate city-centre fallback. Choose and document a travel-speed assumption (initial 20 km/h), round ETA up in minutes; for multi-item order use max parallel prep time and travel. This is a simulator estimate, not real delivery routing. Decide and document cart restaurant scope (initial single restaurant; ask before switching rather than silently clear).

Budget: explicit max is a hard constraint until user deliberately changes it; default is a preference when no explicit maximum. Calculate total across quantities; show price components, avoid invented fees. Additional warning/confirmation when crossing default, separate explicit second confirmation above ₹2,000. Clarify organiser expectations.

## Confirmation flow

Preview validates current profile/cart, snapshots address/total and creates a cryptographically unpredictable, short-lived (initial 5 min) single-use confirmation tied to the user and current versions. Cart or profile changes invalidate prior preview. Placement transaction locks relevant records, revalidates and creates the order once, marks preview consumed, and clears cart. Concurrent retries cannot create duplicate orders. Return existing result for safe idempotent retry when permitted, or typed already-used error.

Genie must gate place_order at the server from a genuine user message or UI confirmation associated with the exact preview. Do not let an LLM manufacture that state. For >₹2,000 require a distinct second acknowledgement of the displayed total. External MCP clients establish consent in their own UI; the server can enforce preview validity and a separate high-value acknowledgement protocol but cannot independently prove an external user saw the message. Document the distinction. Test external protocol interoperability.

## ADRs to decide early
SDK versions and exact route transport; authentication/password hashing; database driver and transaction support; budget precedence; opening hours; confirmation acknowledgement field; model choice from real tests; cancellation cutoff; simulator delays. Record decision and evidence in DECISIONS.md.
