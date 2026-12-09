# AstraVeda Core User Journeys

## Journey 1: New User Onboarding -> Birth Profile -> Kundli -> AI Astrologer
1. User lands on `/` (AstraVeda Home) -> clicks **Get Started** or **Generate Free Kundli**.
2. Registers at `/signup` (email, name, password) -> receives verification token/link -> verifies at `/verify-email` -> logs in at `/login` (HttpOnly session cookie).
3. Enters Birth Profile at `/dashboard/birth-profile` (Full Name, Date of Birth, Exact Time or "Unknown Time" toggle, Birthplace search via geocoding -> Lat/Lon/IANA Timezone).
4. Backend validates & stores `birth_profiles` row, runs deterministic Vedic Astrology Engine, and persists `chart_calculations`, `planetary_placements`, and `dasha_periods`.
5. User views `/dashboard/kundli` (switches North/South Indian SVG charts, inspects D1/D9, Nakshatras, Planetary Dignity, and Vimshottari Dasha).
6. User opens `/dashboard/ai-astrologer` -> selects their saved birth profile & gives explicit AI consent -> asks *"What does my current Mahadasha suggest for career growth?"*.
7. Backend injects validated JSON chart summary (Ascendant, Moon, Sun, planets, houses, Nakshatras, active Dasha/Antardasha, current transits) into the AI provider -> AI responds citing exact placements -> conversation & token usage saved to D1.

## Journey 2: Kundli Compatibility (Guna Milan)
1. User creates a second birth profile (e.g., Partner) at `/dashboard/birth-profile`.
2. Navigates to `/dashboard/compatibility` -> selects Profile A and Profile B.
3. Engine computes 36-point Ashtakoota breakdown (Varna, Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakoot, Nadi), Manglik status for both charts, and overall compatibility verdict.
4. User saves the report to `/dashboard/reports` or exports PDF.

## Journey 3: Daily Horoscope & Panchang
1. Public or authenticated user visits `/panchang` or `/dashboard/panchang` -> selects date and city/coordinates.
2. Deterministic astronomy module computes Tithi, Vara, Nakshatra, Yoga, Karana, Sunrise, Sunset, Rahu Kaal, Abhijit Muhurta.
3. User visits `/horoscope` or `/dashboard/horoscope/{daily|weekly|monthly|yearly}` -> views 12 Rashi predictions + personalised transit overlay if logged in with a saved chart.

## Journey 4: Astrologer Discovery -> Wallet Recharge -> Booking -> Consultation
1. User browses `/astrologers` -> filters by Vedic/Tarot/Numerology, language, rating, max price, availability.
2. Clicks an astrologer -> views `/astrologers/:slug` (bio, verified credentials, reviews, pricing, available slots).
3. User recharges wallet at `/dashboard/wallet` (Razorpay test order -> server-side signature verification -> idempotent wallet ledger credit).
4. Books a consultation slot at `/dashboard/bookings` (wallet debit / reservation recorded in `wallet_ledger`).
5. User and Astrologer exchange persistent messages in `/dashboard/bookings/:id/chat`; Audio/Video tab uses LiveKit/Daily provider adapter (shows clear setup-required state if provider keys are absent).

## Journey 5: Astrologer Portal
1. Astrologer logs in -> accesses `/astrologer/portal` -> manages bio, pricing, availability slots, accepts/completes bookings, views earnings and reviews.

## Journey 6: Platform Administration
1. Super Admin / Admin logs in -> accesses `/admin` (server-side RBAC enforced).
2. Reviews KPIs (users, active sessions, revenue, AI token costs), approves/suspends astrologers, publishes horoscopes & blog posts, manages subscription plans & coupons, inspects payments/refunds, toggles feature flags, and audits `audit_logs`.
