#!/usr/bin/env bash
set -e

echo "=== [1/6] Installing backend dependencies ==="
cd backend
npm install --include=dev

echo "=== [2/6] Installing sharp for Linux ==="
npm install --platform=linux --arch=x64 sharp || echo "Sharp install skipped"

echo "=== [3/6] Building backend (TypeScript) ==="
npm run build

echo "=== [4/6] Generating Prisma client ==="
npx prisma generate

echo "=== [5/6] Pushing database schema ==="
npx prisma db push --skip-generate

echo "=== [6/6] Seeding & backfilling ==="
node dist/seed.js 2>/dev/null || echo "Seed skipped (already done or not needed)"
node dist/backfill.js 2>/dev/null || echo "Backfill skipped (already done or not needed)"

echo "=== Build complete! ==="
