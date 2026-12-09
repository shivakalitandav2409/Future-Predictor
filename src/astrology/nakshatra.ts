import { normalize360 } from './astronomy';

export const NAKSHATRAS = [
  { name: 'Ashwini', lord: 'Ketu' },
  { name: 'Bharani', lord: 'Venus' },
  { name: 'Krittika', lord: 'Sun' },
  { name: 'Rohini', lord: 'Moon' },
  { name: 'Mrigashira', lord: 'Mars' },
  { name: 'Ardra', lord: 'Rahu' },
  { name: 'Punarvasu', lord: 'Jupiter' },
  { name: 'Pushya', lord: 'Saturn' },
  { name: 'Ashlesha', lord: 'Mercury' },
  { name: 'Magha', lord: 'Ketu' },
  { name: 'Purva Phalguni', lord: 'Venus' },
  { name: 'Uttara Phalguni', lord: 'Sun' },
  { name: 'Hasta', lord: 'Moon' },
  { name: 'Chitra', lord: 'Mars' },
  { name: 'Swati', lord: 'Rahu' },
  { name: 'Vishakha', lord: 'Jupiter' },
  { name: 'Anuradha', lord: 'Saturn' },
  { name: 'Jyeshtha', lord: 'Mercury' },
  { name: 'Mula', lord: 'Ketu' },
  { name: 'Purva Ashadha', lord: 'Venus' },
  { name: 'Uttara Ashadha', lord: 'Sun' },
  { name: 'Shravana', lord: 'Moon' },
  { name: 'Dhanishta', lord: 'Mars' },
  { name: 'Shatabhisha', lord: 'Rahu' },
  { name: 'Purva Bhadrapada', lord: 'Jupiter' },
  { name: 'Uttara Bhadrapada', lord: 'Saturn' },
  { name: 'Revati', lord: 'Mercury' },
] as const;

const NAKSHATRA_SPAN = 360 / 27; // 13.333333°
const PADA_SPAN = NAKSHATRA_SPAN / 4; // 3.333333°

export function getNakshatraInfo(siderealDeg: number): {
  index: number;
  name: string;
  lord: string;
  pada: number;
  fractionElapsed: number;
} {
  const norm = normalize360(siderealDeg);
  const index = Math.floor(norm / NAKSHATRA_SPAN) % 27;
  const offsetInNakshatra = norm - index * NAKSHATRA_SPAN;
  const pada = Math.min(4, Math.floor(offsetInNakshatra / PADA_SPAN) + 1);
  const fractionElapsed = offsetInNakshatra / NAKSHATRA_SPAN;

  return {
    index,
    name: NAKSHATRAS[index].name,
    lord: NAKSHATRAS[index].lord,
    pada,
    fractionElapsed,
  };
}
