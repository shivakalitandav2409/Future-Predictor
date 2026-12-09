import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  ChevronDown,
  Compass,
  HeartHandshake,
  MessageSquareText,
  MoonStar,
  Sparkles,
  Sun,
  Wrench,
} from 'lucide-react';
import {
  calculateCurrentTransits,
  calculatePanchang,
  RASHI_PROFILES,
  ZODIAC_SIGNS,
} from '@astrology/index';
import { useBirth } from '../lib/birthContext';
import { BirthProfileForm } from '../components/BirthProfileForm';
import { Badge, Button, Card } from '../components/ui/Primitives';

const FAQS = [
  {
    q: 'Do I need an account or payment to use AstraVeda?',
    a: 'No. AstraVeda is 100% free with zero login, zero signup, and zero paywalls. Enter your birth details and immediately explore your Kundli, Dasha, Panchang, Compatibility, and AI Astrologer.',
  },
  {
    q: 'How are planetary positions calculated?',
    a: 'All planetary longitudes, Nakshatras, Ascendant, Dashas, and Panchang elements are computed deterministically in your browser using astronomical ephemeris math (astronomy-engine, Lahiri Ayanamsha by default)—never guessed by an AI model.',
  },
  {
    q: 'What if I do not know my exact birth time?',
    a: 'Check "Unknown birth time" in the form. AstraVeda will compute your Moon sign, Sun sign, Nakshatra, and planetary degrees while transparently omitting Ascendant and house placements.',
  },
  {
    q: 'Is my birth information stored on a server?',
    a: 'No. Your birth details remain in your current browser session memory unless you explicitly opt in to "Remember on this device", and you can wipe everything with one click.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { profile, setProfile, rememberOnDevice, setRememberOnDevice, clearAllData } = useBirth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayPanchang = useMemo(
    () => calculatePanchang(todayStr, 28.6139, 77.209, 'Asia/Kolkata'),
    [todayStr]
  );
  const transits = useMemo(() => calculateCurrentTransits('lahiri'), []);

  return (
    <div className="space-y-20 pb-20">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden pt-16 sm:pt-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div className="animate-fade-up">
            <Badge tone="gold" className="mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              100% Free • No Login Required • Sidereal Jyotish
            </Badge>
            <h1 className="font-display text-5xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
              Discover Your <span className="gold-gradient-text">Cosmic Blueprint</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">
              Explore your Kundli, decode planetary influences and understand your astrological journey with your
              personal AI astrologer.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/kundli">
                <Button size="lg">Generate My Kundli</Button>
              </Link>
              <Link to="/ai-astrologer">
                <Button size="lg" variant="secondary">
                  Ask AI Astrologer
                </Button>
              </Link>
            </div>
          </div>

          {/* Animated Celestial Orbital Illustration */}
          <div className="relative mx-auto flex h-72 w-72 items-center justify-center sm:h-96 sm:w-96" aria-hidden="true">
            <div className="absolute inset-0 rounded-full border border-gold-500/25 animate-orbit-slow">
              <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-gold-400 shadow-[0_0_12px_#f3d06b]" />
            </div>
            <div className="absolute inset-8 rounded-full border border-indigo-400/25 animate-orbit-reverse">
              <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-indigo-300 shadow-[0_0_10px_#818cf8]" />
            </div>
            <div className="absolute inset-16 rounded-full border border-purple-400/25 animate-orbit-slow">
              <span className="absolute top-1/2 -right-1.5 h-2 w-2 -translate-y-1/2 rounded-full bg-purple-300" />
            </div>
            <div className="glass-card flex h-28 w-28 flex-col items-center justify-center rounded-full border-gold-400/40 text-center">
              <Sun className="h-8 w-8 text-gold-400" />
              <span className="mt-1 font-display text-xs font-semibold uppercase tracking-widest text-gold-300">
                Jyotish AI
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Instant Birth Chart Generator */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6" id="birth-generator">
        <Card className="animate-fade-up">
          <div className="mb-5">
            <Badge tone="gold">Instant Calculation</Badge>
            <h2 className="mt-2 text-3xl font-bold text-white">Enter Birth Details — See Results Immediately</h2>
            <p className="mt-1 text-sm text-slate-300">
              No account needed. Your details populate Kundli, Dasha, Personalised Horoscope, and AI Astrologer.
            </p>
          </div>
          <BirthProfileForm
            initialProfile={profile}
            showRememberOption
            rememberOnDevice={rememberOnDevice}
            onToggleRemember={setRememberOnDevice}
            onReset={clearAllData}
            submitLabel="Generate My Kundli"
            onSubmit={(data) => {
              setProfile(data);
              navigate('/kundli');
            }}
          />
        </Card>
      </section>

      {/* 3 & 4. AI Astrologer & Kundli Features */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="glass-card-hover">
            <MessageSquareText className="h-8 w-8 text-gold-400" />
            <h3 className="mt-4 text-2xl font-bold text-white">AI Personal Astrologer</h3>
            <p className="mt-2 text-sm text-slate-300">
              Ask about career, marriage, wealth, or current Dasha. Powered by free Cloudflare Workers AI with a
              deterministic rule-based Jyotish fallback.
            </p>
            <Link to="/ai-astrologer" className="mt-4 inline-block text-sm font-semibold text-gold-300">
              Open AI Chat →
            </Link>
          </Card>

          <Card className="glass-card-hover">
            <Compass className="h-8 w-8 text-gold-400" />
            <h3 className="mt-4 text-2xl font-bold text-white">Complete Kundli & Dasha</h3>
            <p className="mt-2 text-sm text-slate-300">
              Interactive North & South Indian charts, clickable planet & house meanings, D9 Navamsa, Graha Drishti
              aspects, Yogas, and 3-level Vimshottari Dasha.
            </p>
            <Link to="/kundli" className="mt-4 inline-block text-sm font-semibold text-gold-300">
              Explore Kundli →
            </Link>
          </Card>

          <Card className="glass-card-hover">
            <HeartHandshake className="h-8 w-8 text-gold-400" />
            <h3 className="mt-4 text-2xl font-bold text-white">Guna Milan Matching</h3>
            <p className="mt-2 text-sm text-slate-300">
              Free 36-point Ashtakoota compatibility breakdown and traditional Manglik analysis for two birth charts.
            </p>
            <Link to="/matching" className="mt-4 inline-block text-sm font-semibold text-gold-300">
              Check Compatibility →
            </Link>
          </Card>
        </div>
      </section>

      {/* 5, 6 & 7. Today's Panchang + Daily Horoscope + Tools */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-gold-300">
                <Calendar className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase tracking-wider">Today's Panchang (New Delhi)</span>
              </div>
              <Link to="/panchang" className="text-xs font-semibold text-gold-300 hover:underline">
                Change Location →
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div><div className="text-xs text-slate-400">Vara</div><div className="font-semibold text-white">{todayPanchang.vara}</div></div>
              <div><div className="text-xs text-slate-400">Tithi</div><div className="font-semibold text-white">{todayPanchang.tithi.paksha} {todayPanchang.tithi.name}</div></div>
              <div><div className="text-xs text-slate-400">Nakshatra</div><div className="font-semibold text-white">{todayPanchang.nakshatra.name}</div></div>
              <div><div className="text-xs text-slate-400">Yoga</div><div className="font-semibold text-white">{todayPanchang.yoga}</div></div>
              <div><div className="text-xs text-slate-400">Sunrise / Sunset</div><div className="font-semibold text-white">{todayPanchang.sunrise} / {todayPanchang.sunset}</div></div>
              <div><div className="text-xs text-slate-400">Rahu Kaal</div><div className="font-semibold text-white">{todayPanchang.rahuKaal}</div></div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-gold-300">
                <MoonStar className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase tracking-wider">Live Sidereal Transits</span>
              </div>
              <Link to="/tools" className="inline-flex items-center gap-1 text-xs font-semibold text-gold-300 hover:underline">
                <Wrench className="h-3.5 w-3.5" /> All 10 Tools →
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2.5 text-xs">
              {transits.slice(0, 6).map((t) => (
                <div key={t.planet} className="rounded-xl bg-[#050816]/70 p-2.5 border border-slate-800/80">
                  <div className="font-semibold text-gold-300">{t.planet} {t.isRetrograde ? '(R)' : ''}</div>
                  <div className="text-white">{t.sign}</div>
                  <div className="text-slate-400">{t.signDegree.toFixed(1)}°</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* 8. 12 Zodiac Sign Cards */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-3xl font-bold text-white">Twelve Rashi Signs</h2>
            <p className="text-sm text-slate-400">Click any sign to read its Daily, Weekly, Monthly, or Yearly Horoscope.</p>
          </div>
          <Link to="/horoscope" className="text-sm font-semibold text-gold-300">View All →</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {ZODIAC_SIGNS.map((sign) => {
            const info = RASHI_PROFILES[sign];
            return (
              <Link key={sign} to={`/horoscope?rashi=${sign}`}>
                <Card className="glass-card-hover p-4 text-center">
                  <div className="text-2xl text-gold-400">{info.symbol}</div>
                  <div className="mt-1 font-semibold text-white">{sign}</div>
                  <div className="text-xs text-slate-400">{info.sanskrit}</div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 10. How It Works */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6">
        <h2 className="mb-6 text-center text-3xl font-bold text-white">How AstraVeda Works</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['1. Enter Birth Details', 'Provide date, time (or unknown-time), and searchable birthplace city.'],
            ['2. Deterministic Ephemeris', 'Browser calculates exact sidereal Lahiri positions, houses, Nakshatras, and Dasha.'],
            ['3. Explore & Ask AI', 'Click planets/houses interactively or ask the AI Astrologer grounded in your chart.'],
          ].map(([title, desc]) => (
            <Card key={title}>
              <h3 className="text-xl font-bold text-gold-300">{title}</h3>
              <p className="mt-2 text-sm text-slate-300">{desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 11. FAQ */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6">
        <h2 className="mb-6 text-center text-3xl font-bold text-white">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => (
            <Card key={item.q} className="p-4">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between text-left font-semibold text-white"
              >
                <span>{item.q}</span>
                <ChevronDown className={`h-4 w-4 text-gold-400 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === idx && <p className="mt-2 text-sm text-slate-300">{item.a}</p>}
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
