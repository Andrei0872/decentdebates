# Client

This package contains the Next.js client for Decent Debates.

## Environment files

| File | Tracked | Purpose |
|------|---------|---------|
| `.env.development` | yes | API and WebSocket URLs for `next dev` |
| `.env.production` | yes | The same for host production builds (`start:prod:local*`): the prod-local URLs. The Docker image gets them from Compose instead |
| `.env.test` | yes | E2E credentials (seed accounts) and the API URL, loaded by `playwright.config.ts` |
| `.env*.local` | no | Personal overrides |

- `NEXT_PUBLIC_API_SERVER_URL`, `NEXT_PUBLIC_WEBSOCKET_SERVER_URL`: what the browser calls. Inlined at build time, so changing one needs a rebuild, and each environment gets its own image (build args in `compose/app.yml`, CI and `scripts/lab-push.sh`). `src/env.ts` validates them; `next.config.ts` imports it, so an invalid value fails the build.
- `API_INTERNAL_URL`: what server components call, from wherever the Next.js server runs (`http://api:3001/api` inside Compose). Read at runtime; `src/env.server.ts` validates it when the server starts (`src/instrumentation.ts`), and the server exits if it's invalid.

## Development

From the repo root:

```bash
pnpm run dev
```

To run only the client:

```bash
pnpm --filter client run dev
```

Open `http://localhost:3000` in your browser.

## E2E tests

Playwright does **not** start any servers. Before running the suite:

1. Start the full stack from the repo root — `pnpm run dev` (or `pnpm run start:prod:local` for a production build). The client must be reachable at `http://localhost:3000` and the API at the URL in `.env.test.local`.
2. Seed the database — `pnpm run seed` from the root. The specs rely on seed data (e.g. the `history` tag) and on the accounts configured below.
3. Fill in `.env.test.local` (copy from `.env.test.local.example`): `E2E_USERNAME`, `E2E_PASSWORD`, `E2E_MODERATOR_USERNAME`, `E2E_MODERATOR_PASSWORD`, `NEXT_PUBLIC_API_SERVER_URL`.

Then, from the `apps/client` directory:

```bash
pnpm test:e2e
```

(The API E2E suite, `pnpm --filter api test:e2e`, is self-contained by contrast — it starts Docker and bootstraps the app in-process, so it needs no running server.)
