# API Documentation

All endpoints are served under `/api/*` via `functions/api/[[route]].ts` (Hono).

- **Health:** `GET /api/health`
- **Auth:** `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/verify-email`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/sessions`, `DELETE /api/auth/sessions/:id`, `PATCH /api/auth/profile`, `POST /api/auth/consents`, `GET /api/auth/export-data`, `DELETE /api/auth/account`
- **Astrology:** `GET /api/geo/search`, `GET/POST /api/profiles`, `DELETE /api/profiles/:id`, `GET /api/kundli/:profileId`, `POST /api/kundli/calculate`, `POST /api/compatibility/guna-milan`, `GET /api/panchang`, `GET /api/transits`, `GET /api/horoscope`, `GET/POST /api/reports`, `DELETE /api/reports/:id`
- **AI Astrologer:** `GET /api/ai/status`, `GET/POST /api/ai/conversations`, `GET/DELETE /api/ai/conversations/:id`, `POST /api/ai/conversations/:id/messages`, `POST /api/ai/messages/:id/save`, `GET /api/ai/saved`
- **Marketplace:** `GET /api/astrologers`, `GET /api/astrologers/:slug`, `GET/POST /api/bookings`, `PATCH /api/bookings/:id`, `GET/POST /api/bookings/:id/messages`, `POST /api/bookings/:id/video-token`, `POST /api/bookings/:id/review`, `GET /api/astrologer-portal/me`, `PUT /api/astrologer-portal/profile`
- **Payments & Subscriptions:** `GET /api/wallet`, `GET /api/plans`, `GET /api/subscriptions/me`, `POST /api/subscriptions/subscribe`, `POST /api/subscriptions/cancel`, `POST /api/coupons/validate`, `POST /api/payments/orders`, `POST /api/payments/verify`, `POST /api/payments/webhook`
- **Admin (`admin` | `super_admin`):** `GET /api/admin/analytics`, `/api/admin/users`, `/api/admin/astrologers`, `/api/admin/bookings`, `/api/admin/payments`, `/api/admin/reviews`, `/api/admin/blog`, `/api/admin/coupons`, `/api/admin/feature-flags`, `/api/admin/settings`, `/api/admin/audit-logs`
