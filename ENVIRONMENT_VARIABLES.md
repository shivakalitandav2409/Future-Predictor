# Environment Variables

| Variable | Required | Description |
| :--- | :--- | :--- |
| `APP_ENV` | Yes | `development` or `production` |
| `APP_URL` | Yes | Public base URL (e.g. `https://astraveda.pages.dev`) |
| `SESSION_SECRET` | Yes (Secret) | 32+ char random secret |
| `AI_PROVIDER` | Yes | `workers_ai`, `openai`, or `mock` (dev only) |
| `ALLOW_DEV_MOCK_AI` | Optional | `true` in local dev, `false` in production |
| `OPENAI_API_KEY` | If `openai` | External LLM API key |
| `OPENAI_BASE_URL` | Optional | Defaults to `https://api.openai.com/v1` |
| `OPENAI_MODEL` | Optional | Model ID (e.g. `gpt-4o-mini` or `@cf/meta/llama-3.1-8b-instruct`) |
| `PAYMENT_MODE` | Yes | `sandbox` or `live` |
| `RAZORPAY_KEY_ID` | If `live` | Razorpay API Key ID |
| `RAZORPAY_KEY_SECRET` | If `live` (Secret) | Razorpay Key Secret for HMAC signature verification |
| `RAZORPAY_WEBHOOK_SECRET` | If `live` (Secret) | Razorpay Webhook HMAC secret |
| `VIDEO_PROVIDER` | Optional | `none`, `livekit`, or `daily` |
| `LIVEKIT_URL` | If `livekit` | LiveKit server WebSocket URL |
| `LIVEKIT_API_KEY` | If `livekit` (Secret) | LiveKit API Key |
| `LIVEKIT_API_SECRET` | If `livekit` (Secret) | LiveKit API Secret |
