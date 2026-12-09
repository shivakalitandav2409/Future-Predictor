# Product Requirements Document (PRD) — AstraVeda

## 1. Product Vision
**AstraVeda** unifies conversational AI Vedic astrology (inspired by Reva AI), deterministic Vedic Kundli/Panchang/Guna Milan calculations (inspired by AstroSage), and a verified Astrologer Marketplace with Wallet & Subscriptions (inspired by Astrotalk) into a single, modern, Cloudflare-native full-stack platform.

## 2. Centralised Brand & Theme Configuration
All brand identity tokens live in `src/shared/brand.ts` (`BRAND_CONFIG`):
- Name: `AstraVeda`
- Tagline: `Ancient Jyotish. Precision Astronomy. Personal AI Guidance.`
- Palette: Deep Midnight Navy (`#060919`, `#0B1128`), Celestial Slate (`#131C3A`), Gold Accents (`#D4AF37`, `#F3D06B`), Starlight Text (`#F8FAFC`, `#94A3B8`).

## 3. Functional Requirements
1. **Public Website (16 pages):** Home, About, Features, AI Astrologer preview, Kundli Generator, Horoscope, Panchang, Astrologer Directory, Astrologer Profile, Pricing & Subscriptions, Blog & Learning Centre, FAQ, Contact, Privacy Policy, Terms & Conditions, Disclaimer.
2. **Authentication & Security:** Sign up, Login, Email Verification, Forgot/Reset Password, Profile, Session Management, Logout. PBKDF2-SHA256 WebCrypto password hashing, HttpOnly/Secure/SameSite=Lax session cookies, RBAC (`user`, `astrologer`, `admin`, `super_admin`), rate limiting, CSRF/XSS/CSP headers, user data export & deletion.
3. **Vedic Astrology Engine (Pure TypeScript, Cloudflare Workers-compatible, MIT/Apache-safe):**
   - Uses `astronomy-engine` (MIT license, zero native deps) for geocentric/topocentric Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Lunar Nodes (mean/true Rahu & Ketu), obliquity, sidereal time, sunrise/sunset.
   - Lahiri (Chitra Paksha) Ayanamsha + configurable Raman/KP Ayanamsha.
   - Whole Sign & Equal/Sripati House systems, Ascendant (Lagna), 12 Rashis, 27 Nakshatras + 4 Padas, planetary dignity (Exalted, Own, Friendly, Neutral, Enemy, Debilitated), retrograde & combustion, conjunctions.
   - Rashi (D1) & Navamsa (D9) charts, North & South Indian SVG renderers.
   - Vimshottari Dasha (Mahadasha, Antardasha, Pratyantardasha), current transits (Gochar).
   - Ashtakoota Guna Milan (36 points) + Manglik Dosha analysis.
   - Daily Panchang (Tithi, Vara, Nakshatra, Yoga, Karana, Sunrise/Sunset, Rahu Kaal, Abhijit Muhurta).
   - Graceful handling of unknown birth time (omits Ascendant/houses and flags approximate fields).
4. **AI Astrologer:**
   - Provider abstraction (`Cloudflare Workers AI`, `OpenAI-compatible / Gemini`, and clearly-labeled `Development Mock Provider` when unconfigured).
   - Injects validated structured JSON chart + Dasha + transit context; never asks LLM to calculate planetary positions.
   - Multi-thread chat, timestamps, edit/regenerate/copy, save responses, suggested questions, token/cost tracking, per-user rate limits, explicit user consent.
5. **Marketplace, Wallet & Subscriptions:**
   - Astrologer directory + filters, booking scheduling/cancellation/rescheduling, persistent consultation chat, LiveKit/Daily audio/video adapter.
   - Razorpay order creation + HMAC-SHA256 signature & webhook verification + idempotent `wallet_ledger` + subscription plans & coupons + dev sandbox mode clearly labeled.
6. **Admin Dashboard:**
   - Protected `/admin` routes for analytics, users, astrologers, categories, horoscopes, blog, bookings, reviews, plans, coupons, payments/refunds, AI config & cost monitoring, feature flags, system settings, and audit logs.
