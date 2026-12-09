import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import { calculateCurrentTransits, calculateKundli } from '@astrology/index';
import type { BirthProfileInput } from '@shared/types';
import { useBirth } from '../lib/birthContext';
import { BirthProfileForm } from '../components/BirthProfileForm';
import { KundliChartSvg } from '../components/KundliChartSvg';
import { Badge, Card } from '../components/ui/Primitives';

const TOOL_LIST = [
  { id: 'rashi', title: 'Rashi Calculator', desc: 'Find your sidereal Moon Sign (Janma Rashi).' },
  { id: 'nakshatra', title: 'Nakshatra Calculator', desc: 'Calculate your birth star, Pada & Nakshatra Lord.' },
  { id: 'lagna', title: 'Lagna (Ascendant) Calculator', desc: 'Compute rising sign & degree at exact birth time.' },
  { id: 'dasha', title: 'Vimshottari Dasha Calculator', desc: 'Explore 120-year Mahadasha & Antardasha cycles.' },
  { id: 'planets', title: 'Planetary Position Calculator', desc: 'Inspect sidereal longitudes, retrograde & dignity.' },
  { id: 'navamsa', title: 'Navamsa (D9) Calculator', desc: 'Generate your D9 divisional chart.' },
  { id: 'transits', title: 'Planetary Transit Explorer', desc: 'View live sidereal planetary positions (Gochar).' },
] as const;

type ToolId = (typeof TOOL_LIST)[number]['id'];

