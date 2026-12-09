-- Seed Data for AstraVeda Development & Verification

-- Subscription Plans
INSERT OR IGNORE INTO subscription_plans (id, slug, name, price_monthly_inr, ai_messages_per_day, birth_profiles_limit, features_json, is_active) VALUES
('plan_free', 'free', 'Celestial Free', 0, 10, 2, '["Kundli D1 & D9 Charts","Daily Panchang & Horoscopes","10 AI Astrologer Questions/day","Ashtakoota Guna Milan"]', 1),
('plan_jyotish', 'jyotish-pro', 'Jyotish Pro', 499, 100, 10, '["Unlimited Kundli & Dasha Timelines","100 AI Astrologer Questions/day","PDF Kundli Report Downloads","Priority Astrologer Booking"]', 1),
('plan_cosmic', 'cosmic-elite', 'Cosmic Elite', 1499, 500, 50, '["500 AI Astrologer Questions/day","50 Saved Birth Profiles","10% Discount on Live Consultations","Full Transit & Compatibility Archives"]', 1);

-- Astrology Categories
INSERT OR IGNORE INTO astrology_categories (id, name, slug, description, is_active) VALUES
('cat_vedic', 'Vedic Jyotish', 'vedic-jyotish', 'Parashari Kundli, Dasha & planetary remedies', 1),
('cat_marriage', 'Marriage & Compatibility', 'marriage-compatibility', 'Guna Milan, Manglik analysis & relationship guidance', 1),
('cat_career', 'Career & Finance', 'career-finance', 'Dashamsa, profession timing & wealth yoga analysis', 1),
('cat_numerology', 'Vedic Numerology', 'vedic-numerology', 'Name & birth-date vibrational analysis', 1),
('cat_vastu', 'Vastu Shastra', 'vastu-shastra', 'Directional harmony for home and workspace', 1);

-- Curated Geo Locations (India & Major Global Hubs)
INSERT OR IGNORE INTO geo_locations (id, city, state, country, latitude, longitude, timezone) VALUES
('geo_del', 'New Delhi', 'Delhi', 'India', 28.6139, 77.2090, 'Asia/Kolkata'),
('geo_bom', 'Mumbai', 'Maharashtra', 'India', 19.0760, 72.8777, 'Asia/Kolkata'),
('geo_blr', 'Bengaluru', 'Karnataka', 'India', 12.9716, 77.5946, 'Asia/Kolkata'),
('geo_maa', 'Chennai', 'Tamil Nadu', 'India', 13.0827, 80.2707, 'Asia/Kolkata'),
('geo_ccu', 'Kolkata', 'West Bengal', 'India', 22.5726, 88.3639, 'Asia/Kolkata'),
('geo_hyd', 'Hyderabad', 'Telangana', 'India', 17.3850, 78.4867, 'Asia/Kolkata'),
('geo_pun', 'Pune', 'Maharashtra', 'India', 18.5204, 73.8567, 'Asia/Kolkata'),
('geo_jpr', 'Jaipur', 'Rajasthan', 'India', 26.9124, 75.7873, 'Asia/Kolkata'),
('geo_vns', 'Varanasi', 'Uttar Pradesh', 'India', 25.3176, 82.9739, 'Asia/Kolkata'),
('geo_amd', 'Ahmedabad', 'Gujarat', 'India', 23.0225, 72.5714, 'Asia/Kolkata'),
('geo_lon', 'London', 'England', 'United Kingdom', 51.5074, -0.1278, 'Europe/London'),
('geo_nyc', 'New York', 'New York', 'United States', 40.7128, -74.0060, 'America/New_York'),
('geo_sfo', 'San Francisco', 'California', 'United States', 37.7749, -122.4194, 'America/Los_Angeles'),
('geo_sin', 'Singapore', 'Singapore', 'Singapore', 1.3521, 103.8198, 'Asia/Singapore'),
('geo_dxb', 'Dubai', 'Dubai', 'United Arab Emirates', 25.2048, 55.2708, 'Asia/Dubai');

-- Coupons
INSERT OR IGNORE INTO coupons (id, code, discount_percent, max_uses, used_count, is_active) VALUES
('coup_welcome', 'ASTRA20', 20, 500, 0, 1),
('coup_jyotish', 'JYOTISH10', 10, 1000, 0, 1);

-- Feature Flags
INSERT OR IGNORE INTO feature_flags (key, enabled, description) VALUES
('ai_astrologer', 1, 'Enable AI Astrologer conversational guidance'),
('astrologer_marketplace', 1, 'Enable human astrologer directory and bookings'),
('kundli_pdf_export', 1, 'Enable downloadable Kundli PDF reports'),
('wallet_recharge', 1, 'Enable wallet recharge and Razorpay sandbox/live checkout');

-- Admin Settings
INSERT OR IGNORE INTO admin_settings (key, value) VALUES
('ai_system_prompt', 'You are AstraVeda AI, a compassionate and rigorous Vedic Jyotish assistant. Always reference the exact calculated planetary positions, Lagna, Nakshatra, and active Dasha provided in the chart context. Never invent planetary positions. Distinguish traditional astrological interpretations from factual certainty, avoid guarantees about marriage, death, or wealth, and never give medical, legal, or financial advice.'),
('default_ayanamsha', 'lahiri'),
('maintenance_mode', 'false');

