import { describe, expect, it } from 'vitest';
import {
  calculateCurrentTransits,
  calculateGunaMilan,
  calculateKundli,
  calculatePanchang,
} from '../src/astrology';

describe('Vedic Astrology Engine', () => {
  const sampleDelhiProfile = {
    fullName: 'Aarav Sharma',
    gender: 'male' as const,
    birthDate: '1990-05-15',
    birthTime: '10:30:00',
    birthTimeUnknown: false,
    birthTimeAccuracy: 'exact' as const,
    birthplace: 'New Delhi, India',
    latitude: 28.6139,
    longitude: 77.209,
    timezone: 'Asia/Kolkata',
    isPrimary: true,
  };

  it('computes sidereal Kundli with Lahiri Ayanamsha, Ascendant, 9 planets, and 9 Mahadashas', () => {
    const chart = calculateKundli(sampleDelhiProfile, { ayanamsha: 'lahiri', houseSystem: 'whole_sign' });

    expect(chart.meta.ayanamsha).toBe('lahiri');
    expect(chart.meta.ayanamshaValue).toBeGreaterThan(23.6);
    expect(chart.meta.ayanamshaValue).toBeLessThan(23.85);
    expect(chart.ascendant).not.toBeNull();
    expect(chart.placements).toHaveLength(9);

    // Sun on May 15 in sidereal Lahiri is at ~0-1 deg Taurus
    const sun = chart.placements.find((p) => p.planet === 'Sun')!;
    expect(sun.sign).toBe('Taurus');
    expect(sun.signDegree).toBeLessThan(3);

    // Rahu & Ketu are always 180 degrees apart and retrograde
    const rahu = chart.placements.find((p) => p.planet === 'Rahu')!;
    const ketu = chart.placements.find((p) => p.planet === 'Ketu')!;
    expect(rahu.isRetrograde).toBe(true);
    expect(ketu.isRetrograde).toBe(true);
    const diff = Math.abs((rahu.longitude - ketu.longitude + 360) % 360);
    expect(Math.round(diff)).toBe(180);

    // Vimshottari Dasha has 9 Mahadashas
    expect(chart.vimshottariDasha).toHaveLength(9);
    expect(chart.activeDasha).not.toBeNull();
  });

  it('does not fabricate Ascendant or house placements when birth time is unknown', () => {
    const chart = calculateKundli({
      ...sampleDelhiProfile,
      birthTime: null,
      birthTimeUnknown: true,
      birthTimeAccuracy: 'unknown',
    });

    expect(chart.meta.birthTimeUnknown).toBe(true);
    expect(chart.ascendant).toBeNull();
    expect(chart.manglik.severity).toBe('Unavailable');
    for (const p of chart.placements) {
      expect(p.house).toBeNull();
    }
  });

  it('calculates 36-point Ashtakoota Guna Milan compatibility', () => {
    const chartA = calculateKundli(sampleDelhiProfile);
    const chartB = calculateKundli({
      ...sampleDelhiProfile,
      fullName: 'Diya Verma',
      birthDate: '1992-11-22',
      birthTime: '18:15:00',
    });
    const result = calculateGunaMilan(chartA, chartB);
    expect(result.maxScore).toBe(36);
    expect(result.kootas).toHaveLength(8);
    expect(result.totalScore).toBeGreaterThanOrEqual(0);
    expect(result.totalScore).toBeLessThanOrEqual(36);
  });

  it('calculates Daily Panchang with sunrise, sunset, tithi, nakshatra, yoga, karana', () => {
    const panchang = calculatePanchang('2026-03-21', 28.6139, 77.209, 'Asia/Kolkata');
    expect(panchang.tithi.name).toBeTruthy();
    expect(panchang.nakshatra.name).toBeTruthy();
    expect(panchang.yoga).toBeTruthy();
    expect(panchang.karana).toBeTruthy();
    expect(panchang.sunrise).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    expect(panchang.sunset).toMatch(/^\d{2}:\d{2}:\d{2}$/);
  });

  it('computes current sidereal planetary transits', () => {
    const transits = calculateCurrentTransits('lahiri');
    expect(transits).toHaveLength(9);
  });
});
