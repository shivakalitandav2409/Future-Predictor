import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  Check,
  Compass,
  Download,
  HeartHandshake,
  MessageSquareText,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { BRAND_CONFIG } from '@shared/brand';
import { apiFetch } from '../lib/api';
import { exportKundliPdf } from '../lib/pdfExport';
import type { ChartResult, ChartStyle } from '@shared/types';
import { BirthProfileForm } from '../components/BirthProfileForm';
import { KundliChartSvg } from '../components/KundliChartSvg';
import { Badge, Button, Card, Input, LoadingSpinner } from '../components/ui/Primitives';

export function HomePage() {
  return (
    <div>
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6">
          <Badge tone="gold" className="mb-5">
            <Sparkles className="h-3.5 w-3.5" />
            Sidereal Lahiri Astronomy + Chart-Aware AI + Verified Astrologers
          </Badge>
          <h1 className="font-display text-5xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
            Vedic Wisdom Meets <span className="gold-gradient-text">Precision AI</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300">
            {BRAND_CONFIG.description}
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link to="/signup">
              <Button size="lg">Create Free Birth Chart</Button>
            </Link>
            <Link to="/ai-astrologer">
              <Button size="lg" variant="secondary">
                Explore AI Astrologer
              </Button>
            </Link>
            <Link to="/astrologers">
              <Button size="lg" variant="ghost">
                Browse Human Astrologers →
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <MessageSquareText className="h-8 w-8 text-gold-400" />
            <h3 className="mt-4 text-2xl font-bold text-white">Personal AI Astrologer</h3>
            <p className="mt-2 text-sm text-slate-300">
              Converse 24/7 with an AI assistant grounded in your actual calculated Lagna, Moon Nakshatra, D9 Navamsa,
              and active Vimshottari Dasha—never hallucinated coordinates.
            </p>
            <Link to="/ai-astrologer" className="mt-4 inline-block text-sm font-semibold text-gold-400">
              Try AI Astrologer →
            </Link>
          </Card>

          <Card>
            <Compass className="h-8 w-8 text-gold-400" />
            <h3 className="mt-4 text-2xl font-bold text-white">Precision Kundli & Panchang</h3>
            <p className="mt-2 text-sm text-slate-300">
              North & South Indian charts, 36-point Ashtakoota Guna Milan, Manglik analysis, Vimshottari Dasha
              timelines, Daily Panchang, and downloadable PDF reports.
            </p>
            <Link to="/kundli" className="mt-4 inline-block text-sm font-semibold text-gold-400">
              Generate Kundli →
            </Link>
          </Card>

          <Card>
            <Users className="h-8 w-8 text-gold-400" />
            <h3 className="mt-4 text-2xl font-bold text-white">Verified Astrologer Marketplace</h3>
            <p className="mt-2 text-sm text-slate-300">
              Filter Vedic Jyotish Acharyas by specialty, language, rating, and price. Book chat or scheduled sessions
              with transparent prepaid wallet billing.
            </p>
            <Link to="/astrologers" className="mt-4 inline-block text-sm font-semibold text-gold-400">
              View Astrologers →
            </Link>
          </Card>
        </div>
      </section>
    </div>
  );
}

