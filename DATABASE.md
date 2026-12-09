# Database Documentation (Cloudflare D1)

Migrations live in `migrations/`:
- `0001_init.sql`: 28 normalized tables with foreign keys, `CHECK` constraints, and indexes.
- `0002_seed.sql`: Seed data for subscription plans, categories, 15 geo locations, coupons, feature flags, blog posts, and 3 verified astrologer profiles.

## Backup & Recovery
Use Cloudflare D1 Time Travel / Export:
```bash
npx wrangler d1 export astraveda-db --remote --output=backup.sql
```
Restore via `npx wrangler d1 execute astraveda-db --remote --file=backup.sql`.