export default function ToolsPage() {
  const { profile, setProfile, clearAllData } = useBirth();
  const [activeTool, setActiveTool] = useState<ToolId>('rashi');
  const [localProfile, setLocalProfile] = useState<BirthProfileInput | null>(profile);

  const chart = useMemo(() => {
    const target = localProfile ?? profile;
    return target ? calculateKundli(target) : null;
  }, [localProfile, profile]);

  const transits = useMemo(() => calculateCurrentTransits('lahiri'), []);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <Badge tone="gold">
          <Wrench className="h-3.5 w-3.5" /> 10 Free Vedic Calculators
        </Badge>
        <h1 className="mt-2 text-4xl font-bold text-white">Astrology Tools Hub</h1>
        <p className="mt-1 text-sm text-slate-300">
          Every calculator shares the same deterministic ephemeris engine—zero duplicate logic.
        </p>
      </div>

      {/* Tool Selector Grid (7 inline + 3 dedicated page links = 10 tools) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {TOOL_LIST.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTool(t.id)}
            className={`rounded-2xl border p-4 text-left transition ${
              activeTool === t.id
                ? 'border-gold-400 bg-gold-500/15 text-white'
                : 'border-slate-800 bg-[#080c1e]/80 text-slate-300 hover:border-gold-500/40'
            }`}
          >
            <div className="font-semibold text-gold-300">{t.title}</div>
            <div className="mt-1 text-xs text-slate-400">{t.desc}</div>
          </button>
        ))}

        <Link to="/kundli" className="rounded-2xl border border-slate-800 bg-[#080c1e]/80 p-4 hover:border-gold-500/40">
          <div className="font-semibold text-gold-300">Birth Kundli Generator →</div>
          <div className="mt-1 text-xs text-slate-400">Full D1, D9, Aspects & Yogas.</div>
        </Link>
        <Link to="/matching" className="rounded-2xl border border-slate-800 bg-[#080c1e]/80 p-4 hover:border-gold-500/40">
          <div className="font-semibold text-gold-300">Kundli Matching →</div>
          <div className="mt-1 text-xs text-slate-400">36-point Ashtakoota Guna Milan.</div>
        </Link>
        <Link to="/panchang" className="rounded-2xl border border-slate-800 bg-[#080c1e]/80 p-4 hover:border-gold-500/40">
          <div className="font-semibold text-gold-300">Panchang Calculator →</div>
          <div className="mt-1 text-xs text-slate-400">Tithi, Nakshatra, Sunrise & Rahu Kaal.</div>
        </Link>
      </div>

      {activeTool !== 'transits' && (
        <Card>
          <BirthProfileForm
            initialProfile={localProfile ?? profile}
            submitLabel="Calculate"
            onReset={() => {
              setLocalProfile(null);
              clearAllData();
            }}
            onSubmit={(data) => {
              setLocalProfile(data);
              setProfile(data);
            }}
          />
        </Card>
      )}

      {activeTool === 'transits' ? (
        <Card>
          <h2 className="mb-4 text-2xl font-bold text-white">Live Sidereal Planetary Transits (Lahiri)</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {transits.map((t) => (
              <div key={t.planet} className="rounded-xl bg-[#050816]/80 p-3.5 border border-slate-800">
                <div className="font-semibold text-gold-300">
                  {t.planet} {t.isRetrograde ? '(Retrograde)' : ''}
                </div>
                <div className="text-white">{t.sign} ({t.signDegree.toFixed(2)}°)</div>
                <div className="text-xs text-slate-400">{t.nakshatra} • Pada {t.pada}</div>
              </div>
            ))}
          </div>
        </Card>
      ) : chart ? (
        <Card className="animate-fade-up">
          {activeTool === 'rashi' && (
            <div>
              <h2 className="text-2xl font-bold text-white">Your Janma Rashi (Moon Sign): {chart.moonSign}</h2>
              <p className="mt-2 text-sm text-slate-300">Sun Sign: {chart.sunSign} • Ephemeris: {chart.meta.ephemerisVersion}</p>
            </div>
          )}
          {activeTool === 'nakshatra' && (
            <div>
              <h2 className="text-2xl font-bold text-white">
                Janma Nakshatra: {chart.janmaNakshatra} (Pada {chart.janmaPada})
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Nakshatra Lord: {chart.placements.find((p) => p.planet === 'Moon')?.nakshatraLord}
              </p>
            </div>
          )}
          {activeTool === 'lagna' && (
            <div>
              <h2 className="text-2xl font-bold text-white">
                Lagna (Ascendant): {chart.ascendant ? `${chart.ascendant.sign} (${chart.ascendant.signDegree.toFixed(2)}°)` : 'Unavailable (Birth time unknown)'}
              </h2>
              {chart.ascendant && (
                <p className="mt-2 text-sm text-slate-300">
                  Lagna Nakshatra: {chart.ascendant.nakshatra} (Pada {chart.ascendant.pada})
                </p>
              )}
            </div>
          )}
          {activeTool === 'dasha' && (
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">Vimshottari Mahadasha Periods</h2>
              {chart.vimshottariDasha.map((d) => (
                <div key={d.planet} className="flex justify-between rounded-lg bg-[#050816]/70 px-3 py-2 text-sm">
                  <span className="font-semibold text-gold-300">{d.planet}</span>
                  <span className="font-mono text-xs text-slate-300">{d.startDate} → {d.endDate}</span>
                </div>
              ))}
            </div>
          )}
          {activeTool === 'planets' && (
            <div className="grid gap-3 sm:grid-cols-3">
              {chart.placements.map((p) => (
                <div key={p.planet} className="rounded-xl bg-[#050816]/70 p-3 text-sm border border-slate-800">
                  <div className="font-semibold text-gold-300">{p.planet} {p.isRetrograde ? '(R)' : ''}</div>
                  <div className="text-white">{p.sign} {p.signDegree.toFixed(2)}°</div>
                  <div className="text-xs text-slate-400">{p.nakshatra} P{p.pada} • {p.dignity}</div>
                </div>
              ))}
            </div>
          )}
          {activeTool === 'navamsa' && (
            <div className="flex justify-center">
              <KundliChartSvg chart={chart} style="north" useNavamsa title="Navamsa (D9) Chart" />
            </div>
          )}
        </Card>
      ) : null}
    </div>
  );
}
