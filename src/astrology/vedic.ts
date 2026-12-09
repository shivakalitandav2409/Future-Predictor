import type { AyanamshaType, PlanetaryPlacement } from '../shared/types';
import { normalize360 } from './astronomy';

export const ZODIAC_SIGNS = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

export const SIGN_SANSKRIT = [
  'Mesha',
  'Vrishabha',
  'Mithuna',
  'Karka',
  'Simha',
  'Kanya',
  'Tula',
  'Vrishchika',
  'Dhanu',
  'Makara',
  'Kumbha',
  'Meena',
] as const;

export const SIGN_LORDS = [
  'Mars',
  'Venus',
  'Mercury',
  'Moon',
  'Sun',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Saturn',
  'Jupiter',
] as const;

/**
 * Computes Ayanamsha in degrees for a given Julian Day.
 * Lahiri (Chitra Paksha) J2000 reference: 23.857092° + 50.290966"/yr precession.
 */
export function getAyanamshaDegrees(jd: number, type: AyanamshaType = 'lahiri'): number {
  const centuriesFromJ2000 = (jd - 2451545.0) / 36525.0;
  const lahiri = 23.857092 + (50.290966 * 100 * centuriesFromJ2000) / 3600;
  if (type === 'raman') return lahiri - 1.448;
  if (type === 'kp') return lahiri - 0.095;
  return lahiri;
}

export function tropicalToSidereal(tropicalDeg: number, ayanamshaDeg: number): number {
  return normalize360(tropicalDeg - ayanamshaDeg);
}

export function getSignInfo(siderealDeg: number): {
  signIndex: number;
  sign: string;
  sanskrit: string;
  signDegree: number;
} {
  const norm = normalize360(siderealDeg);
  const signIndex = Math.floor(norm / 30) % 12;
  return {
    signIndex,
    sign: ZODIAC_SIGNS[signIndex],
    sanskrit: SIGN_SANSKRIT[signIndex],
    signDegree: Number((norm % 30).toFixed(4)),
  };
}

const EXALTATION_SIGN: Record<string, number> = {
  Sun: 0, // Aries
  Moon: 1, // Taurus
  Mars: 9, // Capricorn
  Mercury: 5, // Virgo
  Jupiter: 3, // Cancer
  Venus: 11, // Pisces
  Saturn: 6, // Libra
  Rahu: 1, // Taurus (traditional)
  Ketu: 7, // Scorpio (traditional)
};

const DEBILITATION_SIGN: Record<string, number> = {
  Sun: 6,
  Moon: 7,
  Mars: 3,
  Mercury: 11,
  Jupiter: 9,
  Venus: 5,
  Saturn: 0,
  Rahu: 7,
  Ketu: 1,
};

const OWN_SIGNS: Record<string, number[]> = {
  Sun: [4],
  Moon: [3],
  Mars: [0, 7],
  Mercury: [2, 5],
  Jupiter: [8, 11],
  Venus: [1, 6],
  Saturn: [9, 10],
  Rahu: [10],
  Ketu: [7],
};

const FRIENDS: Record<string, string[]> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
  Rahu: ['Venus', 'Saturn', 'Mercury'],
  Ketu: ['Mars', 'Jupiter'],
};

export function getPlanetaryDignity(
  planet: string,
  signIndex: number
): PlanetaryPlacement['dignity'] {
  if (EXALTATION_SIGN[planet] === signIndex) return 'Exalted';
  if (DEBILITATION_SIGN[planet] === signIndex) return 'Debilitated';
  if (OWN_SIGNS[planet]?.includes(signIndex)) return 'Own';
  const signLord = SIGN_LORDS[signIndex];
  if (FRIENDS[planet]?.includes(signLord)) return 'Friendly';
  if (signLord === planet) return 'Own';
  return 'Neutral';
}

export function isPlanetCombust(planet: string, planetLon: number, sunLon: number): boolean {
  if (planet === 'Sun' || planet === 'Rahu' || planet === 'Ketu') return false;
  let diff = Math.abs(planetLon - sunLon);
  if (diff > 180) diff = 360 - diff;
  const thresholds: Record<string, number> = {
    Moon: 12,
    Mars: 17,
    Mercury: 14,
    Jupiter: 11,
    Venus: 10,
    Saturn: 15,
  };
  return diff <= (thresholds[planet] ?? 10);
}
