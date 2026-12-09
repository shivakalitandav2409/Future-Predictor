import React, { useMemo, useState } from 'react';
import { Calendar } from 'lucide-react';
import { calculatePanchang } from '@astrology/index';
import { CITIES } from '@shared/cities';
import { Badge, Card, Input } from '../components/ui/Primitives';

export default function PanchangPage() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [cityId, setCityId] = useState('del');

  const city = useMemo(() => CITIES.find((c) => c.id === cityId) ?? CITIES[0], [cityId]);
  const p = useMemo(
    () => calculatePanchang(date, city.latitude, city.longitude, city.timezone),
    [date, city]
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <Badge tone="gold">
          <Calendar className="h-3.5 w-3.5" /> Astronomical Panchang
        </Badge>
        <h1 className="mt-2 text-4xl font-bold text-white">Daily Vedic Panchang</h1>
        <p className="mt-1 text-sm text-slate-300">
          Computed directly from solar & lunar ephemeris for your chosen date and city.
        </p>
      </div>

      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Select Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <label className="block space-y-1.5">
            <span className="block text-xs font-medium uppercase tracking-wider text-slate-300">Location</span>
            <select
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="w-full rounded-xl border border-slate-700/80 bg-[#050816] px-3.5 py-2.5 text-sm text-white"
            >
              {CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.city}, {c.country} ({c.timezone})
                </option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ['Vara (Weekday)', p.vara],
          ['Tithi', `${p.tithi.paksha} ${p.tithi.name} (#${p.tithi.number})`],
          ['Nakshatra', `${p.nakshatra.name} (Pada ${p.nakshatra.pada}, Lord: ${p.nakshatra.lord})`],
          ['Yoga', p.yoga],
          ['Karana', p.karana],
          ['Sunrise / Sunset', `${p.sunrise} / ${p.sunset}`],
          ['Moonrise / Moonset', `${p.moonrise} / ${p.moonset}`],
          ['Rahu Kaal', p.rahuKaal],
          ['Abhijit Muhurta', p.abhijitMuhurta],
          ['Moon / Sun Rashi', `${p.moonSign} / ${p.sunSign}`],
        ].map(([label, value]) => (
          <Card key={label} className="glass-card-hover">
            <div className="text-xs uppercase tracking-wider text-gold-300">{label}</div>
            <div className="mt-1.5 text-lg font-semibold text-white">{value}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}
