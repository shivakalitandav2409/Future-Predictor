import React, { useMemo, useState } from 'react';
import { MapPin, RotateCcw } from 'lucide-react';
import { searchCities } from '@shared/cities';
import type { BirthProfileInput } from '@shared/types';
import { Button, Input } from './ui/Primitives';

export function BirthProfileForm({
  initialProfile,
  onSubmit,
  onReset,
  submitLabel = 'Generate Kundli',
  showRememberOption = false,
  rememberOnDevice = false,
  onToggleRemember,
}: {
  initialProfile?: BirthProfileInput | null;
  onSubmit: (data: BirthProfileInput) => void;
  onReset?: () => void;
  submitLabel?: string;
  showRememberOption?: boolean;
  rememberOnDevice?: boolean;
  onToggleRemember?: (val: boolean) => void;
}) {
  const [fullName, setFullName] = useState(initialProfile?.fullName ?? '');
  const [birthDate, setBirthDate] = useState(initialProfile?.birthDate ?? '1995-08-15');
  const [birthTime, setBirthTime] = useState(initialProfile?.birthTime ?? '08:30');
  const [birthTimeUnknown, setBirthTimeUnknown] = useState(initialProfile?.birthTimeUnknown ?? false);
  const [cityQuery, setCityQuery] = useState(initialProfile?.birthplace?.split(',')[0] ?? 'New Delhi');
  const [selectedPlace, setSelectedPlace] = useState({
    birthplace: initialProfile?.birthplace ?? 'New Delhi, India',
    latitude: initialProfile?.latitude ?? 28.6139,
    longitude: initialProfile?.longitude ?? 77.209,
    timezone: initialProfile?.timezone ?? 'Asia/Kolkata',
  });
  const [error, setError] = useState('');

  const matchingCities = useMemo(() => searchCities(cityQuery), [cityQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsedDate = new Date(birthDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || Number.isNaN(parsedDate.getTime())) {
      setError('Please enter a valid date of birth.');
      return;
    }
    if (parsedDate.getFullYear() < 1900 || parsedDate.getFullYear() > 2100) {
      setError('Date of birth must be between 1900 and 2100.');
      return;
    }
    if (!birthTimeUnknown && !/^\d{2}:\d{2}(:\d{2})?$/.test(birthTime)) {
      setError('Please enter a valid birth time or select "Unknown birth time".');
      return;
    }

    onSubmit({
      fullName: fullName.trim(),
      gender: 'unspecified',
      birthDate,
      birthTime: birthTimeUnknown ? null : birthTime,
      birthTimeUnknown,
      birthTimeAccuracy: birthTimeUnknown ? 'unknown' : 'exact',
      birthplace: selectedPlace.birthplace,
      latitude: selectedPlace.latitude,
      longitude: selectedPlace.longitude,
      timezone: selectedPlace.timezone,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          label="Full Name (optional)"
          placeholder="e.g., Aarav Sharma"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
        <Input
          label="Date of Birth"
          type="date"
          min="1900-01-01"
          max="2100-12-31"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
          required
        />
        <div>
          <Input
            label="Birth Time"
            type="time"
            value={birthTime}
            disabled={birthTimeUnknown}
            onChange={(e) => setBirthTime(e.target.value)}
            required={!birthTimeUnknown}
          />
          <label className="mt-2 flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={birthTimeUnknown}
              onChange={(e) => setBirthTimeUnknown(e.target.checked)}
              className="rounded border-slate-600 bg-cosmic-950 text-gold-500"
            />
            Unknown birth time
          </label>
        </div>
      </div>

      {birthTimeUnknown && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          Without an exact birth time, Ascendant (Lagna), house placements, and Manglik analysis cannot be reliably
          determined and will be omitted rather than guessed.
        </div>
      )}

      <div className="space-y-2">
        <Input
          label="Birthplace (City / Country)"
          placeholder="Type a city (e.g., Mumbai, Delhi, Bengaluru, London, New York)"
          value={cityQuery}
          onChange={(e) => setCityQuery(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {matchingCities.slice(0, 8).map((loc) => {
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
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                  active
                    ? 'border-gold-400 bg-gold-500/20 text-gold-300'
                    : 'border-slate-700 bg-cosmic-950/60 text-slate-300 hover:border-gold-500/40'
                }`}
              >
                <MapPin className="h-3 w-3" />
                {loc.city}, {loc.country}
              </button>
            );
          })}
        </div>
        <div className="text-xs text-slate-400">
          Selected: <span className="text-slate-200 font-medium">{selectedPlace.birthplace}</span> (
          {selectedPlace.latitude.toFixed(4)}, {selectedPlace.longitude.toFixed(4)} • {selectedPlace.timezone})
        </div>
      </div>

      {showRememberOption && onToggleRemember && (
        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={rememberOnDevice}
            onChange={(e) => onToggleRemember(e.target.checked)}
            className="rounded border-slate-600 bg-cosmic-950 text-gold-500"
          />
          Remember on this device (optional local browser storage — off by default)
        </label>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button type="submit">{submitLabel}</Button>
        {onReset && (
          <Button type="button" variant="ghost" onClick={onReset}>
            <RotateCcw className="h-4 w-4" />
            Clear Data
          </Button>
        )}
      </div>
    </form>
  );
}
