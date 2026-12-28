# Lab deployment

Compose projects for the lab VMs. Each host includes the fragments in [`../compose`](../compose) it runs, and overrides them for the lab in `compose.override.yaml`, which Compose loads automatically. The overrides reset the fragments' profiles, so everything in a host's project runs.

| Host | Fragments | Overrides |
|---|---|---|
| `app` (`10.10.10.11`) | `datastores.yml`, `app.yml`, `o11y-agents.yml`, plus Caddy in `compose.yaml` | App images from GHCR by tag, only Caddy's 80/443 published (no client, API, Postgres, Redis or OTLP ports), `restart: unless-stopped`, memory limits, lab config, collector exporting to `monitoring`, node-exporter in the host network |
| `monitoring` (`10.10.10.12`) | `o11y-backends.yml` | `restart: unless-stopped`, memory limits, Tempo's OTLP port published, required Grafana admin password |

## Files on a VM

The paths are relative, so a VM needs the same layout as the repository:

```
compose/
deploy/<host>/        compose.yaml, compose.override.yaml, .env
infra/<service>/      the configs the host's services mount (`infra/o11y/…`, `infra/caddy/`)
```

Config is committed: every variable a container gets is declared in the fragments or the override. The only file not in git is `.env`, written by the deploy (mode `0600`) from the `.env.example` next to it:

| Host | `.env` holds |
|---|---|
| `app` | `GIT_SHA` (the image tag being deployed), `POSTGRES_PASSWORD`, `COOKIE_SECRET` |
| `monitoring` | `GRAFANA_ADMIN_PASSWORD` |

## Reaching the app

Caddy (`infra/caddy/Caddyfile`) terminates TLS and routes by hostname:

| URL | To |
|---|---|
| `https://app.decentdebates.internal` | `client:3000` |
| `https://api.decentdebates.internal` | `api:3001`, and `/socket.io/*` to `api:3002` |

Port 80 redirects to HTTPS. The certificates come from Caddy's internal CA (`local_certs`): public CAs don't issue for `.internal`. The CA lives in the `caddy_data` volume; recreating that volume creates a new root certificate, which has to be trusted again.

One-time setup on the Mac:

```bash
# Name resolution
echo '10.10.10.11 app.decentdebates.internal api.decentdebates.internal' | sudo tee -a /etc/hosts

# After the first deploy, which saves the root certificate: trust it system-wide
# (Safari, Chrome and k6 use the keychain; Firefox has its own store)
sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain deploy/ansible/lab-caddy-root.crt
```

## Deploy from the Mac

`deploy/ansible/` deploys both hosts, `monitoring` first. For each host it syncs `compose/`, `deploy/<host>/` and the host's configs under `infra/` (`compose_project_configs` in `group_vars`), writes `.env` from ansible-vault, pulls the images and runs `docker compose up -d`, then restarts the services whose config files changed, and waits until the host is ready: `https://api.decentdebates.internal/api/ready` on `app` (through Caddy, verified against Caddy's root certificate, which the deploy saves to `deploy/ansible/lab-caddy-root.crt`), Grafana's `/api/health` on `monitoring`. It doesn't roll back: to roll back, deploy the previous tag (see [`../docs/drills/rollbacks.md`](../docs/drills/rollbacks.md) for what that does and doesn't restore).

```bash
pnpm run lab:deploy -e git_sha=<tag>
pnpm run lab:deploy -e git_sha=<tag> --check --diff    # dry run
pnpm run lab:deploy --limit monitoring                 # monitoring only, no tag needed
```

The sync deletes files on the VM that aren't in the repository, except `.env`.

`pnpm run lab:seed` empties the database's tables and loads the load-test data (`packages/db/data/seeds-load`), in a one-off container from the deployed `migrate` image. It refuses to run unless the inventory sets `seed_allowed: true`, as it does for the lab (`group_vars/all/main.yml`).

One-time setup on the Mac:

```bash
# The vault password, read by deploy/ansible/vault-keychain.sh
security add-generic-password -a "$USER" -s decentdebates-ansible-vault -w

cd deploy/ansible
ansible-vault create group_vars/app/vault.yml         # vault_postgres_password, vault_cookie_secret
ansible-vault create group_vars/monitoring/vault.yml  # vault_grafana_admin_password
```

Once a host is running, the vault must hold the values in its current `.env`: Postgres reads `POSTGRES_PASSWORD` only when it creates its volume, and a new `COOKIE_SECRET` signs every user out.

## Commands on a VM

By hand, from `deploy/<host>/` on the VM, with `.env` in place:

```bash
docker compose pull
docker compose up -d    # `migrate` runs to completion before the apps start
docker compose config  # the resolved configuration
```

Rollback: set `GIT_SHA` to the previous tag and run the same commands.

## Images built from the Mac

CI pushes an image set for every commit on `main`, tagged with its short SHA. To try a change on the lab without waiting for CI, `pnpm run lab:push` builds the images on a remote amd64 builder and pushes them tagged `local-<sha>` (`-dirty` with uncommitted changes to tracked files). Deploy one with `pnpm run lab:deploy -e git_sha=<that tag>`. `local-*` tags are for iterating, not releases.

The builder runs on `monitoring`: the lab host has no Docker, and builds on `app` would skew its load tests. The Mac is arm64, so a local amd64 build would be emulated and slow. One-time setup on the Mac:

```bash
docker buildx create --name lab --driver docker-container ssh://ops@10.10.10.12
echo <token> | docker login ghcr.io -u <github user> --password-stdin   # token with write:packages
```

`LAB_BUILDER` selects another builder.
