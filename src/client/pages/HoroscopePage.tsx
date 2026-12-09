import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { calculateCurrentTransits, RASHI_PROFILES, ZODIAC_SIGNS } from '@astrology/index';
import { useBirth } from '../lib/birthContext';
import { Badge, Button, Card } from '../components/ui/Primitives';

const PERIOD_THEMES: Record<'daily' | 'weekly' | 'monthly' | 'yearly', string> = {
  daily: 'Today favors mindful pacing, clear communication, and grounded decisions.',
  weekly: 'This week highlights steady progress in key commitments and relational clarity.',
  monthly: 'This month rewards long-term planning, skill consolidation, and balanced energy.',
  yearly: 'This year invites purposeful growth, ethical alignment, and patient discipline.',
};

export default function HoroscopePage() {
  const [params, setParams] = useSearchParams();
  const { chart, profile } = useBirth();
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('daily');
  const selectedRashi = params.get('rashi');

  const transits = useMemo(() => calculateCurrentTransits('lahiri'), []);
  const moonTransit = transits.find((t) => t.planet === 'Moon')!;
  const jupiterTransit = transits.find((t) => t.planet === 'Jupiter')!;

  const visibleSigns = selectedRashi
    ? ZODIAC_SIGNS.filter((s) => s.toLowerCase() === selectedRashi.toLowerCase())
    : [...ZODIAC_SIGNS];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge tone="gold">12 Rashis • Sidereal Transits</Badge>
          <h1 className="mt-2 text-4xl font-bold text-white">Vedic Horoscopes</h1>
          <p className="mt-1 text-sm text-slate-300">
            Moon currently transiting <strong>{moonTransit.sign}</strong> • Jupiter in <strong>{jupiterTransit.sign}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((p) => (
            <Button key={p} size="sm" variant={period === p ? 'primary' : 'secondary'} onClick={() => setPeriod(p)}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </Button>
          ))}
          {selectedRashi && (
            <Button size="sm" variant="ghost" onClick={() => setParams({})}>
              Show All 12 Signs
            </Button>
          )}
        </div>
      </div>

      {/* Personalised Horoscope Card */}
      <Card className="border-gold-400/35">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="emerald">Personalised From Birth Chart</Badge>
            {chart ? (
              <div className="mt-2 space-y-1 text-sm text-slate-200">
                <div className="text-lg font-bold text-white">
                  {profile?.fullName || 'Your'} Moon Sign: {chart.moonSign} ({chart.janmaNakshatra})
                </div>
                <p>
                  Active Dasha: <strong>{chart.activeDasha?.mahadasha} / {chart.activeDasha?.antardasha}</strong>. With the
                  transit Moon in <strong>{moonTransit.sign}</strong>, align daily actions with your{' '}
                  {RASHI_PROFILES[chart.moonSign]?.element} element temperament.
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-300">
                Enter your birth details in Kundli to see a personalised transit & Dasha reading alongside general Rashi
                horoscopes.
              </p>
            )}
          </div>
          {!chart && (
            <Link to="/kundli">
              <Button size="sm">Enter Birth Details</Button>
            </Link>
          )}
        </div>
      </Card>

      {/* General 12 Rashi Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visibleSigns.map((sign) => {
          const info = RASHI_PROFILES[sign];
          return (
            <Card key={sign} className="glass-card-hover">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl text-gold-400">{info.symbol}</span>
                  <div>
                    <h2 className="text-2xl font-bold text-white">{sign}</h2>
                    <div className="text-xs text-slate-400">
                      {info.sanskrit} • {info.element} • Lord: {info.lord}
                    </div>
                  </div>
                </div>
                <Badge tone="slate">{period}</Badge>
              </div>
              <p className="mt-3 text-sm text-slate-200">{PERIOD_THEMES[period]}</p>
              <p className="mt-2 text-xs text-slate-400">
                <strong>Core Traits:</strong> {info.traits} ({info.quality}).
              </p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