export function PublicKundliPage() {
  const [chart, setChart] = useState<ChartResult | null>(null);
  const [nativeName, setNativeName] = useState('');
  const [style, setStyle] = useState<ChartStyle>('north');
  const [loading, setLoading] = useState(false);

  const handleCalculate = async (profile: any) => {
    setLoading(true);
    try {
      const res = await apiFetch<{ chart: ChartResult }>('/api/kundli/calculate', {
        method: 'POST',
        body: JSON.stringify({ profile }),
      });
      setNativeName(profile.fullName);
      setChart(res.chart);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <Badge tone="gold">Instant Sidereal Calculator</Badge>
        <h1 className="mt-2 text-4xl font-bold text-white">Free Vedic Kundli Generator</h1>
        <p className="mt-2 text-slate-300">
          Computed deterministically using Lahiri Ayanamsha and astronomical ephemeris. Sign up to save multiple charts.
        </p>
      </div>

      <Card className="mb-8">
        <BirthProfileForm onSubmit={handleCalculate} submitLabel="Generate Kundli" isSubmitting={loading} />
      </Card>

      {chart && (
        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-2xl font-bold text-white">{nativeName} — Birth Chart</h2>
                <p className="text-xs text-slate-400">
                  Lagna: {chart.ascendant ? `${chart.ascendant.sign} (${chart.ascendant.signDegree.toFixed(2)}°)` : 'Unknown time'} •
                  Moon: {chart.moonSign} • Nakshatra: {chart.janmaNakshatra} (Pada {chart.janmaPada})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant={style === 'north' ? 'primary' : 'secondary'}
                  onClick={() => setStyle('north')}
                >
                  North Indian
                </Button>
                <Button
                  size="sm"
                  variant={style === 'south' ? 'primary' : 'secondary'}
                  onClick={() => setStyle('south')}
                >
                  South Indian
                </Button>
                <Button size="sm" variant="secondary" onClick={() => exportKundliPdf(nativeName, chart)}>
                  <Download className="h-4 w-4" /> PDF
                </Button>
              </div>
            </div>

            <div className="mt-6 grid gap-8 md:grid-cols-2">
              <KundliChartSvg chart={chart} style={style} title="Rashi Chart (D1)" />
              <KundliChartSvg chart={chart} style={style} useNavamsa title="Navamsa Chart (D9)" />
            </div>
          </Card>

          <Card>
            <h3 className="mb-4 text-xl font-bold text-white">Planetary Placements</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 text-xs uppercase text-gold-300">
                  <tr>
                    <th className="py-2 pr-4">Planet</th>
                    <th className="py-2 pr-4">Sign</th>
                    <th className="py-2 pr-4">Degree</th>
                    <th className="py-2 pr-4">House</th>
                    <th className="py-2 pr-4">Nakshatra</th>
                    <th className="py-2 pr-4">Dignity</th>
                    <th className="py-2">Navamsa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {chart.placements.map((p) => (
                    <tr key={p.planet}>
                      <td className="py-2.5 pr-4 font-semibold text-white">
                        {p.planet} {p.isRetrograde && <Badge tone="sky">R</Badge>}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-200">{p.sign}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-slate-300">{p.signDegree.toFixed(2)}°</td>
                      <td className="py-2.5 pr-4 text-slate-300">{p.house ? `H${p.house}` : '—'}</td>
                      <td className="py-2.5 pr-4 text-slate-300">
                        {p.nakshatra} ({p.pada})
                      </td>
                      <td className="py-2.5 pr-4 text-slate-300">{p.dignity}</td>
                      <td className="py-2.5 text-slate-300">{p.navamsaSign}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export function PublicHoroscopePage() {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('daily');
  const { data, isLoading } = useQuery({
    queryKey: ['horoscope', period],
    queryFn: () => apiFetch<{ horoscopes: any[] }>(`/api/horoscope?period=${period}`),
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge tone="gold">12 Rashis</Badge>
          <h1 className="mt-2 text-4xl font-bold text-white">Vedic Horoscopes</h1>
          <p className="mt-1 text-slate-300">Sidereal transit-informed guidance across all 12 zodiac signs.</p>
        </div>
        <div className="flex gap-2">
          {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((p) => (
            <Button key={p} size="sm" variant={period === p ? 'primary' : 'secondary'} onClick={() => setPeriod(p)}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data?.horoscopes.map((h) => (
            <Card key={h.rashi}>
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-gold-300">{h.rashi}</h3>
                <Badge tone="slate">{period}</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-200">{h.summary}</p>
              <div className="mt-4 space-y-1.5 text-xs text-slate-400">
                <div><span className="font-semibold text-slate-200">Career:</span> {h.career}</div>
                <div><span className="font-semibold text-slate-200">Love:</span> {h.love}</div>
                <div><span className="font-semibold text-slate-200">Finance:</span> {h.finance}</div>
                {h.traditional_lucky_color && (
                  <div className="pt-1 text-gold-300/80">
                    Lucky Color: {h.traditional_lucky_color} • Lucky #: {h.traditional_lucky_number}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function PublicPanchangPage() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [city, setCity] = useState({ name: 'New Delhi, India', lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' });

  const { data: geo } = useQuery({
    queryKey: ['geo-panchang'],
    queryFn: () => apiFetch<{ locations: any[] }>('/api/geo/search'),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['panchang', date, city.lat, city.lon, city.tz],
    queryFn: () =>
      apiFetch<{ panchang: any }>(
        `/api/panchang?date=${date}&lat=${city.lat}&lon=${city.lon}&timezone=${encodeURIComponent(city.tz)}`
      ),
  });

  const p = data?.panchang;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <Badge tone="gold"><Calendar className="h-3.5 w-3.5" /> Astronomical Panchang</Badge>
        <h1 className="mt-2 text-4xl font-bold text-white">Daily Vedic Panchang</h1>
        <p className="mt-1 text-slate-300">Calculated from exact Sunrise, Sun & Moon sidereal longitudes.</p>
      </div>

      <Card className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <label className="block space-y-1.5">
            <span className="block text-xs font-medium uppercase tracking-wider text-slate-300">Location</span>
            <select
              value={city.name}
              onChange={(e) => {
                const found = geo?.locations.find((l) => `${l.city}, ${l.country}` === e.target.value);
                if (found) setCity({ name: e.target.value, lat: found.latitude, lon: found.longitude, tz: found.timezone });
              }}
              className="w-full rounded-xl border border-slate-700/80 bg-cosmic-950/70 px-3.5 py-2.5 text-sm text-slate-100"
            >
              {(geo?.locations ?? [{ id: 'del', city: 'New Delhi', country: 'India' }]).map((l) => (
                <option key={l.id} value={`${l.city}, ${l.country}`}>
                  {l.city}, {l.country}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      {isLoading || !p ? (
        <LoadingSpinner />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Vara (Weekday)', p.vara],
            ['Tithi', `${p.tithi.paksha} ${p.tithi.name} (#${p.tithi.number})`],
            ['Nakshatra', `${p.nakshatra.name} (Pada ${p.nakshatra.pada}, Lord: ${p.nakshatra.lord})`],
            ['Yoga', p.yoga],
            ['Karana', p.karana],
            ['Sunrise / Sunset', `${p.sunrise} / ${p.sunset}`],
            ['Rahu Kaal', p.rahuKaal],
            ['Abhijit Muhurta', p.abhijitMuhurta],
            ['Moon / Sun Rashi', `${p.moonSign} / ${p.sunSign}`],
          ].map(([k, v]) => (
            <Card key={k}>
              <div className="text-xs uppercase tracking-wider text-gold-300">{k}</div>
              <div className="mt-1.5 text-lg font-semibold text-white">{v}</div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function PricingPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['plans'],
    queryFn: () => apiFetch<{ plans: any[] }>('/api/plans'),
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-10 text-center">
        <Badge tone="gold">Transparent Plans</Badge>
        <h1 className="mt-2 text-4xl font-bold text-white">Plans & Subscriptions</h1>
        <p className="mt-2 text-slate-300">Start free, upgrade anytime, or top up your wallet for live astrologer sessions.</p>
      </div>
      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {data?.plans.map((plan) => {
            const feats: string[] = JSON.parse(plan.features_json || '[]');
            return (
              <Card key={plan.id} className="flex flex-col justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-white">{plan.name}</h3>
                  <div className="mt-3 text-3xl font-bold text-gold-300">
                    ₹{plan.price_monthly_inr}
                    <span className="text-sm font-normal text-slate-400"> / month</span>
                  </div>
                  <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
                    {feats.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link to="/dashboard/subscription" className="mt-6 block">
                  <Button className="w-full" variant={plan.price_monthly_inr > 0 ? 'primary' : 'secondary'}>
                    {plan.price_monthly_inr === 0 ? 'Start Free' : 'Choose Plan'}
                  </Button>
                </Link>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function BlogListPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['blog'],
    queryFn: () => apiFetch<{ posts: any[] }>('/api/public/blog'),
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold text-white">Astrology Learning Centre</h1>
      <p className="mt-2 text-slate-300">Guides on Vedic Jyotish, Dasha timing, and astronomical foundations.</p>
      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {data?.posts.map((post) => (
            <Card key={post.id}>
              <Badge tone="gold">{post.category}</Badge>
              <h2 className="mt-3 text-2xl font-bold text-white">{post.title}</h2>
              <p className="mt-2 text-sm text-slate-300">{post.excerpt}</p>
              <Link to={`/blog/${post.slug}`} className="mt-4 inline-block text-sm font-semibold text-gold-400">
                Read Article →
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function BlogDetailPage() {
  const { slug } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ['blog', slug],
    queryFn: () => apiFetch<{ post: any }>(`/api/public/blog/${slug}`),
  });

  if (isLoading) return <LoadingSpinner />;
  const post = data?.post;
  if (!post) return <div className="p-12 text-center text-slate-400">Article not found.</div>;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Badge tone="gold">{post.category}</Badge>
      <h1 className="mt-3 text-4xl font-bold text-white">{post.title}</h1>
      <p className="mt-2 text-xs text-slate-400">By {post.author_name}</p>
      <Card className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-slate-200">{post.content_md}</Card>
    </div>
  );
}

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/public/contact', { method: 'POST', body: JSON.stringify(form) });
    setSent(true);
    setForm({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold text-white">Contact AstraVeda</h1>
      <p className="mt-2 text-slate-300">Questions about accounts, astrologer onboarding, or support.</p>
      <Card className="mt-6">
        {sent ? (
          <div className="text-emerald-300">Thank you! Your message has been recorded in our support queue.</div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            <Input label="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
            <label className="block space-y-1.5">
              <span className="block text-xs font-medium uppercase tracking-wider text-slate-300">Message</span>
              <textarea
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full rounded-xl border border-slate-700/80 bg-cosmic-950/70 p-3 text-sm text-slate-100"
                required
              />
            </label>
            <Button type="submit">Send Message</Button>
          </form>
        )}
      </Card>
    </div>
  );
}

export function StaticInfoPage({ page }: { page: 'about' | 'features' | 'faq' | 'privacy' | 'terms' | 'disclaimer' | 'ai-preview' }) {
  const content: Record<string, { title: string; body: string[] }> = {
    about: {
      title: `About ${BRAND_CONFIG.name}`,
      body: [
        `${BRAND_CONFIG.name} brings together deterministic Vedic astronomy, chart-aware AI guidance, and a vetted astrologer marketplace.`,
        'Every planetary longitude, Nakshatra, Dasha, and Panchang element is computed mathematically—never guessed by an LLM.',
      ],
    },
    features: {
      title: 'Platform Capabilities',
      body: [
        '• Sidereal Kundli (D1 & D9 Navamsa) with Lahiri, Raman, and KP Ayanamsha options.',
        '• North & South Indian SVG charts + PDF Kundli report export.',
        '• 3-level Vimshottari Dasha, 36-point Ashtakoota Guna Milan, and Daily Panchang.',
        '• Chart-aware AI Astrologer with explicit user consent and transparent token tracking.',
        '• Verified Astrologer Marketplace with prepaid wallet, bookings, and persistent consultation chat.',
      ],
    },
    faq: {
      title: 'Frequently Asked Questions',
      body: [
        'Q: Does the AI calculate my birth chart? — No. Our astronomical engine computes your exact sidereal positions first and passes validated JSON to the AI for interpretation.',
        'Q: What if I do not know my exact birth time? — Check "Birth time is unknown". We omit Ascendant and house placements rather than fabricating them.',
        'Q: Is my birth data used to train AI models? — No. Private birth details and chats are never used for model training by default.',
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      body: [
        'We treat birth details, location coordinates, and consultation chats as confidential user data.',
        'AI chart processing and astrologer chart sharing require explicit user consent, which can be revoked at any time in Account Settings.',
        'You can export your complete data or permanently delete your account from the Privacy & Data Deletion settings.',
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      body: [
        'By using AstraVeda, you agree to use astrological insights responsibly and respectfully.',
        'Wallet credits and subscription renewals are governed by transparent pricing shown prior to checkout.',
      ],
    },
    disclaimer: {
      title: 'Astrology Disclaimer',
      body: [
        BRAND_CONFIG.legal.disclaimerShort,
        'Classical Vedic interpretations highlight traditional tendencies and timing cycles; they do not constitute guarantees of future events.',
      ],
    },
    'ai-preview': {
      title: 'AstraVeda AI Astrologer',
      body: [
        'Ask questions about career, marriage, relationships, finances, or current Dasha cycles.',
        'Sign in and attach your saved birth profile so the AI grounds every insight in your actual Lagna, Moon Nakshatra, and planetary transits.',
      ],
    },
  };

  const c = content[page];
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex items-center gap-2 text-gold-400">
        <Shield className="h-5 w-5" />
        <span className="text-xs font-semibold uppercase tracking-wider">{BRAND_CONFIG.name}</span>
      </div>
      <h1 className="mt-2 text-4xl font-bold text-white">{c.title}</h1>
      <Card className="mt-6 space-y-4 text-sm leading-relaxed text-slate-200">
        {c.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        {page === 'ai-preview' && (
          <div className="pt-2">
            <Link to="/dashboard/ai-astrologer">
              <Button>Open AI Astrologer Workspace</Button>
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}
