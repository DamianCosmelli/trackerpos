#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
OUTPUT_DIR="${OUTPUT_DIR:-$ROOT_DIR/dist}"
IMAGE="trackerpos:vps-amd64"
PLATFORM="linux/amd64"
ARCHIVE="$OUTPUT_DIR/trackerpos-amd64.tar.gz"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker CLI is required to build and export TrackerPOS." >&2
  exit 1
fi

if ! command -v gzip >/dev/null 2>&1; then
  echo "gzip is required to compress the exported image." >&2
  exit 1
fi

mkdir -p "$OUTPUT_DIR"
archive_tmp="$(mktemp "$OUTPUT_DIR/.trackerpos-amd64.XXXXXX.tar.gz")"
trap 'rm -f -- "$archive_tmp"' EXIT

docker buildx build \
  --platform "$PLATFORM" \
  --tag "$IMAGE" \
  --load \
  "$ROOT_DIR"

actual_platform="$(docker image inspect --format '{{.Os}}/{{.Architecture}}' "$IMAGE")"
if [[ "$actual_platform" != "$PLATFORM" ]]; then
  echo "Expected $IMAGE to target $PLATFORM, found $actual_platform." >&2
  exit 1
fi

docker save "$IMAGE" | gzip -c > "$archive_tmp"
mv -f -- "$archive_tmp" "$ARCHIVE"
trap - EXIT

printf 'Exported %s to %s\n' "$IMAGE" "$ARCHIVE"
