# Lab deployment

Compose projects for the lab VMs. Each host includes the fragments in [`../compose`](../compose) it runs, and overrides them for the lab in `compose.override.yaml`, which Compose loads automatically. The overrides reset the fragments' profiles, so everything in a host's project runs.

| Host | Fragments | Overrides |
|---|---|---|
| `app` (`10.10.10.11`) | `datastores.yml`, `app.yml`, `o11y-agents.yml` | App images from GHCR by tag, no published Postgres/Redis/OTLP ports, `restart: unless-stopped`, memory limits, lab config, collector exporting to `monitoring`, node-exporter in the host network |
| `monitoring` (`10.10.10.12`) | `o11y-backends.yml` | `restart: unless-stopped`, memory limits, Tempo's OTLP port published, required Grafana admin password |

## Files on a VM

The paths are relative, so a VM needs the same layout as the repository:

```
compose/
deploy/<host>/        compose.yaml, compose.override.yaml, .env
infra/o11y/           the configs the host's services mount
```

Config is committed: every variable a container gets is declared in the fragments or the override. The only file not in git is `.env`, written by the deploy (mode `0600`) from the `.env.example` next to it:

| Host | `.env` holds |
|---|---|
| `app` | `GIT_SHA` (the image tag being deployed), `POSTGRES_PASSWORD`, `COOKIE_SECRET` |
| `monitoring` | `GRAFANA_ADMIN_PASSWORD` |

## Commands

From `deploy/<host>/` on the VM, with `.env` in place:

```bash
docker compose pull
docker compose up -d    # `migrate` runs to completion before the apps start
docker compose config  # the resolved configuration
```

Rollback: set `GIT_SHA` to the previous tag and run the same commands.
