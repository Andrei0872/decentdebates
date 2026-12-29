# AGENTS.md

Guidance for coding agents working in this repository.

## Repo layout

Monorepo with `pnpm` workspaces and Turborepo.

- `apps/client` — Next.js frontend
- `apps/api` — NestJS backend
- `apps/notification-worker` — Headless NestJS worker; consumes BullMQ notification jobs, writes to DB, publishes Redis pub/sub signals
- `packages/db` — Postgres schema, Knex seeds, DB bootstrapping (`DbModule` imported by the API)
- `packages/shared-types` — Cross-app TypeScript contracts (no app code allowed here)
- `packages/config` — Env loading (`loadEnv`, dotenv-flow) and Zod validation helpers (`parseEnv`, shared schemas) used by each package's `config.ts`
- `packages/telemetry` — OpenTelemetry SDK setup (`initTelemetry`, loaded via each app's `src/instrumentation.ts`), BullMQ telemetry and queue-depth metrics
- `packages/eslint-config` — Shared ESLint config
- `load-tests` — k6 scripts (run with `pnpm run k6`)
- `compose` — Compose fragments (datastores, app, o11y agents, o11y backends); `docker-compose.yml` includes all of them
- `deploy` — Per-host Compose projects for the lab VMs (`app`, `monitoring`), built from the fragments plus production overrides

## Boundaries

- Cross-app contracts belong in `packages/shared-types`, not duplicated between `apps/client` and `apps/api`.
- No imports across apps. Shared code must go through a package.
- All DB-related code belongs in `packages/db`.
- Query with `pool.query()` for one statement, or `withTransaction()` from `@decentdebates/db` for several. ESLint rejects `pool.connect()`, because a connection that isn't released is lost until the process restarts.

## Commands

```bash
# Start everything (spins up Docker, builds packages, starts dev servers)
pnpm run dev

# Start only the API
pnpm run dev:api

# Build all packages/apps
pnpm build

# Lint / format (check)
pnpm lint
pnpm format

# Lint / format (fix)
pnpm lint:fix
pnpm format:fix

# Seed the database
pnpm run seed
pnpm run seed:file -- 03_debates.js   # run a single seed file

# Reset the DB (wipes volumes, restarts Postgres, runs migrations)
pnpm run db:reset

# Migrations (packages/db/migrations; `dev`/`start:prod:local*` run db:migrate first)
pnpm run db:migrate                 # apply pending migrations
pnpm run db:migrate:make -- <name>  # new migration file

# Production builds on the host, against the prod-local compose project's
# Postgres/Redis (same host ports as dev, so stop dev's with `docker:down` first).
# These and `start:prod:containers` serve plain HTTP, so they set
# SESSION_COOKIE_SECURE=false (secure by default when NODE_ENV=production)
pnpm run start:prod:local         # api, notification-worker and client
pnpm run start:prod:local:api     # api and notification-worker only
pnpm run start:prod:local:client  # client only

# api, notification-worker and client built as Docker images and run in containers
# (compose profile `app`), plus the o11y stack, in the prod-local compose project
pnpm run start:prod:containers

# k6 run (`brew install k6`), results pushed to the prod-local Prometheus via
# remote write, tagged with `testid` (set K6_TESTID, otherwise script name + time)
pnpm run k6 load-tests/smoke.js [k6 run flags]

# Compose projects: dev (`decentdebates`), prod-local (`decentdebates-prodlocal`),
# test (`decentdebates-test`, `docker-compose.test.yml`: other host ports, data on tmpfs)
pnpm run docker:up                # dev
pnpm run docker:down              # dev, including profiled services
pnpm run docker:prod-local:up
pnpm run docker:prod-local:down
pnpm run docker:test:up
pnpm run docker:test:down
```

Dockerfiles: `apps/api/Dockerfile`, `apps/notification-worker/Dockerfile`, `apps/client/Dockerfile`, `packages/db/Dockerfile` (build context: repo root).

### Running tests

```bash
# Unit tests of every package that has them
pnpm test:unit

# Client — lint, format, types and unit tests (no running services needed)
pnpm run check:client

# API — unit (from apps/api or root)
pnpm --filter api test:unit

# API — integration (starts the test compose project automatically)
pnpm --filter api test:integration

# API — integration only (`docker:test:up` must already have run)
pnpm --filter api test:integration:only

# Client — unit
pnpm --filter client test:unit

# Client — unit in watch mode
pnpm --filter client test:unit:watch

# API — E2E (bootstraps the app in-process; starts the test compose project automatically -- no running server needed)
pnpm --filter api test:e2e

# Client — E2E (Playwright). Requires the prod-local backend already running
# (`start:prod:local:api` or `start:prod:containers`) and seeded. Playwright starts the client itself (`start:prod:local:client`); outside CI it
# reuses whatever already serves :3000.
pnpm --filter client test:e2e
```

Unit spec files: `*.spec.ts` (under `src/`). Integration spec files: `*.int-spec.ts` (under `test/integration/`).

## Environment files

Each package loads its own env files (dotenv-flow) and validates them with Zod, once, at import time in its config module: `packages/db/src/config.ts` (`dbConfig`), `apps/api/src/config.ts`, `apps/notification-worker/src/config.ts`. The client (`@t3-oss/env-nextjs`) validates `NEXT_PUBLIC_*` in `apps/client/src/env.ts` at build time via `next.config.ts` (they are inlined into the bundle), and the server-only `API_INTERNAL_URL` in `src/env.server.ts` when the server starts (`src/instrumentation.ts`). Read config from these modules; ESLint (`no-restricted-properties`) rejects `process.env` elsewhere in the apps and `packages/db`.

Precedence, highest first: real env vars, `.env.{NODE_ENV}.local`, `.env.{NODE_ENV}`, `.env.local`, `.env`. `NODE_ENV` defaults to `development`; in `test`, `.env.local` is skipped.

| File | Committed | Purpose |
|---|---|---|
| `packages/db/.env` | yes | Dev Postgres connection (dev-only credentials) |
| `packages/db/.env.test` | yes | Test compose project port and database |
| `apps/api/.env` | yes | Client URL, Redis URLs; optional tunables documented as comments |
| `apps/api/.env.test` | yes | Test compose project Redis URLs, placeholder `COOKIE_SECRET` |
| `apps/notification-worker/.env`, `.env.test` | yes | Redis queue URL |
| `apps/client/.env.development`, `.env.production` | yes | `NEXT_PUBLIC_*` API/WebSocket URLs (inlined at build time) and `API_INTERNAL_URL` (server components, read at runtime) for `next dev` and host builds; the client image gets them from Compose (build args and runtime env) |
| `apps/client/.env.test` | yes | E2E credentials (seed accounts) and the API URL Playwright calls |
| `apps/api/.env.local` | no | `COOKIE_SECRET` (required for dev and prod-local: `openssl rand -base64 32`) |
| other `.env*.local` | no | Personal overrides; docker compose also reads `packages/db/.env.local` and `apps/api/.env.local` |

## Architecture

### API (NestJS)

Authentication is session-based (express-session + Redis). `AuthenticateGuard` is registered as a global guard — all routes require authentication by default; use `@Public()` to opt out.

Domain modules under `src/entities/`: `debates`, `review`, `comment`, `moderator`, `notification`, `user`. Each follows the standard NestJS module/controller/service pattern.

`packages/db` is imported as `DbModule` and handles all DB access via raw `pg` queries (no ORM by design — see README research notes).

Real-time notifications use SSE. The API's `NotificationService` subscribes to a Redis pub/sub channel; when the notification worker publishes a message, `NotificationService` pushes it through a shared `Subject<NotificationMessage>` that SSE controllers subscribe to.

### Client (Next.js + Redux)

State is managed with Redux Toolkit. Slices live in `src/store/slices/`: `debates.slice.ts`, `moderator.slice.ts`, `user.slice.ts`. `StoreProvider.tsx` and `AuthHydrator.tsx` wrap the app shell.

The rich-text editor throughout the app is Lexical (`@lexical/react`).

Drag-and-drop (argument reordering) uses `react-dnd`.

## Purpose

Besides shipping the product, this project is a vehicle for learning product and software engineering (e.g. observability, reliability, deployment). Explanations of the why matter as much as the code.

## Working conventions

- Always follow the standard, idiomatic industry practice for the tool or domain, in code, tests and design alike.
  - When the standard approach is unclear, or several approaches are reasonable, don't pick one: ask first, presenting each option with its trade-offs (ups and downs).
- When a prompt contains questions, answer them first, before implementing anything, unless the prompt explicitly says to implement right away.
- In explanations, use common software engineering terminology where it fits (e.g. stopgap, module preloading, red herring, decorator, backpressure) and briefly gloss terms on first use.
- Don't write comments in code, config files or scripts. Explanations go in the conversation, the commit message or the docs.
- Run and verify through the scripts in `package.json` / `turbo.json`; don't invoke `node dist/...` or tool binaries directly. If a workflow has no script, say so and propose one.
- Don't write to the dev database (registering users, creating debates) to verify behavior without asking first.

## Parallel agents

For work split between several agents:

- **One git worktree per agent**, created from a commit, with its own `pnpm install --frozen-lockfile`. Each file has one owner. An agent that needs a change in someone else's file reports it.
- **Only run work in parallel if it's safe to.** Each agent's work must be idempotent and independent of the others'. If it could cause a race condition (e.g. two agents changing the same data), run those agents one after the other.
- **Verification is automated checks only:** lint, format, types and unit tests (`pnpm run check:client` for client work). No screenshots or visual checks: the user reviews the look.
- **Every command has a time limit** of two minutes. If a command hangs or something outside the task is broken, stop and report it instead of investigating.
- **The coordinator merges** the branches and runs the checks again on the merged result.
- **Before starting parallel work**, fix known bugs in anything the agents depend on, and search for other cases of the same bug.

## Testing conventions

- Prefer integration tests for DB-heavy backend behavior over unit tests.
- Prefer E2E tests for multi-step workflows; don't duplicate coverage already in integration tests.
- Assert on observable behavior, not implementation details.
- Do not rely on specific seed data unless the test is explicitly about seeds.
- Extract DB helper queries into test helpers — don't inline them in specs.
- Keep test doubles minimal; stub only what isn't exercised.
- Reuse existing helpers and factories before adding new ones.

## Logging

- Prefer framework logging over raw `console.log` / `console.error`.
- Successful test runs should produce no routine log output.

## Docs

- Local setup: [`docs/local-setup.md`](docs/local-setup.md).
- When generating or updating documentation, use the codebase as the sole source of truth. Do not mention features, patterns, or capabilities that are not implemented. Do not use inflated or aspirational language to describe what the code does.
