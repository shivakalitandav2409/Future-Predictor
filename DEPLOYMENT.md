# Cloudflare Deployment Guide

## 1. Provision Cloudflare Resources
```bash
npx wrangler d1 create astraveda-db
npx wrangler kv namespace create KV
npx wrangler r2 bucket create astraveda-assets
```
Update `database_id` and `kv_namespaces[0].id` in `wrangler.jsonc`.

## 2. Apply Production D1 Migrations
```bash
npm run db:migrate:remote
```

## 3. Configure Production Environment Variables & Secrets
In Cloudflare Pages Dashboard -> Settings -> Environment Variables (Production):
- Set `APP_ENV=production`
- Set `ALLOW_DEV_MOCK_AI=false`
- Set `PAYMENT_MODE=live` (once Razorpay keys are configured)
- Add secrets: `SESSION_SECRET`, `OPENAI_API_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`.

## 4. Deploy
- **Git Integration:** Connect repository to Cloudflare Pages with build command `npm run build` and output directory `dist`.
- **CLI Deploy:** `npm run build && npx wrangler pages deploy dist`

## 5. Custom Domain & Troubleshooting
- Add your custom domain in Cloudflare Pages -> Custom Domains (SSL/TLS is provisioned automatically).
- If D1 tables are missing in production, re-run `npx wrangler d1 migrations apply astraveda-db --remote`.
- If AI returns `503 AI_PROVIDER_NOT_CONFIGURED`, verify `AI_PROVIDER` (`workers_ai` or `openai`) and `OPENAI_API_KEY` or `[ai]` binding.
