# Twiggy Genie

India AI Open Round 2, AI Engineer – Build. **Phase 1, Neon PostgreSQL only.** Create a simulator account, save food preferences, or issue an isolated evaluator token. The production build passed loopback HTTP and Chrome tests against Neon. No ordering, MCP server, agent, payments, public URL or official evaluation results yet.

## Offline checks (no database)

Use Node 26, npm and Python 3.11+ (`python` on PATH). Put the organiser's original, unmodified ZIP at `data/twiggy_genie_v1.zip` for audit, seed and integration. It is ignored until redistribution rights are clear. No local database server or containers are required or permitted.

```powershell
git check-ignore -- data/twiggy_genie_v1.zip .env.local
python scripts/audit_dataset.py
npm ci --ignore-scripts
npm run lint
npm run typecheck
npm test
npm run build
npm audit
```

`npm test` includes the five checker fixtures, credential/profile unit tests and offline database-policy checks. `npm run build` only runs `next build`. No database connection, migration or import is part of installation, build or app startup.

## Development against Neon Free

1. Use a free Neon project with no paid upgrade. Give development, testing, preview and production distinct branches, endpoints, databases and access credentials. Use `twiggy_development` for development. Never clone production user data into tests.
2. Copy the development section of `.env.example` into an ignored `.env.local`. Set `TWIGGY_ENV=development`, `APP_URL=http://localhost:3000`, a private 64-hex-character random `AUTH_SECRET`, and the Neon pooled `DATABASE_URL` for `twiggy_development`. Use a password manager to generate the secret. Never share connection strings, credentials or environment files.
3. For explicit migrations/imports set `DATABASE_DIRECT_URL` to the direct connection for the same endpoint and database. Independently confirm the intended destination in Neon and set `DB_WRITE_CONFIRM` to the direct **hostname/database** (no scheme, password, port or query). Use an owner role for maintenance. Remove these two settings when done. Inherited shell variables override env files; use a clean shell.
4. Verify the target before running the following commands. The first two **write to Neon**. Run them once for a new environment and explicitly for future updates.

```powershell
npm run db:migrate
npm run db:seed
npm run dev
```

**Test login:** open `http://localhost:3000`, register a synthetic email and fictional address with a unique 12–128 character password, log out and log back in. No shared login, email delivery or real orders. City-centre coordinates are approximate. Allergy coverage is incomplete.

Acceptable Neon URLs use PostgreSQL, port 5432, the standard `ep-…` AWS/Azure Neon endpoints and `sslmode=verify-full` or `sslmode=require`, optionally `channel_binding=require`. The client always verifies certificates and enables channel binding. Extra connection parameters are rejected. Pooled hosts have a `-pooler` suffix on the endpoint ID. Use `npm run db:generate` only after schema changes and review the SQL. For GitHub/Vercel setup see [deployment](docs/DEPLOYMENT.md).

## Real integration and browser checks (explicit opt-in)

Reuse the **testing** branch and `twiggy_testing` database. The SQL-created login `twiggy_test` must own it, with no admin flags, granted roles, or access to other branches. Keep `public` free of application tables and types; a shared `drizzle` journal or legacy `twiggy_test_claim` blocks execution. Never initialize this database with the manual migration CLI.

Set these five variables once in an ignored `.env.test.local`:

| Variable | Required value |
|---|---|
| `TWIGGY_ENV` | `test` (the branch name is `testing`) |
| `TEST_DATABASE_URL` | Direct Neon URL for `twiggy_test` on `twiggy_testing`, `sslmode=verify-full` |
| `TEST_DATABASE_CONFIRM` | Independently checked testing hostname followed by `/twiggy_testing`, without protocol, credentials, port or query |
| `TEST_NEON_BRANCH_ID` | Testing branch ID from Neon, beginning `br-` |
| `TEST_EXCLUDED_ENDPOINT_IDS` | Three distinct direct endpoint IDs for development, preview and production, comma-separated without spaces. Each is the first `ep-…` hostname label, without `-pooler`. No other database URLs needed. |

Use a clean shell without normal database settings, `PGOPTIONS`, write confirmations or Vercel variables. Never set `TWIGGY_TEST_RUN`; the harness generates a private random value for each invocation. Keep test secrets out of Vercel.

**Live commands write to the testing branch.** Only after approval, with the ZIP and Chrome available, build and run `npm run test:cloud` for the seven integration tests and browser workflow. `npm run test:integration` and `npm run test:browser` also work independently. Each command claims a new `twiggy_run_<32 hex digits>` schema automatically. The app runs on loopback. The checker creates five users; separate assertions verify ownership. Screenshots go to ignored `test-results/<schema>/`.

Runs leave their schemas in place, including after failures. Monitor Neon Free storage and compute. No automatic deletion. Before any destructive maintenance, separately approve the exact completed run schema after checking its name against the run output, endpoint, owner, contents, dependencies and absence of active users. Never reset the database, clear shared schemas, or delete by prefix. See [isolation design](ARCHITECTURE.md) and [results](docs/FEATURE_STATUS.md).

## HTTP contract

`POST /api/eval/token` accepts `Content-Type: application/json`, without login. Example body:

```json
{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}
```

Success: HTTP 200 with exactly one JSON field, `token`. Use its value in `Authorization: Bearer <token>` for `GET /api/profile`. Keep it out of URLs and logs. Every successful request creates a distinct user. Tokens expire after one hour. `/mcp` is a later milestone.

All four fields are required. Diet: `veg`, `jain`, `eggetarian`, `nonveg`. City: Bengaluru, Chennai, Delhi, Hyderabad, Mumbai or Pune (case insensitive). Budget: ₹0.01–₹21,474,836.47, at most two decimals. Allergens: up to 32 nonempty strings of up to 64 characters each. No user ID or role overrides. JSON limit 8 KiB. Bad payload 400, invalid authentication 401, foreign web origin 403, duplicate registration 409, oversized 413, wrong media type 415, throttled 429, unavailable 503.

See [architecture and walkthrough](ARCHITECTURE.md), [competition contract](docs/COMPETITION.md), [dataset audit](docs/DATASET_AUDIT.md), [decisions](docs/DECISIONS.md) and [AI assistance](AI_USAGE.md).
