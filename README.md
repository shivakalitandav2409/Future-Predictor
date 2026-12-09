# AstraVeda — AI Vedic Astrology Platform

AstraVeda is a full-stack AI Vedic astrology platform built for the **Cloudflare Pages + Functions + D1 + R2 + KV + Workers AI** stack, combining:
- **Deterministic Vedic Astrology Engine** (`src/astrology/`, powered by MIT-licensed `astronomy-engine`)
- **Chart-Aware AI Astrologer** (`src/server/ai-provider.ts`)
- **Verified Astrologer Marketplace, Wallet & Subscriptions** (`src/server/routes/marketplace.ts`, `payments.ts`)
- **RBAC Admin Console** (`src/server/routes/admin.ts`)

## Quick Start
```bash
npm install
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run build
npm run dev:cf
```

See [SETUP.md](SETUP.md) and [DEPLOYMENT.md](DEPLOYMENT.md) for full details.
