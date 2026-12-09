# AstraVeda Architecture

## System Overview
AstraVeda is a full-stack TypeScript application designed for the Cloudflare Pages & Workers runtime.

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router v6, TanStack Query, Zod.
- **Backend:** Cloudflare Pages Functions (`functions/api/[[route]].ts`) powered by Hono.
- **Database:** Cloudflare D1 (SQLite) with versioned SQL migrations in `migrations/`.
- **Storage & Caching:** Cloudflare R2 for generated PDFs/assets; Cloudflare KV for rate limiting and Panchang/horoscope caching.
- **AI Layer:** Provider-agnostic `AIProvider` interface supporting Cloudflare Workers AI, OpenAI-compatible/Gemini APIs, and an explicit Development Mock provider (disabled in production unless explicitly opted in).
- **Astrology Engine:** Pure TypeScript module (`src/astrology/`) built on `astronomy-engine` (MIT license) — zero native binaries, zero Node.js `fs` dependencies, 100% deterministic.

## Directory Structure
```text
├── functions/api/[[route]].ts   # Cloudflare Pages Functions entrypoint
├── migrations/                  # D1 SQL schema & seed migrations
├── research/                    # REA reference analysis & PRD
├── src/
│   ├── shared/                  # Brand config, Zod schemas, shared types
│   ├── astrology/               # Deterministic Vedic calculation engine
│   ├── server/                  # Hono routes, auth, AI, Razorpay, D1 repository
│   └── client/                  # React SPA, design system, charts, pages
├── tests/                       # Vitest unit/API tests & Playwright E2E
├── wrangler.jsonc               # Cloudflare bindings & Pages config
└── package.json
```
