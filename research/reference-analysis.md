# Reference Product Analysis: Reva AI, AstroSage Kundli, and Astrotalk

> **Methodology & Epistemic Hygiene:** This document distinguishes **Observed Facts** (directly observed via REA browser/HTML inspection of public endpoints and verified public documentation) from **Inferences / Design Assumptions**. No authentication, payment gates, or private endpoints were bypassed.

---

## 1. Reva AI (`https://revaastro.in/`)

### Observed Facts
- **Identity & Positioning:** Operated by Mohalla Tech Pvt. Ltd.; title `"Reva — Your AI Astrologer"`, tagline `"Available 24/7. No judgement. Real guidance."`
- **Technical Architecture (Observed):** Client-rendered React Native Web SPA (`#root` flex container, `#111111` dark background, PWA manifest support via `localStorage` flag, `interactive-widget=resizes-content`, `overscroll-behavior: none` to keep chat scroll inside message lists).
- **Core Capabilities (Observed & Documented):**
  - 24/7 conversational AI Vedic astrologer supporting 1-on-1 chat across career, love/marriage, finances, and family.
  - Kundli-aware responses using user birth details (date, time, place), Lagna, Nakshatras, and Dasha periods.
  - Bilingual support (English, Hindi) and daily rituals/Choghadiya/remedy guidance.
  - Trial-to-subscription / coin-based monetization for extended AI chat.

### Strengths
- Mobile-first, chat-centric UX that removes intimidation from complex Vedic charts.
- Dark, modern aesthetic that feels contemporary rather than cluttered.
- Low-friction onboarding straight into a conversational assistant.

### Usability Issues & Gaps to Improve
- Purely chat-first interfaces can hide underlying chart data (users cannot easily inspect North/South Indian charts, D9, or full Dasha tables).
- Opaque coin/credit consumption during chats creates anxiety if token/message limits are not transparent.
- Lack of human astrologer escalation when a user wants a live consultation.

### Features to Adopt in AstraVeda
- Persistent, multi-thread, birth-chart-aware AI Astrologer chat with suggested prompts, message timestamps, copy/regenerate/save actions, and explicit astrological grounding (citing the exact planetary/dasha placements used).

---

## 2. AstroSage Kundli (`https://www.astrosage.com/`)

### Observed Facts
- **Title & Positioning:** `"AI Astrology - Free Online Horoscope & AI-Powered Online Astrologer"`.
- **Navigation (Observed):** Top-level links include `Rashifal`, `Kundli`, `Rashifal 2027`, `Horoscope 2027`, `Today Horoscope`, `Calendar 2027`, `Chat with Astrologer`, `Wallet (₹ 0)`, `Sign In / Sign Up`, `AstroSage Cloud`, and 12 zodiac sign quick links (`Aries` through `Pisces`), plus regional language switchers.
- **Core Capabilities (Observed & Documented):**
  - **Kundli Generation:** Birth chart by date, time, and place; North Indian & South Indian chart styles; Shodashvarga (16 divisional charts including Navamsa D9); planetary positions, degrees, Nakshatra, Pada, retrograde status, Shadbala, Ashtakvarga, Bhava Chalit.
  - **Doshas:** Mangal Dosha, Kaal Sarp Dosha, Shani Sade Sati.
  - **Dasha Systems:** Vimshottari Dasha (Mahadasha, Antardasha, Pratyantardasha, etc.) and Yogini Dasha.
  - **Kundli Matching (Guna Milan):** 36-point Ashtakoota system (Varna, Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakoot, Nadi) + Manglik compatibility + Navamsa evaluation.
  - **Panchang:** Tithi, Vara, Nakshatra, Yoga, Karana, Sunrise/Sunset, Rahu Kaal, Yamagandam, Gulika Kalam, Abhijit Muhurta, Choghadiya.
  - **Reports:** Downloadable PDF Kundli reports and saved cloud profiles (`AstroSage Cloud`).

### Strengths
- Comprehensive, mathematically grounded Vedic astrology feature depth.
- Dual chart styles (North & South Indian) respecting regional Indian preferences.
- Free core tools (Kundli, Panchang, Guna Milan) driving high organic utility.

### Usability Issues & Gaps to Improve
- Dense, legacy multi-portal web UI (`www.`, `panchang.`, `varta.`) with inconsistent navigation and heavy ad/popup clutter.
- Steep learning curve for newcomers who see raw tables without guided AI explanation.
- Mobile responsiveness is fragmented across legacy `.asp` pages.

### Features to Adopt in AstraVeda
- Deterministic Vedic calculation engine (Lahiri Ayanamsha, sidereal longitudes, houses, Nakshatras, Vimshottari Dasha, D9 Navamsa, Ashtakoota Guna Milan, Manglik check, Panchang, Sunrise/Sunset) rendered with clean, responsive SVG North & South Indian charts and PDF export.

---

## 3. Astrotalk (`https://astrotalk.com/`)

### Observed Facts
- **Title & Positioning:** `"Free Online Astrology Predictions by Best Astrologer"`.
- **Navigation (Observed):** Prominent action links for `/chat-with-astrologer`, `/talk-to-astrologer`, `/free-astrology-chat`, `/horoscope/daily-horoscope` (plus tomorrow, yesterday, weekly, monthly, yearly), `/planetary-transit-2027`, `/freekundli`, `/matchmaking`, `/compatibility`, and calculators (Sun Sign, Rising/Ascendant, Numerology, Atmakaraka & Darakaraka).
- **Core Capabilities (Observed & Documented):**
  - **Astrologer Marketplace:** Verified experts across Vedic, Tarot, Numerology, Vastu, Palmistry; profiles with ratings, reviews, experience, languages, and specialties.
  - **Consultation Modes:** Chat, Voice Call, and Video Call, plus live-streamed public sessions.
  - **Wallet & Pricing:** Pre-paid digital wallet with UPI/card/netbanking top-up; per-minute rates (typically ₹15–₹50+/min); introductory free first session; transaction logs and consultation history.

### Strengths
- Clear marketplace discovery with rich filtering (category, language, price, rating, availability).
- Familiar prepaid wallet + transparent per-minute/session pricing model.
- Strong trust signals (verified badges, ratings, review counts).

### Usability Issues & Gaps to Improve
- Aggressive promotional popups and upsell banners.
- Per-minute metering without clear pre-session budget caps can surprise users.
- Disconnected experience between free Kundli tools and paid astrologer consultations (users often re-explain birth details).

### Features to Adopt in AstraVeda
- Unified Astrologer Marketplace with verified profiles, search & multi-facet filters, scheduled bookings + instant chat, persistent consultation chat history, astrologer portal (availability, bookings, earnings), and a secure Razorpay-ready prepaid wallet + subscription tiers with an auditable ledger.
