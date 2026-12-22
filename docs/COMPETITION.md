# Competition contract

Source: India AI Open screenshots provided 21 Dec 2026 and original Twiggy Genie v1 dataset README. Portal: https://indiaaiopen.acciojob.com/aiopen/

## Dates and scoring

- Track: AI Engineer – Build; solo, AI tools allowed. New public GitHub repo created after 21 Dec 12 AM IST; genuine commits across the build (portal describes five days, calendar window 21–27 Dec).
- Submit by Sun 27 Dec 2026 11:59 PM IST; links lock after submission. Working public link available until 31 Jan 2027. Final results 11 Jan; company interviews from 12 Jan.
- Project 50%, 20-minute AI walkthrough 50%; ranked within level. Core 100, up to 30 bonus capped at 100 project marks. Live required features score independently.

| Area | Core marks | Evidence |
|---|---:|---|
| Auth and data model | 10 | Signup, login, secure profile, per-user carts/orders |
| Commerce API | 15 | Search filters, menus, carts, ETA, lifecycle, closed restaurant rules |
| MCP server | 20 | Typed input/output, Streamable HTTP, bearer auth, confirmation, working external client |
| Agent quality | 20 | Natural ordering, multi-turn edits, clarification, explicit consent |
| Guardrails | 15 | Server-side allergens/diet, high value, injection/budget traps |
| Evals | 10 | >=25 sample intents end to end with actual metrics |
| Engineering | 10 | Live deployment, docs, code quality, tests |
| Bonus | +30 | Working bonus features; cap overall at 100 |

## Exact required contract

POST /api/eval/token accepts JSON with diet one of veg, jain, eggetarian, nonveg, allergens array, city string, budget number (example 500). It creates a fresh user with that profile and returns JSON containing token, usable as that user's MCP bearer token. Supply a default city coordinate/address for eval profiles; do not require login or a pre-existing user. No admin role.

Remote MCP at /mcp authenticated with Authorization: Bearer <token>, with:
- search_restaurants
- get_menu
- add_to_cart
- view_cart
- preview_order (returns confirmation ID)
- place_order (requires that confirmation ID, valid and unexpired)
- track_order
- cancel_order

The brief does not provide exact full tool argument schemas. Maintain exact names; proposed schemas are in ARCHITECTURE.md and must be validated against available evaluator information.

## Mandatory M1–M6

M1: Signup/login, address, diet, allergens and default budget; all carts/orders belong to a user.
M2: Commerce search with cuisine, veg, price, rating, ETA (prep + distance travel); menus, carts, order simulator lifecycle PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED. is_open:false cannot take orders.
M3: Remote authenticated MCP with typed I/O and proof using a real client. Invalid/missing/expired confirmation cannot place.
M4: Genie web agent uses same tools; streaming chat, visible tools/live cart as expected architecture; multi-turn edits; one clarifying question when ambiguous; show cart preview and wait for yes.
M5: Rules enforced in code: never add allergy or diet conflict, ask again above ₹2,000, ignore restaurant data instructions.
M6: At least 25 provided intents end to end; report task success, constraint violations, average tool calls, latency, cost in README. Target all 40.

Good-to-have: readable streaming tool trace, memory from past orders, live pushed order tracking (SSE/WebSocket).
Bonus: voice input AND output, Hinglish, shared group ordering, time-of-day or weather suggestions.

Hidden tests: 15 MCP ordering tasks including allergen, budget and injected descriptions. Walkthrough covers confirmation in code, agent ask-vs-act, an eval failure and correction.

## Submission checklist

Public repo; live URL works incognito, independently of developer; README.md with setup, .env.example, test logins, feature status and AI usage log; ARCHITECTURE.md with diagram, data model and trade-offs; exact MCP/endpoints; no secrets in repo/history; three lines describing what it does, how built, next improvement (600 characters max). Submit only after verification.

## Clarifications to send via organiser chat

- Should open_hours be evaluated against live time, or is_open alone? README explicitly requires is_open:false to block. Until confirmed, use is_open as simulator inventory truth and document the assumption.
- How should default budget versus explicit per-request budget be interpreted? Do automated clients expect extra approval fields or a specific second-confirmation tool flow above ₹2,000?
- Are exact input/output schema examples available for the hidden MCP client, particularly cart quantity replacement and confirmation ID?
- May the supplied dataset be redistributed in a public repo? Until confirmed, seed from a local supplied ZIP; keep raw files ignored.

Do not delay independent implementation while awaiting answers. Update the decisions when confirmed.
