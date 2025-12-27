#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

echo "[1/3] Pull latest code"
git pull

echo "[2/3] Rebuild & restart"
docker compose up -d --build

echo "[3/3] Status"
docker compose ps
