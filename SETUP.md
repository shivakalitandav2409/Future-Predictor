# Local Setup Guide

## Prerequisites
- Node.js 20+ (verified on v22.23.5)
- npm 10+
- Wrangler CLI (included in `devDependencies`)

## Steps
1. **Install dependencies:** `npm install`
2. **Configure local secrets:** `cp .dev.vars.example .dev.vars`
3. **Apply D1 database migrations locally:** `npm run db:migrate:local`
4. **Build frontend:** `npm run build`
5. **Run full-stack Cloudflare Pages dev server:** `npm run dev:cf` (serves at `http://localhost:8788`)
6. **Run tests:**
   - Unit & engine tests: `npm test`
   - Typecheck: `npm run typecheck`
   - E2E Playwright (with `npm run dev:cf` running): `npm run test:e2e`
