import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, HeartHandshake, MessageSquareText, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { exportKundliPdf } from '../lib/pdfExport';
import type { AyanamshaType, ChartResult, ChartStyle, GunaMilanResult, HouseSystemType } from '@shared/types';
import { BirthProfileForm } from '../components/BirthProfileForm';
import { KundliChartSvg } from '../components/KundliChartSvg';
import { Badge, Button, Card, EmptyState, LoadingSpinner } from '../components/ui/Primitives';

export function DashboardOverviewPage() {
  const { user, walletBalanceInr } = useAuth();
  const { data: profilesData } = useQuery({
    queryKey: ['profiles'],
    queryFn: () => apiFetch<{ profiles: any[] }>('/api/profiles'),
  });
  const { data: bookingsData } = useQuery({
    queryKey: ['bookings'],
    queryFn: () => apiFetch<{ bookings: any[] }>('/api/bookings'),
  });
  const { data: convsData } = useQuery({
    queryKey: ['ai-conversations'],
    queryFn: () => apiFetch<{ conversations: any[] }>('/api/ai/conversations'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Namaste, {user?.fullName}</h1>
        <p className="mt-1 text-sm text-slate-400">Your personalised Vedic astrology & consultation workspace.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="text-xs uppercase text-gold-300">Saved Birth Profiles</div>
          <div className="mt-2 text-3xl font-bold text-white">{profilesData?.profiles.length ?? 0}</div>
        </Card>
        <Card>
          <div className="text-xs uppercase text-gold-300">AI Conversations</div>
          <div className="mt-2 text-3xl font-bold text-white">{convsData?.conversations.length ?? 0}</div>
        </Card>
        <Card>
          <div className="text-xs uppercase text-gold-300">Consultations</div>
          <div className="mt-2 text-3xl font-bold text-white">{bookingsData?.bookings.length ?? 0}</div>
        </Card>
        <Card>
          <div className="text-xs uppercase text-gold-300">Wallet Balance</div>
          <div className="mt-2 text-3xl font-bold text-gold-300">₹{walletBalanceInr}</div>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="text-xl font-bold text-white">Quick Actions</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/dashboard/birth-profile">
              <Button size="sm"><Plus className="h-4 w-4" /> Add Birth Profile</Button>
            </Link>
            <Link to="/dashboard/kundli">
              <Button size="sm" variant="secondary">View My Kundli</Button>
            </Link>
            <Link to="/dashboard/ai-astrologer">
              <Button size="sm" variant="secondary"><MessageSquareText className="h-4 w-4" /> Ask AI Astrologer</Button>
            </Link>
            <Link to="/dashboard/compatibility">
              <Button size="sm" variant="secondary"><HeartHandshake className="h-4 w-4" /> Guna Milan</Button>
            </Link>
          </div>
        </Card>

        <Card>
          <h2 className="text-xl font-bold text-white">Primary Birth Profile</h2>
          {profilesData?.profiles[0] ? (
            <div className="mt-3 space-y-1 text-sm text-slate-300">
              <div className="text-lg font-semibold text-gold-300">{profilesData.profiles[0].full_name}</div>
              <div>
                {profilesData.profiles[0].birth_date}{' '}
                {profilesData.profiles[0].birth_time_unknown ? '(Time unknown)' : profilesData.profiles[0].birth_time}
              </div>
              <div className="text-xs text-slate-400">{profilesData.profiles[0].birthplace}</div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-400">
              No birth profile saved yet. Create one to unlock personalised Kundli and AI readings.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}

export function BirthProfilesPage() {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ['profiles'],
    queryFn: () => apiFetch<{ profiles: any[] }>('/api/profiles'),
  });

  const handleCreate = async (profile: any) => {
    setSaving(true);
    try {
      await apiFetch('/api/profiles', { method: 'POST', body: JSON.stringify(profile) });
      await qc.invalidateQueries({ queryKey: ['profiles'] });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/profiles/${id}`, { method: 'DELETE' });
    await qc.invalidateQueries({ queryKey: ['profiles'] });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white">Birth Profiles</h1>
      <Card>
        <h2 className="mb-4 text-xl font-bold text-white">Add New Birth Profile</h2>
        <BirthProfileForm onSubmit={handleCreate} isSubmitting={saving} />
      </Card>

      <Card>
        <h2 className="mb-4 text-xl font-bold text-white">Saved Profiles</h2>
        {isLoading ? (
          <LoadingSpinner />
        ) : !data?.profiles.length ? (
          <EmptyState title="No profiles yet" description="Use the form above to add your birth details." />
        ) : (
          <div className="divide-y divide-slate-800">
            {data.profiles.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-white">
                    {p.full_name}
                    {p.is_primary === 1 && <Badge tone="gold">Primary</Badge>}
                    {p.birth_time_unknown === 1 && <Badge tone="slate">Unknown Time</Badge>}
                  </div>
                  <div className="text-xs text-slate-400">
                    {p.birth_date} {p.birth_time ?? ''} • {p.birthplace} ({p.timezone})
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link to={`/dashboard/kundli?profile=${p.id}`}>
                    <Button size="sm" variant="secondary">Open Kundli</Button>
                  </Link>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(p.id)}>
                    <Trash2 className="h-4 w-4 text-rose-400" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export function MyKundliPage() {
  const { data: profilesData, isLoading: loadingProfiles } = useQuery({
    queryKey: ['profiles'],
    queryFn: () => apiFetch<{ profiles: any[] }>('/api/profiles'),
  });

  const [selectedId, setSelectedId] = useState<string>('');
  const [ayanamsha, setAyanamsha] = useState<AyanamshaType>('lahiri');
  const [houseSystem, setHouseSystem] = useState<HouseSystemType>('whole_sign');
  const [style, setStyle] = useState<ChartStyle>('north');
  const [savedMsg, setSavedMsg] = useState('');

  const activeId = selectedId || profilesData?.profiles[0]?.id || '';

  const { data: kundliData, isLoading: loadingChart } = useQuery({
    queryKey: ['kundli', activeId, ayanamsha, houseSystem],
    queryFn: () =>
      apiFetch<{ profile: any; chart: ChartResult }>(
        `/api/kundli/${activeId}?ayanamsha=${ayanamsha}&houseSystem=${houseSystem}`
      ),
    enabled: Boolean(activeId),
  });

  if (loadingProfiles) return <LoadingSpinner />;
  if (!profilesData?.profiles.length) {
    return (
      <EmptyState
        title="No Birth Profile Found"
        description="Save your birth date, time, and location to view your Kundli."
        action={<Link to="/dashboard/birth-profile"><Button>Create Birth Profile</Button></Link>}
      />
    );
  }

  const chart = kundliData?.chart;
  const profile = kundliData?.profile;

  const saveReport = async () => {
    if (!chart || !profile) return;
    await apiFetch('/api/reports', {
      method: 'POST',
      body: JSON.stringify({
        reportType: 'kundli',
        title: `${profile.full_name} Kundli (${ayanamsha})`,
        payload: { profile, chart },
      }),
    });
    setSavedMsg('Report saved to Saved Reports.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-white">My Kundli & Birth Charts</h1>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-xl border border-slate-700 bg-cosmic-950 px-3 py-2 text-sm text-white"
          >
            {profilesData.profiles.map((p) => (
              <option key={p.id} value={p.id}>{p.full_name}</option>
            ))}
          </select>
          <select
            value={ayanamsha}
            onChange={(e) => setAyanamsha(e.target.value as AyanamshaType)}
            className="rounded-xl border border-slate-700 bg-cosmic-950 px-3 py-2 text-sm text-white"
          >
            <option value="lahiri">Lahiri Ayanamsha</option>
            <option value="raman">Raman Ayanamsha</option>
            <option value="kp">KP Ayanamsha</option>
          </select>
          <select
            value={houseSystem}
            onChange={(e) => setHouseSystem(e.target.value as HouseSystemType)}
            className="rounded-xl border border-slate-700 bg-cosmic-950 px-3 py-2 text-sm text-white"
          >
            <option value="whole_sign">Whole Sign Houses</option>
            <option value="equal">Equal Houses</option>
          </select>
        </div>
      </div>

      {loadingChart || !chart ? (
        <LoadingSpinner />
      ) : (
        <>
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="gold">Lagna: {chart.ascendant ? chart.ascendant.sign : 'Unknown Time'}</Badge>
                  <Badge tone="sky">Moon: {chart.moonSign}</Badge>
                  <Badge tone="emerald">Nakshatra: {chart.janmaNakshatra} ({chart.janmaPada})</Badge>
                  <Badge tone={chart.manglik.isManglik ? 'rose' : 'slate'}>Manglik: {chart.manglik.severity}</Badge>
                </div>
                <p className="text-xs text-slate-400">
                  Ayanamsha: {chart.meta.ayanamshaValue}° • {chart.meta.ephemerisVersion}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant={style === 'north' ? 'primary' : 'secondary'} onClick={() => setStyle('north')}>
                  North Indian
                </Button>
                <Button size="sm" variant={style === 'south' ? 'primary' : 'secondary'} onClick={() => setStyle('south')}>
                  South Indian
                </Button>
                <Button size="sm" variant="secondary" onClick={saveReport}>
                  Save Report
                </Button>
                <Button size="sm" variant="secondary" onClick={() => exportKundliPdf(profile.full_name, chart)}>
                  <Download className="h-4 w-4" /> Export PDF
                </Button>
              </div>
            </div>
            {savedMsg && <div className="mt-3 text-xs text-emerald-300">{savedMsg}</div>}
            <div className="mt-6 grid gap-8 md:grid-cols-2">
              <KundliChartSvg chart={chart} style={style} title="Rashi Chart (D1)" />
              <KundliChartSvg chart={chart} style={style} useNavamsa title="Navamsa Chart (D9)" />
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 text-xl font-bold text-white">Planetary Placements</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 text-xs uppercase text-gold-300">
                  <tr>
                    <th className="py-2 pr-4">Planet</th>
                    <th className="py-2 pr-4">Sign</th>
                    <th className="py-2 pr-4">Deg</th>
                    <th className="py-2 pr-4">House</th>
                    <th className="py-2 pr-4">Nakshatra</th>
                    <th className="py-2 pr-4">Dignity</th>
                    <th className="py-2">Navamsa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {chart.placements.map((p) => (
                    <tr key={p.planet}>
                      <td className="py-2 pr-4 font-semibold text-white">
                        {p.planet} {p.isRetrograde && <Badge tone="sky">R</Badge>}
                        {p.isCombust && <Badge tone="rose" className="ml-1">C</Badge>}
                      </td>
                      <td className="py-2 pr-4">{p.sign}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{p.signDegree.toFixed(2)}°</td>
                      <td className="py-2 pr-4">{p.house ? `H${p.house}` : '—'}</td>
                      <td className="py-2 pr-4">{p.nakshatra} ({p.pada})</td>
                      <td className="py-2 pr-4">{p.dignity}</td>
                      <td className="py-2">{p.navamsaSign}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

export function DashaPage() {
  const { data: profilesData } = useQuery({
    queryKey: ['profiles'],
    queryFn: () => apiFetch<{ profiles: any[] }>('/api/profiles'),
  });
  const profileId = profilesData?.profiles[0]?.id;
  const { data, isLoading } = useQuery({
    queryKey: ['kundli-dasha', profileId],
    queryFn: () => apiFetch<{ chart: ChartResult }>(`/api/kundli/${profileId}`),
    enabled: Boolean(profileId),
  });
  const [expanded, setExpanded] = useState<string | null>(null);

  if (!profileId) {
    return <EmptyState title="No Birth Profile" description="Create a birth profile to view Vimshottari Dasha." />;
  }
  if (isLoading || !data) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Vimshottari Dasha Timeline</h1>
        {data.chart.activeDasha && (
          <p className="mt-1 text-sm text-gold-300">
            Active: {data.chart.activeDasha.mahadasha} Mahadasha → {data.chart.activeDasha.antardasha} Antardasha →{' '}
            {data.chart.activeDasha.pratyantardasha} Pratyantardasha
          </p>
        )}
      </div>

      <div className="space-y-3">
        {data.chart.vimshottariDasha.map((maha) => {
          const isOpen = expanded === maha.planet;
          return (
            <Card key={maha.planet}>
              <button
                onClick={() => setExpanded(isOpen ? null : maha.planet)}
                className="flex w-full items-center justify-between text-left"
              >
                <div>
                  <span className="text-lg font-bold text-white">{maha.planet} Mahadasha</span>
                  {data.chart.activeDasha?.mahadasha === maha.planet && (
                    <Badge tone="gold" className="ml-2">Current</Badge>
                  )}
                </div>
                <span className="font-mono text-xs text-slate-400">
                  {maha.startDate} → {maha.endDate}
                </span>
              </button>
              {isOpen && maha.subPeriods && (
                <div className="mt-4 grid gap-2 border-t border-slate-800 pt-3 sm:grid-cols-3">
                  {maha.subPeriods.map((ant) => (
                    <div key={`${maha.planet}-${ant.planet}`} className="rounded-xl bg-cosmic-950/60 p-3 text-xs">
                      <div className="font-semibold text-gold-300">{maha.planet} / {ant.planet}</div>
                      <div className="mt-1 font-mono text-slate-400">
                        {ant.startDate} → {ant.endDate}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function TransitsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['transits'],
    queryFn: () => apiFetch<{ transits: any[] }>('/api/transits'),
  });
  if (isLoading) return <LoadingSpinner />;
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white">Current Sidereal Transits (Gochar)</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.transits.map((t) => (
          <Card key={t.planet}>
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-white">{t.planet}</span>
              {t.isRetrograde && <Badge tone="sky">Retrograde</Badge>}
            </div>
            <div className="mt-2 text-gold-300 font-semibold">
              {t.sign} ({t.signDegree.toFixed(2)}°)
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {t.nakshatra} • Pada {t.pada}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function CompatibilityPage() {
  const { data: profilesData } = useQuery({
    queryKey: ['profiles'],
    queryFn: () => apiFetch<{ profiles: any[] }>('/api/profiles'),
  });
  const [profileA, setProfileA] = useState('');
  const [profileB, setProfileB] = useState('');
  const [result, setResult] = useState<GunaMilanResult | null>(null);
  const [loading, setLoading] = useState(false);

  const profiles = profilesData?.profiles ?? [];

  const runMatch = async () => {
    const a = profileA || profiles[0]?.id;
    const b = profileB || profiles[1]?.id || profiles[0]?.id;
    if (!a || !b) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ result: GunaMilanResult }>('/api/compatibility/guna-milan', {
        method: 'POST',
        body: JSON.stringify({ profileA: a, profileB: b }),
      });
      setResult(res.result);
    } finally {
      setLoading(false);
    }
  };

  if (profiles.length < 1) {
    return (
      <EmptyState
        title="Add Birth Profiles First"
        description="Save at least two birth profiles to compute 36-point Ashtakoota Guna Milan compatibility."
        action={<Link to="/dashboard/birth-profile"><Button>Add Profile</Button></Link>}
      />
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white">Kundli Compatibility (Guna Milan)</h1>
      <Card>
        <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
          <label className="block space-y-1.5">
            <span className="text-xs uppercase text-slate-300">Profile A</span>
            <select
              value={profileA || profiles[0]?.id}
              onChange={(e) => setProfileA(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-cosmic-950 px-3 py-2.5 text-sm text-white"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>{p.full_name}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs uppercase text-slate-300">Profile B</span>
            <select
              value={profileB || profiles[1]?.id || profiles[0]?.id}
              onChange={(e) => setProfileB(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-cosmic-950 px-3 py-2.5 text-sm text-white"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>{p.full_name}</option>
              ))}
            </select>
          </label>
          <Button onClick={runMatch} disabled={loading}>
            {loading ? 'Matching...' : 'Calculate Guna Milan'}
          </Button>
        </div>
      </Card>

      {result && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs uppercase text-gold-300">Ashtakoota Score</div>
              <div className="text-4xl font-bold text-white">
                {result.totalScore} <span className="text-lg text-slate-400">/ {result.maxScore}</span>
              </div>
            </div>
            <Badge tone={result.totalScore >= 24 ? 'emerald' : 'gold'}>{result.verdict}</Badge>
          </div>
          <p className="mt-3 text-sm text-slate-300">{result.manglikCompatibility.summary}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {result.kootas.map((k) => (
              <div key={k.name} className="rounded-xl border border-slate-800 bg-cosmic-950/60 p-3">
                <div className="flex justify-between text-sm font-semibold text-white">
                  <span>{k.name}</span>
                  <span className="text-gold-300">{k.score}/{k.maxScore}</span>
                </div>
                <div className="mt-1 text-xs text-slate-400">{k.description}</div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export function SavedReportsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['reports'],
    queryFn: () => apiFetch<{ reports: any[] }>('/api/reports'),
  });

  if (isLoading) return <LoadingSpinner />;
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white">Saved Reports</h1>
      {!data?.reports.length ? (
        <EmptyState title="No Saved Reports" description="Save a Kundli or Compatibility report to archive it here." />
      ) : (
        <div className="space-y-3">
          {data.reports.map((r) => (
            <Card key={r.id} className="flex items-center justify-between">
              <div>
                <Badge tone="gold">{r.report_type}</Badge>
                <div className="mt-1 font-semibold text-white">{r.title}</div>
                <div className="text-xs text-slate-400">{r.created_at}</div>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await apiFetch(`/api/reports/${r.id}`, { method: 'DELETE' });
                  await qc.invalidateQueries({ queryKey: ['reports'] });
                }}
              >
                <Trash2 className="h-4 w-4 text-rose-400" />
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
