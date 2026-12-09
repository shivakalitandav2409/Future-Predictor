import type {
  AyanamshaType,
  BirthProfileInput,
  ChartResult,
  HouseSystemType,
  PlanetaryPlacement,
} from '../shared/types';
import {
  computeTropicalPositions,
  EPHEMERIS_VERSION,
  localDateTimeToUtc,
} from './astronomy';
import { calculateVimshottariDasha, getActiveDasha } from './dasha';
import { computePlanetaryAspects, detectClassicalYogas } from './interpretations';
import { computeTropicalAscendant, getHousePlacement, getNavamsaSign } from './houses';
import { getNakshatraInfo } from './nakshatra';
import {
  getAyanamshaDegrees,
  getPlanetaryDignity,
  getSignInfo,
  isPlanetCombust,
  tropicalToSidereal,
} from './vedic';

export { calculateGunaMilan } from './compatibility';
export { calculatePanchang } from './panchang';
export { ZODIAC_SIGNS, SIGN_SANSKRIT } from './vedic';
export {
  RASHI_PROFILES,
  HOUSE_MEANINGS,
  PLANET_MEANINGS,
  generateRuleBasedInterpretation,
} from './interpretations';

export interface CalculateKundliOptions {
  ayanamsha?: AyanamshaType;
  houseSystem?: HouseSystemType;
  targetDateForDasha?: string;
}

const PLANET_ORDER = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

export function calculateKundli(
  profile: BirthProfileInput,
  options: CalculateKundliOptions = {}
): ChartResult {
  const ayanamshaType = options.ayanamsha ?? 'lahiri';
  const houseSystem = options.houseSystem ?? 'whole_sign';
  const birthTimeUnknown = profile.birthTimeUnknown || !profile.birthTime;

  const utcDate = localDateTimeToUtc(
    profile.birthDate,
    birthTimeUnknown ? '12:00:00' : profile.birthTime,
    profile.timezone
  );

  const trop = computeTropicalPositions(utcDate);
  const ayanamshaValue = getAyanamshaDegrees(trop.julianDate, ayanamshaType);

  let ascendant: ChartResult['ascendant'] = null;
  if (!birthTimeUnknown) {
    const tropAsc = computeTropicalAscendant(
      trop.gmstHours,
      profile.latitude,
      profile.longitude,
      trop.obliquityDeg
    );
    const sidAsc = tropicalToSidereal(tropAsc, ayanamshaValue);
    const ascSign = getSignInfo(sidAsc);
    const ascNak = getNakshatraInfo(sidAsc);
    ascendant = {
      sign: ascSign.sign,
      signIndex: ascSign.signIndex,
      longitude: Number(sidAsc.toFixed(4)),
      signDegree: ascSign.signDegree,
      nakshatra: ascNak.name,
      pada: ascNak.pada,
    };
  }

  const sunSid = tropicalToSidereal(trop.planets.Sun.longitude, ayanamshaValue);
  const placements: PlanetaryPlacement[] = PLANET_ORDER.map((planet) => {
    const raw = trop.planets[planet];
    const sidLon = tropicalToSidereal(raw.longitude, ayanamshaValue);
    const signInfo = getSignInfo(sidLon);
    const nak = getNakshatraInfo(sidLon);
    const navamsa = getNavamsaSign(sidLon);
    const house = ascendant
      ? getHousePlacement(
          sidLon,
          signInfo.signIndex,
          ascendant.longitude,
          ascendant.signIndex,
          houseSystem
        )
      : null;

    return {
      planet,
      longitude: Number(sidLon.toFixed(4)),
      sign: signInfo.sign,
      signIndex: signInfo.signIndex,
      signDegree: signInfo.signDegree,
      house,
      nakshatra: nak.name,
      nakshatraLord: nak.lord,
      pada: nak.pada,
      isRetrograde: raw.isRetrograde,
      isCombust: isPlanetCombust(planet, sidLon, sunSid),
      dignity: getPlanetaryDignity(planet, signInfo.signIndex),
      navamsaSign: navamsa.sign,
      navamsaSignIndex: navamsa.signIndex,
    };
  });

  const moon = placements.find((p) => p.planet === 'Moon')!;
  const sun = placements.find((p) => p.planet === 'Sun')!;
  const mars = placements.find((p) => p.planet === 'Mars')!;

  // Group conjunctions by sign
  const bySign = new Map<number, { sign: string; house: number | null; planets: string[] }>();
  for (const p of placements) {
    const existing = bySign.get(p.signIndex);
    if (existing) {
      existing.planets.push(p.planet);
    } else {
      bySign.set(p.signIndex, { sign: p.sign, house: p.house, planets: [p.planet] });
    }
  }
  const conjunctions = Array.from(bySign.values()).filter((g) => g.planets.length >= 2);

  // Manglik Dosha check (Mars in 1, 2, 4, 7, 8, 12 from Lagna)
  const manglikHouses = new Set([1, 2, 4, 7, 8, 12]);
  let manglik: ChartResult['manglik'];
  if (birthTimeUnknown || mars.house === null) {
    manglik = {
      isManglik: false,
      severity: 'Unavailable',
      reason: 'Birth time is unknown; Ascendant house placement for Mars cannot be verified.',
    };
  } else if (manglikHouses.has(mars.house)) {
    const highHouses = new Set([7, 8]);
    manglik = {
      isManglik: true,
      severity: highHouses.has(mars.house) ? 'High' : 'Moderate',
      reason: `Mars is placed in House ${mars.house} (${mars.sign}) from Lagna.`,
    };
  } else {
    manglik = {
      isManglik: false,
      severity: 'None',
      reason: `Mars is in House ${mars.house} (${mars.sign}), outside traditional Manglik houses.`,
    };
  }

  const vimshottariDasha = calculateVimshottariDasha(moon.longitude, utcDate);
  const activeDasha = getActiveDasha(vimshottariDasha, options.targetDateForDasha);
  const aspects = computePlanetaryAspects(placements);
  const yogas = detectClassicalYogas(placements);

  return {
    meta: {
      ayanamsha: ayanamshaType,
      ayanamshaValue: Number(ayanamshaValue.toFixed(4)),
      zodiacMode: 'sidereal',
      houseSystem,
      latitude: profile.latitude,
      longitude: profile.longitude,
      timezone: profile.timezone,
      utcTimestamp: utcDate.toISOString(),
      birthTimeUnknown,
      ephemerisVersion: EPHEMERIS_VERSION,
      calculatedAt: new Date().toISOString(),
    },
    ascendant,
    moonSign: moon.sign,
    sunSign: sun.sign,
    janmaNakshatra: moon.nakshatra,
    janmaPada: moon.pada,
    placements,
    conjunctions,
    aspects,
    yogas,
    manglik,
    vimshottariDasha,
    activeDasha,
  };
}

export function calculateCurrentTransits(ayanamshaType: AyanamshaType = 'lahiri') {
  const now = new Date();
  const trop = computeTropicalPositions(now);
  const ayanamshaValue = getAyanamshaDegrees(trop.julianDate, ayanamshaType);

  return PLANET_ORDER.map((planet) => {
    const raw = trop.planets[planet];
    const sidLon = tropicalToSidereal(raw.longitude, ayanamshaValue);
    const signInfo = getSignInfo(sidLon);
    const nak = getNakshatraInfo(sidLon);
    return {
      planet,
      longitude: Number(sidLon.toFixed(4)),
      sign: signInfo.sign,
      signDegree: signInfo.signDegree,
      nakshatra: nak.name,
      pada: nak.pada,
      isRetrograde: raw.isRetrograde,
    };
  });
}
