import type { DashaPeriod } from '../shared/types';
import { getNakshatraInfo } from './nakshatra';

const DASHA_ORDER = [
  'Ketu',
  'Venus',
  'Sun',
  'Moon',
  'Mars',
  'Rahu',
  'Jupiter',
  'Saturn',
  'Mercury',
] as const;

const DASHA_YEARS: Record<string, number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};

const MS_PER_YEAR = 365.2425 * 24 * 3600 * 1000;

function addYears(date: Date, years: number): Date {
  return new Date(date.getTime() + years * MS_PER_YEAR);
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function calculateVimshottariDasha(
  moonSiderealLon: number,
  birthUtcDate: Date
): DashaPeriod[] {
  const nak = getNakshatraInfo(moonSiderealLon);
  const startLordIndex = DASHA_ORDER.indexOf(nak.lord as (typeof DASHA_ORDER)[number]);
  const firstYearsTotal = DASHA_YEARS[nak.lord];
  const remainingFraction = 1 - nak.fractionElapsed;
  const firstBalanceYears = firstYearsTotal * remainingFraction;

  // Virtual start of the first Mahadasha before birth
  let cursor = addYears(birthUtcDate, -(firstYearsTotal - firstBalanceYears));
  const mahadashas: DashaPeriod[] = [];

  for (let i = 0; i < 9; i++) {
    const mahaPlanet = DASHA_ORDER[(startLordIndex + i) % 9];
    const mahaYears = DASHA_YEARS[mahaPlanet];
    const mahaStart = new Date(cursor.getTime());
    const mahaEnd = addYears(mahaStart, mahaYears);

    // Antardasha sub-periods
    const mahaIdx = DASHA_ORDER.indexOf(mahaPlanet);
    let antarCursor = new Date(mahaStart.getTime());
    const antardashas: DashaPeriod[] = [];

    for (let j = 0; j < 9; j++) {
      const antarPlanet = DASHA_ORDER[(mahaIdx + j) % 9];
      const antarYears = (mahaYears * DASHA_YEARS[antarPlanet]) / 120;
      const antarStart = new Date(antarCursor.getTime());
      const antarEnd = addYears(antarStart, antarYears);

      // Pratyantardasha sub-periods
      const antarIdx = DASHA_ORDER.indexOf(antarPlanet);
      let pratCursor = new Date(antarStart.getTime());
      const pratyantars: DashaPeriod[] = [];

      for (let k = 0; k < 9; k++) {
        const pratPlanet = DASHA_ORDER[(antarIdx + k) % 9];
        const pratYears = (antarYears * DASHA_YEARS[pratPlanet]) / 120;
        const pratStart = new Date(pratCursor.getTime());
        const pratEnd = addYears(pratStart, pratYears);

        if (pratEnd > birthUtcDate) {
          pratyantars.push({
            level: 'pratyantardasha',
            planet: pratPlanet,
            parentPlanet: `${mahaPlanet}/${antarPlanet}`,
            startDate: isoDate(pratStart < birthUtcDate ? birthUtcDate : pratStart),
            endDate: isoDate(pratEnd),
          });
        }
        pratCursor = pratEnd;
      }

      if (antarEnd > birthUtcDate) {
        antardashas.push({
          level: 'antardasha',
          planet: antarPlanet,
          parentPlanet: mahaPlanet,
          startDate: isoDate(antarStart < birthUtcDate ? birthUtcDate : antarStart),
          endDate: isoDate(antarEnd),
          subPeriods: pratyantars,
        });
      }
      antarCursor = antarEnd;
    }

    mahadashas.push({
      level: 'mahadasha',
      planet: mahaPlanet,
      startDate: isoDate(mahaStart < birthUtcDate ? birthUtcDate : mahaStart),
      endDate: isoDate(mahaEnd),
      subPeriods: antardashas,
    });
    cursor = mahaEnd;
  }

  return mahadashas;
}

export function getActiveDasha(
  mahadashas: DashaPeriod[],
  targetDateStr: string = new Date().toISOString().slice(0, 10)
): { mahadasha: string; antardasha: string; pratyantardasha: string } | null {
  for (const maha of mahadashas) {
    if (targetDateStr >= maha.startDate && targetDateStr <= maha.endDate) {
      for (const antar of maha.subPeriods ?? []) {
        if (targetDateStr >= antar.startDate && targetDateStr <= antar.endDate) {
          for (const prat of antar.subPeriods ?? []) {
            if (targetDateStr >= prat.startDate && targetDateStr <= prat.endDate) {
              return {
                mahadasha: maha.planet,
                antardasha: antar.planet,
                pratyantardasha: prat.planet,
              };
            }
          }
          return {
            mahadasha: maha.planet,
            antardasha: antar.planet,
            pratyantardasha: antar.planet,
          };
        }
      }
      return {
        mahadasha: maha.planet,
        antardasha: maha.planet,
        pratyantardasha: maha.planet,
      };
    }
  }
  return null;
}
