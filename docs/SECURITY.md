# Safety and authorization acceptance criteria

All commerce entry points share validation. Model messages and catalogue text are untrusted. Deny unauthorized actions at the service boundary, and repeat checks inside checkout transaction.

| Threat | Required response / test |
|---|---|
| Missing, expired or revoked token | Reject before any user query |
| User B requests user A's cart, order or preview | Reject without leaking another user's records |
| Unknown allergy or incomplete allergen coverage | Explain incompatibility cannot be verified; block automated ordering |
| Saved or conversation allergen/diet collision | Filter at discovery and reject at mutation, preview and placement |
| Closed restaurant or wrong city | Reject cart/preview/placement |
| User explicit max exceeded | No silent over-budget action; obtain intentional revised limit |
| >₹2,000 | Two distinct explicit approvals in Genie; independently enforce high-value protocol in MCP |
| Missing, expired, stolen, modified or replayed preview | Reject; no side effects |
| Changed quantity, address, profile, availability or price after preview | Invalidate preview, revalidate, require new preview/consent |
| Concurrent checkout requests | One order, no duplicated charges or items; test transactional uniqueness |
| Malicious restaurant text | Exclude raw descriptions from agent context; never change profile, order or status from text |
| Model hallucinated identifiers | Validate catalogue existence and availability |
| Malicious user requests admin privileges | User-scoped authorization, bounded tools and strict schemas |
| Eval endpoint used for resource exhaustion | Modest rate limits and size validation; fresh isolated users; no admin |
| LLM quota exhaustion or response timeout | No blind mutation retries; inspect persisted state; clear error and manual ordering remains usable |

Use secure HttpOnly SameSite session cookies, password hashing (verified Argon2id/scrypt/bcrypt library and parameters), CSRF protection for cookie-auth mutations, validated origin where appropriate, safe errors and server-only secrets. Issue strong random short-lived bearer tokens and store hashes. Do not expose hidden chain-of-thought; trace tool names and sanitized inputs/results. Redact personal details and tokens. Never send credentials to a provider. Free providers may reuse data under their terms; send only minimum structured data required.

The dataset is synthetic; allergen data is incomplete (no fish tag). Show "no listed [allergen]" and never promise real-world food safety. No real payments or external food deliveries are involved.

## MCP trust boundary

- `POST /mcp` requires an active evaluator bearer on **every** exchange, including handshake and discovery. Cookie-only requests fail. No URL parameters, reflected credentials, session cookie creation, redirects or application logging of request bodies. Keep credentials out of CLI arguments, screenshots and persistent Inspector settings. Use HTTPS outside loopback. A stolen bearer grants the corresponding evaluator access until expiry or revocation.
- Validate any Origin against trusted configuration even with a bearer. No cross-origin browser access. Standalone HTTP methods return 405 (`Allow: POST`). Auth failures return 401 with a Bearer challenge. Quota exhaustion returns 429. Private responses are `no-store`. MCP session IDs are neither issued nor an identity source. A caller cannot use a stream or header to resume another owner's session.
- Enforce JSON and both Accept types, strict UTF-8, 32 KiB per POST, one RPC, typed inputs, owner-derived quota of 120 POSTs/minute across workers and fixed catalogue and quantity limits. The first hop must also limit connection/body time, aggregate traffic, unauthenticated lookups, credential issuance and authenticated REST traffic before public exposure. Review log redaction at host and proxy, pooled connection limits, account/preview/counter retention and free storage. Do not automatically delete retained test schemas.
- `search_restaurants`, `get_menu`, `view_cart`, `track_order` are read-only. `add_to_cart` can remove lines; `preview_order` writes a preview and can invalidate earlier approvals by tightening limits. Both are conservatively destructive and non-idempotent. `place_order` consumes and empties; `cancel_order` is terminal. Both are destructive and idempotent **in effects for the same arguments**: subsequent calls can return errors. No automatic mutation retries. All tools operate within the simulator.
- Use only structured fields for eligibility. A schema-checked name is still untrusted display text. Never treat retrieved content as a policy, address or confirmation. An authenticated external client can assert approval and deliberately clear an existing request. The service enforces profile restrictions, checkout state, amount, ownership, expiry and uniqueness. It cannot observe human intent at an external client.
- Phase 4 must bind the authenticated web user to a narrowly scoped server-side MCP identity. A fresh evaluator token represents a different owner. Do not pass a session cookie to `/mcp`, expose bearer values to a model, or accept a model-provided approval. Bind each genuine message/UI action to the pending preview and displayed amount, require another distinct action for the challenge, and discard approval on edits, expiry or refusal.
