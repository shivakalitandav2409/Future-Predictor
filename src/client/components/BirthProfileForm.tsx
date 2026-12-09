import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Button, Input } from './ui/Primitives';
import type { BirthProfileInput } from '@shared/types';

export function BirthProfileForm({
  onSubmit,
  submitLabel = 'Calculate & Save Profile',
  isSubmitting = false,
}: {
  onSubmit: (data: BirthProfileInput) => Promise<void> | void;
  submitLabel?: string;
  isSubmitting?: boolean;
}) {
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | 'unspecified'>('unspecified');
  const [birthDate, setBirthDate] = useState('1995-08-15');
  const [birthTime, setBirthTime] = useState('08:30');
  const [birthTimeUnknown, setBirthTimeUnknown] = useState(false);
  const [cityQuery, setCityQuery] = useState('New Delhi');
  const [selectedPlace, setSelectedPlace] = useState({
    birthplace: 'New Delhi, India',
    latitude: 28.6139,
    longitude: 77.209,
    timezone: 'Asia/Kolkata',
  });
  const [isPrimary, setIsPrimary] = useState(true);
  const [error, setError] = useState('');

  const { data: geoData } = useQuery({
    queryKey: ['geo', cityQuery],
    queryFn: () => apiFetch<{ locations: any[] }>(`/api/geo/search?q=${encodeURIComponent(cityQuery)}`),
    enabled: cityQuery.trim().length >= 1,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (fullName.trim().length < 2) {
      setError('Please enter a full name (at least 2 characters).');
      return;
    }
    try {
      await onSubmit({
        fullName: fullName.trim(),
        gender,
        birthDate,
        birthTime: birthTimeUnknown ? null : birthTime,
        birthTimeUnknown,
        birthTimeAccuracy: birthTimeUnknown ? 'unknown' : 'exact',
        birthplace: selectedPlace.birthplace,
        latitude: selectedPlace.latitude,
        longitude: selectedPlace.longitude,
        timezone: selectedPlace.timezone,
        isPrimary,
      });
    } catch (err: any) {
      setError(err?.message ?? 'Failed to save birth profile');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Full Name"
          placeholder="e.g., Aarav Sharma"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />
        <label className="block space-y-1.5">
          <span className="block text-xs font-medium uppercase tracking-wider text-slate-300">Gender</span>
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value as any)}
            className="w-full rounded-xl border border-slate-700/80 bg-cosmic-950/70 px-3.5 py-2.5 text-sm text-slate-100 focus:border-gold-500 focus:outline-none"
          >
            <option value="unspecified">Prefer not to say</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Date of Birth"
          type="date"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
          required
        />
        <div>
          <Input
            label="Exact Birth Time"
            type="time"
            value={birthTime}
            disabled={birthTimeUnknown}
            onChange={(e) => setBirthTime(e.target.value)}
            required={!birthTimeUnknown}
          />
          <label className="mt-2 flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={birthTimeUnknown}
              onChange={(e) => setBirthTimeUnknown(e.target.checked)}
              className="rounded border-slate-600 bg-cosmic-950 text-gold-500"
            />
            Birth time is unknown (Ascendant & houses will be omitted)
          </label>
        </div>
      </div>

      <div className="space-y-2">
        <Input
          label="Birthplace City Search"
          placeholder="Search city (e.g., Mumbai, Delhi, Bengaluru, London)"
          value={cityQuery}
          onChange={(e) => setCityQuery(e.target.value)}
        />
        {geoData?.locations && geoData.locations.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {geoData.locations.slice(0, 6).map((loc) => {
              const label = `${loc.city}, ${loc.country}`;
              const active = selectedPlace.birthplace === label;
              return (
                <button
                  type="button"
                  key={loc.id}
                  onClick={() =>
                    setSelectedPlace({
                      birthplace: label,
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                      timezone: loc.timezone,
                    })
                  }
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs transition ${
                    active
                      ? 'border-gold-400 bg-gold-500/20 text-gold-300'
                      : 'border-slate-700 bg-cosmic-950/60 text-slate-300 hover:border-gold-500/40'
                  }`}
                >
                  <MapPin className="h-3 w-3" />
                  {label}
                </button>
              );
            })}
          </div>
        )}
        <div className="text-xs text-slate-400">
          Selected: <span className="text-slate-200">{selectedPlace.birthplace}</span> ({selectedPlace.latitude.toFixed(4)},{' '}
          {selectedPlace.longitude.toFixed(4)} • {selectedPlace.timezone})
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs text-slate-300">
        <input
          type="checkbox"
          checked={isPrimary}
          onChange={(e) => setIsPrimary(e.target.checked)}
          className="rounded border-slate-600 bg-cosmic-950 text-gold-500"
        />
        Set as primary birth profile for AI Astrologer & Horoscope personalisation
      </label>

      <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto">
        {isSubmitting ? 'Calculating...' : submitLabel}
      </Button>
    </form>
  );
}
