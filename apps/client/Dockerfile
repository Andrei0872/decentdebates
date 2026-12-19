# syntax=docker/dockerfile:1.7

ARG NODE_IMAGE=node:24.21.0-bookworm-slim

FROM ${NODE_IMAGE} AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /repo

# `out/json` holds only manifests + the pruned lockfile (cached install layer),
# `out/full` holds the sources.
FROM base AS prune
COPY . .
# turbo's version comes from the root package.json (pinned exactly there).
RUN pnpm dlx turbo@$(node -p "require('./package.json').devDependencies.turbo") prune client --docker

FROM base AS build
COPY --from=prune /repo/out/json/ .
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm install --frozen-lockfile --store-dir /pnpm/store
COPY --from=prune /repo/out/full/ .
# Inlined into the browser bundle, so one image per environment. No defaults:
# `next.config.ts` validates them, so a missing one fails the build.
ARG NEXT_PUBLIC_API_SERVER_URL
ARG NEXT_PUBLIC_WEBSOCKET_SERVER_URL
RUN NEXT_OUTPUT=standalone pnpm turbo run build --filter client

FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
# The standalone server binds to $HOSTNAME, which Docker sets to the container
# ID.
ENV HOSTNAME=0.0.0.0
WORKDIR /app
# The standalone output traces only the server's files; static assets and
# `public` are copied next to it.
COPY --from=build --chown=node:node /repo/apps/client/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/client/.next/static ./apps/client/.next/static
COPY --from=build --chown=node:node /repo/apps/client/public ./apps/client/public
USER node
EXPOSE 3000
CMD ["node", "apps/client/server.js"]
