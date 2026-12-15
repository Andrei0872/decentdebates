# Lab deployment: gaps

What deploying the app to the lab VMs (`app`, `monitoring`) needs, besides building images in CI and pulling them on the VMs. Related: [`image-delivery-practices.md`](image-delivery-practices.md), [`lab-follow-ups.md`](lab-follow-ups.md) (section 3).

| Gap | Why it matters |
|---|---|
| **Client image + `NEXT_PUBLIC_*`** | There is no client Dockerfile. Next.js inlines `NEXT_PUBLIC_*` at build time, which conflicts with "build once, promote the same image". Options: build one image per environment, or inject config at runtime |
| **Deploy trigger** | GitHub-hosted runners can't reach the lab. First: run the Ansible playbook from the Mac. Later: a self-hosted runner with `environment: lab`, no jobs from fork pull requests. Auto-pullers like Watchtower skip health gating, migration ordering and controlled rollback |
| **Migrations as a separate step** | `docker compose run --rm migrate` to completion before `up -d`. Schema changes as expand/contract, so old code keeps working during a rollout or rollback |
| **Secrets and config** | `COOKIE_SECRET`, the DB password and the GHCR pull token (`read:packages`, unless the packages are public). `ansible-vault`, rendered into the host's `.env` on the VM (mode `0600`); never in images or the repo in plaintext. Non-secret config is committed (step 2) |
| **Prod compose hygiene** | No published DB/Redis ports (Docker's port publishing bypasses ufw), `restart: unless-stopped`, memory/CPU limits, log rotation, named volumes |
| **Reverse proxy and TLS** | Caddy in front of the client and API, with SSE settings (no response buffering, long timeouts). The Socket.IO port 3002 also has to go through it |
| **Health-gated deploy and rollback** | After `up -d`, poll `/api/ready` (Ansible `uri` with `until`/`retries`); on failure, redeploy the previous SHA. Record the deployed SHA on the VM (e.g. in the `.env`) |
| **Cross-VM networking** | Decide the telemetry direction: the agent collector on `app` pushing (remote write) to `monitoring` is simpler than Prometheus scraping across VMs. Open only those ports between the VMs |
| **Persistent data** | Postgres volume backups and a restore drill (P0 in `production-plan.md`); Grafana and Prometheus data. The VMs are immutable, so state must survive a rebuild |
| **Post-deploy check** | `load-tests/smoke.js` against the lab after every deploy |

## Steps

1. **Per-host compose projects.** Done: fragments in `compose/`, host projects in `deploy/app` and `deploy/monitoring` (see [`deploy/README.md`](../deploy/README.md)).
2. **Env files: config committed, only secrets and the image tag out of git.** Done: every container variable is declared in the committed overrides (`compose.override.yaml`, loaded automatically, with the fragments' profiles reset); `.env` (gitignored, written by the deploy) holds the secrets and `GIT_SHA`. The tag is a deploy parameter for now; committing it is the GitOps model (see step 12).
3. **Image workflow.** GitHub Actions on push to `main`: build `migrate`, `api`, `notification-worker`, push to GHCR tagged with the plain short SHA (no `sha-` prefix: the deploy uses `GIT_SHA` as both the tag and `service.version`). Practices in [`image-delivery-practices.md`](image-delivery-practices.md).
4. **Ansible deploy playbook, run from the Mac.** Copy `compose/`, `deploy/<host>/` and `infra/o11y/`; render `.env` from vault plus the tag; `docker compose pull`, `up -d`; wait on `/api/ready`; on failure, redeploy the previous tag; run `load-tests/smoke.js`.
5. **Client image with runtime config.** Client Dockerfile; same-origin relative URLs for browser code; a server-only internal API URL (e.g. `API_INTERNAL_URL=http://api:3001/api`) for server components; skip `@t3-oss/env-nextjs` validation during `next build` and validate at container start. Add the `client` service to `compose/app.yml`.
6. **Caddy.** Reverse proxy and TLS in front of the client and API, one origin for `/`, `/api` and Socket.IO; SSE settings (no response buffering, long timeouts). Then: unpublish the API's 3001/3002, `SESSION_COOKIE_SECURE` back to the default (true), `TRUST_PROXY_HOPS=1`, and network segmentation (an `edge` network for Caddy/client/API, an `internal: true` network for the API/worker/Postgres/Redis).
7. **Docker log rotation on the VMs.** `daemon.json` defaults (`max-size`, `max-file`) for the containers without their own `logging:` options, set where the VMs are provisioned (`homelab` repo).
8. **`host.name` on telemetry.** Needed once a second VM runs exporters (e.g. node-exporter on `monitoring`): the scraped `instance` values would collide (`plan-status.md`, item 4).
9. **Self-hosted runner.** Steps 3–4 triggered by a merge to `main` ([`lab-follow-ups.md`](lab-follow-ups.md), section 3).
10. **Postgres backups and a restore drill** (P0 in [`production-plan.md`](production-plan.md)).
11. **File-mounted secrets.** Compose `secrets:` and the `*_FILE` convention instead of env files, so secrets don't show in `docker inspect` or the process environment.
12. **Deploy/config repo (GitOps).** With Argo CD or a second environment: per-environment overlays, image tags (bumped by CI or Renovate), non-secret config and encrypted secrets move to a dedicated repo, so the deployed version is in git and tag bumps don't land on this repo's `main`. The app repo keeps code, Dockerfiles, image CI and the base manifests; `homelab` keeps the platform (VMs, network, k3s).

After step 1, the first `docker:up` recreates the dev containers on the new default network; the old network can be removed with `docker network rm decentdebates_decent_debates_dev`.
