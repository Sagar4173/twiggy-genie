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
