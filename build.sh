#!/usr/bin/env bash
set -e

echo "=== [1/4] Installing backend dependencies ==="
cd backend
npm install

echo "=== [2/4] Installing frontend dependencies ==="
cd ../frontend
npm install

echo "=== [3/4] Building frontend ==="
npm run build

echo "=== [4/4] Building backend (TypeScript) ==="
cd ../backend
npm run build

echo "=== Generating Prisma client ==="
npx prisma generate

echo "=== Pushing database schema ==="
npx prisma db push --skip-generate

echo "=== Seeding database ==="
node -e "require('./dist/seed.js')" 2>/dev/null || npx ts-node src/seed.ts 2>/dev/null || echo "Seed already done or skipped."

echo "=== Running embedding backfill ==="
node -e "require('./dist/backfill.js')" 2>/dev/null || npx ts-node src/backfill.ts 2>/dev/null || echo "Backfill already done or skipped."

echo "=== Build complete! ==="
