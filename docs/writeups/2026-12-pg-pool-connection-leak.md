# Postgres connection leak: API hangs after ten bad requests

## Commit

`cb1a208b81bc74cb708717ddcb991a061e85e212` on `pg-pool-leak-repro` (`docs: add a drill for the leaked Postgres connection`). The branch still has the bug; the fix is `eba077f` on `ui-redesign`.

## Repro steps

1. Check the branch out in a separate worktree and copy the uncommitted env files:

   ```bash
   git worktree add ../decentdebates-pool-leak pg-pool-leak-repro
   cp apps/api/.env.local ../decentdebates-pool-leak/apps/api/
   cd ../decentdebates-pool-leak
   ```

2. Start the prod-local stack (API, notification worker and client in containers, plus the o11y stack). It uses the same host ports as dev, so stop dev's datastores first:

   ```bash
   pnpm run docker:down
   pnpm run start:prod:containers -d --wait
   ```

3. Open Grafana at `http://localhost:3030`, with `env=prod-local`, the time range set to the last 15 minutes and refresh to 10s:
   - Dependencies: `http://localhost:3030/d/dependencies`, panels "Pool connections in use" and "Requests waiting for a connection"
   - Services (RED): `http://localhost:3030/d/red`, panel "Server error ratio (5xx)"

4. Send a baseline request every second:

   ```bash
   API=http://localhost:3001/api
   while sleep 1; do curl -s -o /dev/null -m 5 -w '%{http_code} %{time_total}s\n' "$API/debates"; done
   ```

5. In another terminal, send ten requests with an empty tag filter, 20 seconds apart:

   ```bash
   API=http://localhost:3001/api
   BAD="$API/debates?q=$(printf '{"tags_match":"any"}' | base64)"
   for i in $(seq 10); do curl -s -o /dev/null -w "$i: %{http_code}\n" "$BAD"; sleep 20; done
   ```

   Each returns 500 and leaks one connection. "Pool connections in use" climbs one step per request. After the tenth, the baseline requests time out (`000`), because every later `pool.connect()` waits for a free connection.

6. Clean up:

   ```bash
   pnpm run docker:prod-local:down
   cd ../decentdebates
   git worktree remove ../decentdebates-pool-leak
   ```
