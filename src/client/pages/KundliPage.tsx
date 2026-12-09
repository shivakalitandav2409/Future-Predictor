import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquareText, Sparkles } from 'lucide-react';
import { HOUSE_MEANINGS, PLANET_MEANINGS } from '@astrology/index';
import { useBirth } from '../lib/birthContext';
import type { AyanamshaType, ChartStyle, HouseSystemType } from '@shared/types';
import { BirthProfileForm } from '../components/BirthProfileForm';
import { KundliChartSvg } from '../components/KundliChartSvg';
import { Badge, Button, Card } from '../components/ui/Primitives';

export default function KundliPage() {
  const {
    profile,
    chart,
    ayanamsha,
    houseSystem,
    rememberOnDevice,
    setProfile,
    setAyanamsha,
    setHouseSystem,
    setRememberOnDevice,
    clearAllData,
  } = useBirth();

  const [style, setStyle] = useState<ChartStyle>('north');
  const [selectedHouse, setSelectedHouse] = useState<number | null>(1);
  const [selectedPlanet, setSelectedPlanet] = useState<string>('Sun');
  const [expandedMaha, setExpandedMaha] = useState<string | null>(null);
  const [editing, setEditing] = useState(!profile);

  const selectedPlacement = chart?.placements.find((p) => p.planet === selectedPlanet);
  const houseInfo = selectedHouse ? HOUSE_MEANINGS[selectedHouse] : null;
  const planetInfo = PLANET_MEANINGS[selectedPlanet];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge tone="gold">Sidereal Vedic Ephemeris</Badge>
          <h1 className="mt-2 text-4xl font-bold text-white">Kundli & Birth Chart Explorer</h1>
        </div>
        {profile && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setEditing(!editing)}>
              {editing ? 'Hide Form' : 'Edit Birth Details'}
            </Button>
            <Link to="/ai-astrologer">
              <Button size="sm">
                <MessageSquareText className="h-4 w-4" /> Ask AI About This Chart
              </Button>
            </Link>
          </div>
        )}
      </div>

      {(!profile || editing) && (
        <Card className="animate-fade-up">
          <BirthProfileForm
            initialProfile={profile}
            showRememberOption
            rememberOnDevice={rememberOnDevice}
            onToggleRemember={setRememberOnDevice}
            onReset={clearAllData}
            submitLabel="Calculate Kundli"
            onSubmit={(data) => {
              setProfile(data);
              setEditing(false);
            }}
          />
        </Card>
      )}

      {chart && profile && (
        <div className="space-y-6 animate-fade-up">
          {/* Summary & Controls */}
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-2xl font-bold text-white">{profile.fullName || 'Your Birth Chart'}</h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge tone="gold">
                    Lagna: {chart.ascendant ? `${chart.ascendant.sign} (${chart.ascendant.signDegree.toFixed(1)}°)` : 'Unknown Time'}
                  </Badge>
                  <Badge tone="sky">Moon: {chart.moonSign}</Badge>
                  <Badge tone="emerald">Nakshatra: {chart.janmaNakshatra} (Pada {chart.janmaPada})</Badge>
                  <Badge tone={chart.manglik.isManglik ? 'rose' : 'slate'}>Manglik: {chart.manglik.severity}</Badge>
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  {profile.birthplace} • Ayanamsha: {chart.meta.ayanamsha} ({chart.meta.ayanamshaValue}°) •{' '}
                  {chart.meta.ephemerisVersion}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Ayanamsha"
                  value={ayanamsha}
                  onChange={(e) => setAyanamsha(e.target.value as AyanamshaType)}
                  className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-xs text-white"
                >
                  <option value="lahiri">Lahiri Ayanamsha</option>
                  <option value="raman">Raman Ayanamsha</option>
                  <option value="kp">KP Ayanamsha</option>
                </select>
                <select
                  aria-label="House System"
                  value={houseSystem}
                  onChange={(e) => setHouseSystem(e.target.value as HouseSystemType)}
                  className="rounded-xl border border-slate-700 bg-[#050816] px-3 py-2 text-xs text-white"
                >
                  <option value="whole_sign">Whole Sign Houses</option>
                  <option value="equal">Equal Houses</option>
                </select>
                <Button size="sm" variant={style === 'north' ? 'primary' : 'secondary'} onClick={() => setStyle('north')}>
                  North Indian
                </Button>
                <Button size="sm" variant={style === 'south' ? 'primary' : 'secondary'} onClick={() => setStyle('south')}>
                  South Indian
                </Button>
              </div>
            </div>

            <div className="mt-6 grid gap-8 md:grid-cols-2">
              <KundliChartSvg
                chart={chart}
                style={style}
                title="Rashi Chart (D1) — Click house or planet"
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
                onSelectPlanet={setSelectedPlanet}
              />
              <KundliChartSvg
                chart={chart}
                style={style}
                useNavamsa
                title="Navamsa Chart (D9)"
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
                onSelectPlanet={setSelectedPlanet}
              />
            </div>
          </Card>

          {/* Interactive House & Planet Interpretation Panel */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gold-300">House Interpretation</span>
                <select
                  value={selectedHouse ?? 1}
                  onChange={(e) => setSelectedHouse(Number(e.target.value))}
                  className="rounded-lg border border-slate-700 bg-[#050816] px-2.5 py-1 text-xs text-white"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                    <option key={h} value={h}>House {h}</option>
                  ))}
                </select>
              </div>
              {houseInfo && (
                <div className="mt-3">
                  <h3 className="text-xl font-bold text-white">{houseInfo.name}</h3>
                  <div className="text-xs text-gold-300">{houseInfo.domain}</div>
                  <p className="mt-2 text-sm text-slate-300">{houseInfo.summary}</p>
                </div>
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gold-300">Planet Interpretation</span>
                <select
                  value={selectedPlanet}
                  onChange={(e) => setSelectedPlanet(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-[#050816] px-2.5 py-1 text-xs text-white"
                >
                  {chart.placements.map((p) => (
                    <option key={p.planet} value={p.planet}>{p.planet}</option>
                  ))}
                </select>
              </div>
              {planetInfo && selectedPlacement && (
                <div className="mt-3">
                  <h3 className="text-xl font-bold text-white">
                    {selectedPlanet} in {selectedPlacement.sign} ({selectedPlacement.dignity})
                  </h3>
                  <div className="text-xs text-gold-300">
                    {planetInfo.role} • {selectedPlacement.nakshatra} (Pada {selectedPlacement.pada})
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{planetInfo.summary}</p>
                </div>
              )}
            </Card>
          </div>

          {/* Planetary Placements Table */}
          <Card>
            <h2 className="mb-4 text-xl font-bold text-white">Planetary Placements & Navamsa</h2>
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
                    <th className="py-2">Navamsa (D9)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {chart.placements.map((p) => (
                    <tr
                      key={p.planet}
                      className="cursor-pointer hover:bg-white/5"
                      onClick={() => setSelectedPlanet(p.planet)}
                    >
                      <td className="py-2.5 pr-4 font-semibold text-white">
                        {p.planet} {p.isRetrograde && <Badge tone="sky">R</Badge>}
                        {p.isCombust && <Badge tone="rose" className="ml-1">C</Badge>}
                      </td>
                      <td className="py-2.5 pr-4">{p.sign}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{p.signDegree.toFixed(2)}°</td>
                      <td className="py-2.5 pr-4">{p.house ? `H${p.house}` : '—'}</td>
                      <td className="py-2.5 pr-4">{p.nakshatra} ({p.pada})</td>
                      <td className="py-2.5 pr-4">{p.dignity}</td>
                      <td className="py-2.5">{p.navamsaSign}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Classical Yogas & Aspects */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <h2 className="mb-3 flex items-center gap-2 text-xl font-bold text-white">
                <Sparkles className="h-5 w-5 text-gold-400" /> Planetary Combinations (Yogas)
              </h2>
              {chart.yogas.length === 0 ? (
                <p className="text-sm text-slate-400">No major classical Kendra/conjunction Yogas detected in this chart.</p>
              ) : (
                <div className="space-y-3">
                  {chart.yogas.map((y) => (
                    <div key={y.name} className="rounded-xl bg-[#050816]/70 p-3 text-sm">
                      <div className="font-semibold text-gold-300">{y.name}</div>
                      <div className="mt-1 text-xs text-slate-300">{y.description}</div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <h2 className="mb-3 text-xl font-bold text-white">Graha Drishti (Planetary Aspects)</h2>
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1 text-xs">
                {chart.aspects.map((a, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg bg-[#050816]/60 px-3 py-2">
                    <span>
                      <strong className="text-gold-300">{a.fromPlanet}</strong> ({a.aspectType}) →{' '}
                      {a.toHouse ? `House ${a.toHouse}` : a.toSign}
                    </span>
                    <span className="text-slate-400">
                      {a.aspectingPlanets.length ? `Touches: ${a.aspectingPlanets.join(', ')}` : a.toSign}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Vimshottari Dasha */}
          <Card>
            <h2 className="mb-2 text-xl font-bold text-white">Vimshottari Dasha Timeline</h2>
            {chart.activeDasha && (
              <p className="mb-4 text-sm text-gold-300">
                Active: {chart.activeDasha.mahadasha} Mahadasha → {chart.activeDasha.antardasha} Antardasha →{' '}
                {chart.activeDasha.pratyantardasha} Pratyantardasha
              </p>
            )}
            <div className="space-y-2">
              {chart.vimshottariDasha.map((maha) => (
                <div key={maha.planet} className="rounded-xl border border-slate-800 bg-[#050816]/60 p-3">
                  <button
                    onClick={() => setExpandedMaha(expandedMaha === maha.planet ? null : maha.planet)}
                    className="flex w-full items-center justify-between text-left text-sm"
                  >
                    <span className="font-semibold text-white">
                      {maha.planet} Mahadasha
                      {chart.activeDasha?.mahadasha === maha.planet && (
                        <Badge tone="gold" className="ml-2">Current</Badge>
                      )}
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      {maha.startDate} → {maha.endDate}
                    </span>
                  </button>
                  {expandedMaha === maha.planet && maha.subPeriods && (
                    <div className="mt-3 grid gap-2 border-t border-slate-800 pt-3 sm:grid-cols-3">
                      {maha.subPeriods.map((ant) => (
                        <div key={ant.planet} className="rounded-lg bg-cosmic-900 p-2 text-xs">
                          <div className="font-semibold text-gold-300">{maha.planet} / {ant.planet}</div>
                          <div className="font-mono text-slate-400">{ant.startDate} → {ant.endDate}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
