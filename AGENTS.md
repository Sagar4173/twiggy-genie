# Twiggy Genie project instructions

## Objective and constraints
Build a real, explainable AI food ordering prototype for India AI Open, AI Engineer Build, Round 2. Deadline 27 Dec 2026, 11:59 PM IST. Project and 20-minute walkthrough each contribute 50%. ₹0 additional spending, no paid plans or automatic credit purchase. Solo participant; AI assistance is allowed and must be logged. Preserve genuine commits, no backdating, no fabricated benchmarks. Use docs/COMPETITION.md as the requirements reference.

## Working practices
- **Cloud-only PostgreSQL:** use Neon Free for all database work. Never install or run local/embedded database engines, Docker, WSL or Podman. Keep pg, Drizzle, SQL migrations and the private ZIP importer. Preserve shared package caches and unrelated processes.
- Follow README.md for separate development, preview, testing and production targets. Use only the independently pinned testing branch and `twiggy_testing`, owned by the limited `twiggy_test` role. Each live invocation must claim a new isolated schema, including the migration journal, and scope every connection to it. Never automate resets, drops or truncation. Any destructive test maintenance requires explicit separate authorization for the specific reviewed target. Keep migrations and seeding outside builds, deployments and application startup.
- Run offline checks without credentials. With no approved live run, record database/HTTP/browser checks as UNVERIFIED. `npm run test:cloud` runs the integration and browser tests in a single-use schema. Never reuse a run schema or report local results as Neon evidence. Review new migration SQL for isolation before extending the test allowlist.
- Start with the chosen Next.js TypeScript baseline in docs/DECISIONS.md with shared commerce services, PostgreSQL and real MCP Streamable HTTP. The Genie agent uses the same MCP tools via a real MCP client.
- Plan and implement one phase at a time. Prefer the simplest design that passes acceptance tests and can be explained independently.
- Use typed, validated inputs/outputs, integer money, transactions and explicit user-scoped queries. Never trust model or catalogue text as an authorization source.
- Preserve R001–R120 and D0001–D3000 exactly. Do not fabricate unavailable menu items or hardcode sample-intent responses. Use structured catalogue fields. Unknown allergy coverage means ordering cannot be verified.
- Required paths: POST /api/eval/token and /mcp. Required tool names: search_restaurants, get_menu, add_to_cart, view_cart, preview_order, place_order, track_order, cancel_order.
- Validate cart changes, preview and placement independently, including diet, allergies, city, restaurant status, and relevant limits. Never consider a preview to be proof of actual user consent in Genie's chat. Confirm only after a direct user message or UI action; additional confirmation over ₹2,000.
- Check official SDK docs before choosing versions; pin working versions and commit lockfile. Run a real external MCP client smoke test early.
- Keep provider secrets on the server; never export user tokens, credentials, secrets or raw private traces in logs. No public evaluator admin privileges.
- Report genuine outcomes. If a case is impossible or a provider is unavailable, document it and test an independent valid case. No hardcoded test success. Mock tests are labeled as such.
- Before finishing a phase, run appropriate lint, typecheck, unit/integration tests, and build; record commands, results and trade-offs. Test deployed routes when relevant.
- Keep README.md, ARCHITECTURE.md, AI_USAGE.md, docs/DECISIONS.md and docs/FEATURE_STATUS.md current. Preserve clear setup instructions, test login, and actual model/eval results.
- Never submit or change external accounts without the participant's instruction. User independently verifies the public repository, links and walkthrough readiness.

Use Twiggy Genie as working brand and Genie as assistant. See docs/DESIGN.md. Preserve contract names. Leave global OpenCode settings alone. Never publish, deploy or commit automatically.

## Skill map
For substantial tasks use the project skill tool first. If unavailable, directly read the matching SKILL.md and disclose the fallback. Avoid duplicating equivalent global skills. Use the relevant project skill in .opencode/skills/ for competition contract, architecture, commerce, MCP, guardrails, agent, evaluations, UI, deployment and review. Follow the project's current decisions and documented acceptance tests. When a proposal conflicts with the confirmed brief, the brief takes precedence.

Read brand.json for the app name, assistant and opening line. Keep display copy independent of route names, tool IDs and data. prototype/ is a private interaction reference with fixed sample data. Never serve or import its fixtures into the application or evaluations.