-- Sample Blog Posts
INSERT OR IGNORE INTO blog_posts (id, slug, title, excerpt, content_md, category, author_name, is_published) VALUES
('post_1', 'understanding-vimshottari-dasha', 'Understanding Vimshottari Dasha: Timing Life Events in Jyotish', 'Learn how the 120-year planetary cycle shapes career, relationships, and inner growth.', '# Understanding Vimshottari Dasha\n\nVimshottari Dasha divides a 120-year human lifespan into nine planetary Mahadashas ruled by Ketu, Venus, Sun, Moon, Mars, Rahu, Jupiter, Saturn, and Mercury.\n\n## Why Your Moon Nakshatra Matters\nYour starting Mahadasha is calculated directly from the Moon''s exact sidereal longitude at birth.', 'Vedic Foundations', 'Acharya Raghavendra', 1),
('post_2', 'north-vs-south-indian-kundli', 'North Indian vs South Indian Kundli Charts Explained', 'Both chart styles display the exact same astronomical placements using different visual geometry.', '# North Indian vs South Indian Charts\n\n- **North Indian (Diamond Chart):** Houses are fixed in position; zodiac signs rotate counter-clockwise starting from the Ascendant in House 1.\n- **South Indian (Square Chart):** Zodiac signs are fixed clockwise starting from Aries (Mesha) in the top-left-adjacent cell; the Ascendant is marked with **Asc**.', 'Chart Reading', 'Dr. Meera Iyer', 1),
('post_3', 'lahiri-ayanamsha-precision', 'Why Sidereal Lahiri Ayanamsha Matters for Accurate Horoscopes', 'Explore the precession of the equinoxes and why Vedic astronomy uses sidereal coordinates.', '# Sidereal vs Tropical Zodiac\n\nDue to axial precession (~50.3 arcseconds per year), the tropical and sidereal zodiacs diverge by roughly 24 degrees today—known as the **Ayanamsha**.', 'Astronomy', 'AstraVeda Research', 1);

-- Demo Astrologer Users & Profiles (password for all demo accounts: AstraVeda!2026)
-- PBKDF2-SHA256 hash format: pbkdf2$100000$<saltHex>$<hashHex> (seeded via API or bootstrap; these are placeholder inactive-password hashes until /api/auth/seed-demo or signup)
INSERT OR IGNORE INTO users (id, email, password_hash, full_name, role, email_verified, is_active) VALUES
('usr_astro_1', 'acharya.dev@astraveda.local', 'seed_locked', 'Acharya Devendra Sharma', 'astrologer', 1, 1),
('usr_astro_2', 'meera.iyer@astraveda.local', 'seed_locked', 'Dr. Meera Iyer', 'astrologer', 1, 1),
('usr_astro_3', 'kabir.sen@astraveda.local', 'seed_locked', 'Kabir Sen', 'astrologer', 1, 1);

INSERT OR IGNORE INTO astrologers (id, user_id, slug, display_name, bio, specialties, languages, experience_years, credentials, price_per_minute_inr, session_price_inr, consultation_modes, rating_avg, review_count, is_verified, is_online, approval_status) VALUES
('ast_1', 'usr_astro_1', 'acharya-devendra-sharma', 'Acharya Devendra Sharma', 'Jyotish Acharya with 14 years of experience in Parashari Kundli, Vimshottari Dasha timing, and career/business Muhurta.', '["Vedic Jyotish","Career & Finance","Muhurta"]', '["English","Hindi","Sanskrit"]', 14, 'Jyotish Acharya (BHU)', 35, 699, '["chat","audio","video"]', 4.9, 128, 1, 1, 'approved'),
('ast_2', 'usr_astro_2', 'dr-meera-iyer', 'Dr. Meera Iyer', 'Specialist in South Indian Kundli analysis, Ashtakoota Guna Milan, Navamsa (D9) compatibility, and relationship counselling.', '["Marriage & Compatibility","Vedic Jyotish"]', '["English","Tamil","Hindi"]', 11, 'PhD in Classical Jyotish', 40, 799, '["chat","audio"]', 4.8, 94, 1, 1, 'approved'),
('ast_3', 'usr_astro_3', 'kabir-sen', 'Kabir Sen', 'Vedic Numerologist and Vastu consultant combining sidereal chart strengths with practical spatial & career alignment.', '["Vedic Numerology","Vastu Shastra","Career & Finance"]', '["English","Bengali","Hindi"]', 8, 'Certified Vastu & Jyotish Practitioner', 25, 499, '["chat"]', 4.7, 61, 1, 0, 'approved');

INSERT OR IGNORE INTO astrologer_availability (id, astrologer_id, day_of_week, start_time, end_time, is_active) VALUES
('av_1', 'ast_1', 1, '10:00', '18:00', 1),
('av_2', 'ast_1', 3, '10:00', '18:00', 1),
('av_3', 'ast_1', 5, '10:00', '18:00', 1),
('av_4', 'ast_2', 2, '09:00', '17:00', 1),
('av_5', 'ast_2', 4, '09:00', '17:00', 1),
('av_6', 'ast_3', 6, '11:00', '19:00', 1);
