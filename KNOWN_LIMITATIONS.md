# Known Limitations & External Configuration

1. **External LLM Provider:** Local development uses the clearly-labeled `dev_mock` provider. Production requires `AI_PROVIDER=workers_ai` (with Cloudflare `[ai]` binding) or `AI_PROVIDER=openai` with `OPENAI_API_KEY`.
2. **Razorpay Live Checkout:** Wallet recharge runs in `PAYMENT_MODE=sandbox` locally with server-side HMAC verification. Live INR payments require `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`.
3. **Audio/Video Consultations:** Consultation chat is fully persistent in D1. Live audio/video rooms require `VIDEO_PROVIDER=livekit` with `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` (returns `503 VIDEO_PROVIDER_NOT_CONFIGURED` otherwise).
4. **Email Delivery (SMTP/Resend):** Email verification and password-reset tokens are persisted in D1 and surfaced in non-production responses for testing; production email delivery requires configuring `RESEND_API_KEY`.
5. **Geocoding:** Includes 15 seeded Indian & global cities in D1 `geo_locations`; additional cities can be added via D1 or an external geocoding API adapter.
