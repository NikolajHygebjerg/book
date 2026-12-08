#!/usr/bin/env bash
set -euo pipefail

if [ -n "${DATABASE_URL_UNPOOLED:-}" ]; then
  npx prisma migrate deploy --url "$DATABASE_URL_UNPOOLED"
else
  npx prisma migrate deploy
fi