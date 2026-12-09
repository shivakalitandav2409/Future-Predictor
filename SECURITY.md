# Security Architecture

- **Password Hashing:** PBKDF2-SHA256 (100,000 iterations, 16-byte random salt, timing-safe comparison).
- **Sessions:** Opaque 32-byte random tokens stored as SHA-256 hashes in D1; `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookies.
- **Account Lockout & Rate Limiting:** 5 failed login attempts lock account for 15 minutes; KV-backed rate limiting on signup, login, and AI endpoints.
- **RBAC:** Server-side `requireAuth` and `requireRole('admin', 'super_admin')` middleware on all privileged routes.
- **Payment Integrity:** Server-side HMAC-SHA256 verification for Razorpay order signatures and webhooks, plus unique ledger constraints to prevent duplicate wallet credits.
- **Privacy & Consent:** Explicit `user_consents` required before sharing birth chart data with AI; data export and permanent account deletion supported.
- **Headers:** CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.
