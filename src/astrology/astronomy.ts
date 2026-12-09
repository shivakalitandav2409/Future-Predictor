import * as Astronomy from 'astronomy-engine';

export const EPHEMERIS_VERSION = 'astronomy-engine@2.1.19';

export interface TropicalPositions {
  utcDate: Date;
  julianDate: number;
  gmstHours: number;
  obliquityDeg: number;
  planets: Record<
    'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu',
    { longitude: number; speedDegPerDay: number; isRetrograde: boolean }
  >;
}

export function normalize360(deg: number): number {
  const res = deg % 360;
  return res < 0 ? res + 360 : res;
}

/**
 * Converts a local date + time in an IANA timezone (e.g. 'Asia/Kolkata') to a UTC Date.
 * Uses Intl.DateTimeFormat so it handles historical offsets & DST in Cloudflare Workers.
 */
export function localDateTimeToUtc(
  dateStr: string,
  timeStr: string | null | undefined,
  timezone: string
): Date {
  const safeTime = timeStr && /^\d{2}:\d{2}(:\d{2})?$/.test(timeStr) ? timeStr : '12:00:00';
  const [y, m, d] = dateStr.split('-').map(Number);
  const parts = safeTime.split(':').map(Number);
  const hh = parts[0] ?? 12;
  const mm = parts[1] ?? 0;
  const ss = parts[2] ?? 0;

  // Guess UTC as the wall-clock time, then measure timezone offset at that instant
  const naiveUtc = new Date(Date.UTC(y, m - 1, d, hh, mm, ss));
  const offsetMs = getTimeZoneOffsetMs(naiveUtc, timezone);
  let adjusted = new Date(naiveUtc.getTime() - offsetMs);
  // Second pass handles DST boundary transitions
  const offsetMs2 = getTimeZoneOffsetMs(adjusted, timezone);
  if (offsetMs2 !== offsetMs) {
    adjusted = new Date(naiveUtc.getTime() - offsetMs2);
  }
  return adjusted;
}

export function getTimeZoneOffsetMs(date: Date, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const formatted = dtf.formatToParts(date);
  const map: Record<string, number> = {};
  for (const p of formatted) {
    if (p.type !== 'literal') map[p.type] = Number(p.value);
  }
  const hour = map.hour === 24 ? 0 : map.hour;
  const asUtc = Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second);
  return asUtc - date.getTime();
}

function getBodyEclipticLongitude(body: Astronomy.Body, date: Date): number {
  if (body === Astronomy.Body.Sun) {
    return normalize360(Astronomy.SunPosition(date).elon);
  }
  if (body === Astronomy.Body.Moon) {
    return normalize360(Astronomy.EclipticGeoMoon(date).lon);
  }
  const vec = Astronomy.GeoVector(body, date, true);
  const ecl = Astronomy.Ecliptic(vec);
  return normalize360(ecl.elon);
}

/**
 * Computes Mean Lunar North Node (Rahu) in tropical degrees using Meeus formula.
 */
export function getMeanNodeTropical(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  const omega =
    125.0445479 -
    1934.1362891 * T +
    0.0020754 * T * T +
    (T * T * T) / 467441.0 -
    (T * T * T * T) / 60616000.0;
  return normalize360(omega);
}

export function dateToJulianDay(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

export function computeTropicalPositions(utcDate: Date): TropicalPositions {
  const jd = dateToJulianDay(utcDate);
  const dtHours = 1;
  const nextDate = new Date(utcDate.getTime() + dtHours * 3600 * 1000);
  const tilt = Astronomy.e_tilt(Astronomy.MakeTime(utcDate));
  const gmstHours = Astronomy.SiderealTime(utcDate);

  const bodies: Array<['Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn', Astronomy.Body]> = [
    ['Sun', Astronomy.Body.Sun],
    ['Moon', Astronomy.Body.Moon],
    ['Mars', Astronomy.Body.Mars],
    ['Mercury', Astronomy.Body.Mercury],
    ['Jupiter', Astronomy.Body.Jupiter],
    ['Venus', Astronomy.Body.Venus],
    ['Saturn', Astronomy.Body.Saturn],
  ];

  const planets = {} as TropicalPositions['planets'];

  for (const [name, body] of bodies) {
    const lon1 = getBodyEclipticLongitude(body, utcDate);
    const lon2 = getBodyEclipticLongitude(body, nextDate);
    let diff = lon2 - lon1;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    const speedDegPerDay = diff * (24 / dtHours);
    planets[name] = {
      longitude: lon1,
      speedDegPerDay,
      isRetrograde: name !== 'Sun' && name !== 'Moon' && speedDegPerDay < 0,
    };
  }

  const rahuLon = getMeanNodeTropical(jd);
  const ketuLon = normalize360(rahuLon + 180);
  planets.Rahu = { longitude: rahuLon, speedDegPerDay: -0.05295, isRetrograde: true };
  planets.Ketu = { longitude: ketuLon, speedDegPerDay: -0.05295, isRetrograde: true };

  return {
    utcDate,
    julianDate: jd,
    gmstHours,
    obliquityDeg: tilt.tobl,
    planets,
  };
}

export function computeSunriseSunset(
  dateStr: string,
  latitude: number,
  longitude: number,
  timezone: string
): { sunrise: string; sunset: string; sunriseDate: Date | null; sunsetDate: Date | null } {
  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const midnightUtc = localDateTimeToUtc(dateStr, '00:00:00', timezone);
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, midnightUtc, 1);
  const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, midnightUtc, 1);

  const fmt = new Intl.DateTimeFormat('en-IN', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return {
    sunrise: rise ? fmt.format(rise.date) : '06:00:00',
    sunset: set ? fmt.format(set.date) : '18:00:00',
    sunriseDate: rise ? rise.date : null,
    sunsetDate: set ? set.date : null,
  };
}

export function computeMoonriseMoonset(
  dateStr: string,
  latitude: number,
  longitude: number,
  timezone: string
): { moonrise: string; moonset: string } {
  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const midnightUtc = localDateTimeToUtc(dateStr, '00:00:00', timezone);
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, +1, midnightUtc, 1);
  const set = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, -1, midnightUtc, 1);

  const fmt = new Intl.DateTimeFormat('en-IN', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return {
    moonrise: rise ? fmt.format(rise.date) : '—',
    moonset: set ? fmt.format(set.date) : '—',
  };
}
