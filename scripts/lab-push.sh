#!/usr/bin/env bash
# Usage: pnpm run lab:push
#
# Builds the images on a remote amd64 builder and pushes them to GHCR, for
# iterating on the lab without waiting for CI. The tag starts with `local-` so
# it is never mistaken for an image CI built from a commit. One-time setup is in
# deploy/README.md.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

BUILDER="${LAB_BUILDER:-lab}"
REGISTRY="ghcr.io/andrei0872"

if ! docker buildx inspect "$BUILDER" >/dev/null 2>&1; then
  echo "Builder '$BUILDER' not found. See the one-time setup in deploy/README.md." >&2
  exit 1
fi

TAG="local-$(git rev-parse --short=7 HEAD)"
# Only changes to tracked files mark the tag dirty, so untracked notes don't.
if ! git diff --quiet HEAD; then
  TAG="$TAG-dirty"
fi

IMAGES=(
  "migrate:packages/db/Dockerfile"
  "api:apps/api/Dockerfile"
  "notification-worker:apps/notification-worker/Dockerfile"
)

build() {
  local name="$1" dockerfile="$2" tag="$3"
  shift 3
  echo "Building $name:$tag on $BUILDER"
  docker buildx build \
    --builder "$BUILDER" \
    --platform linux/amd64 \
    --file "$dockerfile" \
    --build-arg "GIT_SHA=$TAG" \
    --tag "$REGISTRY/decentdebates-$name:$tag" \
    "$@" \
    --push \
    .
}

for entry in "${IMAGES[@]}"; do
  build "${entry%%:*}" "${entry#*:}" "$TAG"
done

# The browser's API URLs are baked in, so the client is built per environment.
# Same values as the `images` job in .github/workflows/ci.yml.
build client apps/client/Dockerfile "$TAG-lab" \
  --build-arg NEXT_PUBLIC_API_SERVER_URL=https://api.decentdebates.internal/api \
  --build-arg NEXT_PUBLIC_WEBSOCKET_SERVER_URL=wss://api.decentdebates.internal

echo "Pushed $TAG. Deploy it with GIT_SHA=$TAG in deploy/app/.env."
