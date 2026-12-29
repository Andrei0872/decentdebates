# Moderator activity: O(N^2)

## Commit

`e05283c74217cab2b462d50e40da6a0b0c381f66` (`chore: trim down AGENTS.md`)

## Repro steps

1. Start the prod-local stack (API, notification worker and client in containers, plus the o11y stack). It uses the same host ports as dev, so stop dev's datastores first:

   ```bash
   pnpm run docker:down
   pnpm run start:prod:containers
   ```

2. Seed the load data set into the prod-local Postgres (`localhost:5432`). It truncates every app table first:

   ```bash
   pnpm run seed:load
   ```

3. Open Grafana at `http://localhost:3030`, with `env=prod-local` and the time range set to the last 30 minutes:
   - Services (RED): `http://localhost:3030/d/red`, panel "Latency p95 by route"
   - Node runtime: `http://localhost:3030/d/node-runtime`, panel "Event-loop delay"

4. Log in to the client at `http://localhost:3000` as `load-mod-01`, password `load-test-pass`.

5. Open the moderator activity page (`/activity`). It takes several seconds to load.
