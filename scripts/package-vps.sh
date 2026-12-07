#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
OUTPUT_DIR="${OUTPUT_DIR:-$ROOT_DIR/dist}"
IMAGE_ARCHIVE="$OUTPUT_DIR/trackerpos-amd64.tar.gz"
PACKAGE_ARCHIVE="$OUTPUT_DIR/trackerpos-vps.tar.gz"

required_files=(
  "$ROOT_DIR/docker-compose.vps.yml"
  "$ROOT_DIR/Caddyfile"
  "$ROOT_DIR/.env.example"
  "$ROOT_DIR/scripts/load-app-image.sh"
  "$IMAGE_ARCHIVE"
)

for file in "${required_files[@]}"; do
  if [[ ! -f "$file" ]]; then
    echo "Required deployment file not found: $file" >&2
    exit 1
  fi
done

for tool in cp chmod mktemp tar; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "Required command not found: $tool" >&2
    exit 1
  fi
done

mkdir -p "$OUTPUT_DIR"
staging_dir="$(mktemp -d "${TMPDIR:-/tmp}/trackerpos-vps.XXXXXX")"
archive_tmp="$(mktemp "$OUTPUT_DIR/.trackerpos-vps.XXXXXX.tar.gz")"
cleanup() {
  rm -rf -- "$staging_dir"
  rm -f -- "$archive_tmp"
}
trap cleanup EXIT

package_dir="$staging_dir/trackerpos-vps"
mkdir -p "$package_dir/images" "$package_dir/scripts"
cp "$ROOT_DIR/docker-compose.vps.yml" "$package_dir/"
cp "$ROOT_DIR/Caddyfile" "$package_dir/"
cp "$ROOT_DIR/.env.example" "$package_dir/"
cp "$ROOT_DIR/scripts/load-app-image.sh" "$package_dir/scripts/"
cp "$IMAGE_ARCHIVE" "$package_dir/images/"
chmod 755 "$package_dir/scripts/load-app-image.sh"

tar -czf "$archive_tmp" -C "$staging_dir" trackerpos-vps
mv -f -- "$archive_tmp" "$PACKAGE_ARCHIVE"
trap - EXIT
cleanup

printf 'Created VPS deployment package: %s\n' "$PACKAGE_ARCHIVE"
