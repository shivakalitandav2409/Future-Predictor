import React, { useMemo, useState } from 'react';
import { HeartHandshake } from 'lucide-react';
import { calculateGunaMilan, calculateKundli } from '@astrology/index';
import type { BirthProfileInput } from '@shared/types';
import { useBirth } from '../lib/birthContext';
import { BirthProfileForm } from '../components/BirthProfileForm';
import { Badge, Button, Card } from '../components/ui/Primitives';

export default function MatchingPage() {
  const { profile } = useBirth();
  const [personA, setPersonA] = useState<BirthProfileInput | null>(profile);
  const [personB, setPersonB] = useState<BirthProfileInput | null>(null);

  const matchResult = useMemo(() => {
    if (!personA || !personB) return null;
    const chartA = calculateKundli(personA);
    const chartB = calculateKundli(personB);
    return {
      chartA,
      chartB,
      guna: calculateGunaMilan(chartA, chartB),
    };
  }, [personA, personB]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <Badge tone="gold">
          <HeartHandshake className="h-3.5 w-3.5" /> Free Ashtakoota Guna Milan
        </Badge>
        <h1 className="mt-2 text-4xl font-bold text-white">Kundli Compatibility Matching</h1>
        <p className="mt-1 text-sm text-slate-300">
          Traditional 36-point Ashtakoota & Manglik comparison. No account required.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-bold text-gold-300">Person 1 Birth Details</h2>
            {personA && <Badge tone="emerald">Ready: {personA.fullName || personA.birthDate}</Badge>}
          </div>
          <BirthProfileForm
            initialProfile={personA}
            submitLabel="Set Person 1"
            onSubmit={(data) => setPersonA(data)}
          />
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-bold text-gold-300">Person 2 Birth Details</h2>
            {personB && <Badge tone="emerald">Ready: {personB.fullName || personB.birthDate}</Badge>}
          </div>
          <BirthProfileForm
            initialProfile={personB}
            submitLabel="Set Person 2 & Compare"
            onSubmit={(data) => setPersonB(data)}
          />
        </Card>
      </div>

      {matchResult && (
        <Card className="animate-fade-up border-gold-400/40">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs uppercase tracking-wider text-gold-300">Ashtakoota Guna Milan Score</div>
              <div className="text-4xl font-bold text-white">
                {matchResult.guna.totalScore}{' '}
                <span className="text-lg font-normal text-slate-400">/ {matchResult.guna.maxScore}</span>
              </div>
              <div className="mt-1 text-xs text-slate-400">
                {matchResult.chartA.moonSign} ({matchResult.chartA.janmaNakshatra}) × {matchResult.chartB.moonSign} (
                {matchResult.chartB.janmaNakshatra})
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge tone={matchResult.guna.totalScore >= 24 ? 'emerald' : 'gold'}>
                {matchResult.guna.verdict}
              </Badge>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setPersonA(null);
                  setPersonB(null);
                }}
              >
                Reset Comparison
              </Button>
            </div>
          </div>

          <p className="mt-3 text-sm text-slate-200">{matchResult.guna.manglikCompatibility.summary}</p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {matchResult.guna.kootas.map((k) => (
              <div key={k.name} className="rounded-xl border border-slate-800 bg-[#050816]/70 p-3">
                <div className="flex justify-between text-sm font-semibold text-white">
                  <span>{k.name}</span>
                  <span className="text-gold-300">
                    {k.score}/{k.maxScore}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-400">{k.description}</div>
              </div>
            ))}
          </div>

          <p className="mt-5 text-xs text-slate-400">
            Note: Ashtakoota Guna Milan is a traditional Vedic cultural framework, not a scientific measurement of
            relationship success or a guarantee of compatibility.
          </p>
        </Card>
      )}
    </div>
  );
}
