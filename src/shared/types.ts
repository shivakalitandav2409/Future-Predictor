import { z } from 'zod';

export type UserRole = 'user' | 'astrologer' | 'admin' | 'super_admin';

export type AyanamshaType = 'lahiri' | 'raman' | 'kp';
export type HouseSystemType = 'whole_sign' | 'equal';
export type ChartStyle = 'north' | 'south';

export const BirthProfileInputSchema = z.object({
  fullName: z.string().min(2).max(120),
  gender: z.enum(['male', 'female', 'other', 'unspecified']).default('unspecified'),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
  birthTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).nullable().optional(),
  birthTimeUnknown: z.boolean().default(false),
  birthTimeAccuracy: z.enum(['exact', 'approximate', 'unknown']).default('exact'),
  birthplace: z.string().min(2).max(160),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().min(2).max(80),
  isPrimary: z.boolean().default(false),
});

export type BirthProfileInput = z.infer<typeof BirthProfileInputSchema>;

export interface PlanetaryPlacement {
  planet: string;
  longitude: number;
  sign: string;
  signIndex: number;
  signDegree: number;
  house: number | null;
  nakshatra: string;
  nakshatraLord: string;
  pada: number;
  isRetrograde: boolean;
  isCombust: boolean;
  dignity: 'Exalted' | 'Own' | 'Friendly' | 'Neutral' | 'Enemy' | 'Debilitated';
  navamsaSign: string;
  navamsaSignIndex: number;
}

export interface DashaPeriod {
  level: 'mahadasha' | 'antardasha' | 'pratyantardasha';
  planet: string;
  parentPlanet?: string;
  startDate: string;
  endDate: string;
  subPeriods?: DashaPeriod[];
}

export interface ChartResult {
  meta: {
    ayanamsha: AyanamshaType;
    ayanamshaValue: number;
    zodiacMode: 'sidereal';
    houseSystem: HouseSystemType;
    latitude: number;
    longitude: number;
    timezone: string;
    utcTimestamp: string;
    birthTimeUnknown: boolean;
    ephemerisVersion: string;
    calculatedAt: string;
  };
  ascendant: {
    sign: string;
    signIndex: number;
    longitude: number;
    signDegree: number;
    nakshatra: string;
    pada: number;
  } | null;
  moonSign: string;
  sunSign: string;
  janmaNakshatra: string;
  janmaPada: number;
  placements: PlanetaryPlacement[];
  conjunctions: Array<{ house: number | null; sign: string; planets: string[] }>;
  manglik: {
    isManglik: boolean;
    severity: 'None' | 'Low' | 'Moderate' | 'High' | 'Unavailable';
    reason: string;
  };
  vimshottariDasha: DashaPeriod[];
  activeDasha: {
    mahadasha: string;
    antardasha: string;
    pratyantardasha: string;
  } | null;
}

export interface GunaMilanResult {
  totalScore: number;
  maxScore: 36;
  verdict: 'Excellent' | 'Good' | 'Average' | 'Challenging';
  kootas: Array<{
    name: string;
    score: number;
    maxScore: number;
    description: string;
  }>;
  manglikCompatibility: {
    compatible: boolean;
    summary: string;
  };
}

export interface PanchangResult {
  date: string;
  timezone: string;
  latitude: number;
  longitude: number;
  vara: string;
  tithi: { name: string; paksha: 'Shukla' | 'Krishna'; number: number };
  nakshatra: { name: string; lord: string; pada: number };
  yoga: string;
  karana: string;
  sunrise: string;
  sunset: string;
  rahuKaal: string;
  abhijitMuhurta: string;
  moonSign: string;
  sunSign: string;
}
