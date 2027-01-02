# AGENTS.md

Guidance for coding agents working in this repository.

## Repo layout

Monorepo with `pnpm` workspaces and Turborepo. What the directory names don't tell you:

- `apps/notification-worker` — Headless NestJS worker; consumes BullMQ notification jobs, writes to DB, publishes Redis pub/sub signals
- `compose` — Compose fragments; `docker-compose.yml` includes all of them
- `deploy` — Per-host Compose projects for the lab VMs, built from the fragments plus production overrides

## Boundaries

- Cross-app contracts belong in `packages/shared-types` (no app code there), not duplicated between `apps/client` and `apps/api`.
- No imports across apps. Shared code must go through a package.
- All DB-related code belongs in `packages/db`.

## Commands

Scripts are in the root `package.json` and each package's own. What they don't tell you:

- Dev (`decentdebates`) and prod-local (`decentdebates-prodlocal`) use the same host ports: run `docker:down` before any `start:prod:*` script, and `docker:prod-local:down` before `dev`. The test project (`decentdebates-test`) has its own ports and can run alongside either.
- `db:reset` wipes the dev volumes.
- `pnpm run check:client` runs the client's lint, format, types and unit tests, with no services needed.
- API integration and E2E tests (`pnpm --filter api test:integration`, `test:e2e`) start the test project themselves; no running server needed.
- Client E2E (`pnpm --filter client test:e2e`) needs the prod-local backend running (`start:prod:local:api` or `start:prod:containers`) and seeded. Playwright starts the client itself; outside CI it reuses whatever already serves :3000.
- Unit specs are `*.spec.ts` under `src/`; integration specs are `*.int-spec.ts` under `test/integration/`.

## Environment files

Precedence and setup: [`docs/local-setup.md`](docs/local-setup.md#environment-files).

- `.env*.local` files are gitignored and hold secrets; the other env files are committed, so never put a secret in them.
- `NEXT_PUBLIC_*` values are inlined into the client bundle at build time: changing one needs a rebuild. `API_INTERNAL_URL` is server-only and read at runtime.

## Architecture

- API routes require a session by default (`AuthenticateGuard` is global); use `@SetMetadata("skipAuth", true)` to opt out.
- DB access is raw `pg` queries, no ORM by design.
- Real-time notifications: the worker publishes to a Redis pub/sub channel, the API's `NotificationService` subscribes and pushes to clients over SSE.

## Purpose

Besides shipping the product, this project is a vehicle for learning product and software engineering (e.g. observability, reliability, deployment). Explanations of the why matter as much as the code.

## Working conventions

- Always follow the standard, idiomatic industry practice for the tool or domain, in code, tests and design alike.
  - When the standard approach is unclear, or several approaches are reasonable, don't pick one: ask first, presenting each option with its trade-offs (ups and downs).
- Make implementations scalable: they must keep working when an app runs as several replicas. Don't keep state or send events only in a process's memory when other replicas need them; go through Redis, Postgres or a queue (e.g. a logout handled by one replica must also close the connections held by the others).
- When a prompt contains questions, answer them first, before implementing anything, unless the prompt explicitly says to implement right away.
- In explanations, use common software engineering terminology where it fits (e.g. stopgap, module preloading, red herring, decorator, backpressure) and briefly gloss terms on first use.
- Don't write comments in code, config files or scripts. Explanations go in the conversation, the commit message or the docs.
- Run and verify through the scripts in `package.json` / `turbo.json`; don't invoke `node dist/...` or tool binaries directly. If a workflow has no script, say so and propose one.
- Don't write to the dev database (registering users, creating debates) to verify behavior without asking first.

## Parallel agents

For work split between several agents:

- **One git worktree per agent**, created from a commit on a detached HEAD (no branch per agent), with its own `pnpm install --frozen-lockfile`. Each file has one owner. An agent that needs a change in someone else's file reports it.
- **Only run work in parallel if it's safe to.** Each agent's work must be idempotent and independent of the others'. If it could cause a race condition (e.g. two agents changing the same data), run those agents one after the other.
- **Verification is automated checks only:** lint, format, types and unit tests (`pnpm run check:client` for client work). No screenshots or visual checks: the user reviews the look.
- **Every command has a time limit** of two minutes. If a command hangs or something outside the task is broken, stop and report it instead of investigating.
- **Everything ends up on one branch.** The coordinator reviews each agent's commits, cherry-picks them onto a single branch for the task, and runs the checks again on the combined result.
- **Clean up at the end:** the coordinator removes every worktree it created, including its own. Git refuses to check out a branch that another worktree holds, so a leftover one blocks the user.
- **Before starting parallel work**, fix known bugs in anything the agents depend on, and search for other cases of the same bug.

## Code conventions

- RxJS: end the names of observables with `$`, but not those of subjects (e.g. `private readonly ended = new Subject<string>()`, exposed as `readonly ended$ = this.ended.asObservable()`).

## Testing conventions

- Prefer integration tests for DB-heavy backend behavior over unit tests.
- Test a bug fix at the lowest level that can catch the bug: a unit test, or an integration test when the behavior depends on the database. Don't add an E2E test per fix.
- Keep E2E tests for the few critical user journeys (e.g. logging in, publishing a debate). Ask before adding one, and don't duplicate coverage from lower levels.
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
