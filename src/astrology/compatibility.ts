import type { ChartResult, GunaMilanResult } from '../shared/types';
import { getNakshatraInfo } from './nakshatra';
import { SIGN_LORDS } from './vedic';

// Sign-based Varna (0=Brahmin, 1=Kshatriya, 2=Vaishya, 3=Shudra)
const SIGN_VARNA = [1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0];
// Nakshatra Gana (0=Deva, 1=Manushya, 2=Rakshasa)
const NAK_GANA = [
  0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0,
];
// Nakshatra Nadi (0=Adi, 1=Madhya, 2=Antya)
const NAK_NADI = [
  0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2,
];

const PLANET_FRIENDS: Record<string, string[]> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};

export function calculateGunaMilan(chartA: ChartResult, chartB: ChartResult): GunaMilanResult {
  const moonA = chartA.placements.find((p) => p.planet === 'Moon')!;
  const moonB = chartB.placements.find((p) => p.planet === 'Moon')!;
  const nakA = getNakshatraInfo(moonA.longitude);
  const nakB = getNakshatraInfo(moonB.longitude);

  // 1. Varna (max 1)
  const varnaA = SIGN_VARNA[moonA.signIndex];
  const varnaB = SIGN_VARNA[moonB.signIndex];
  const varna = varnaA <= varnaB ? 1 : 0;

  // 2. Vashya (max 2)
  const signDiff = (moonB.signIndex - moonA.signIndex + 12) % 12;
  const vashya = signDiff === 0 || signDiff === 4 || signDiff === 8 ? 2 : signDiff % 2 === 0 ? 1 : 0.5;

  // 3. Tara (max 3)
  const taraCountA = ((nakB.index - nakA.index + 27) % 27) % 9 + 1;
  const taraCountB = ((nakA.index - nakB.index + 27) % 27) % 9 + 1;
  const badTaras = new Set([3, 5, 7]);
  const tara = (!badTaras.has(taraCountA) ? 1.5 : 0) + (!badTaras.has(taraCountB) ? 1.5 : 0);

  // 4. Yoni (max 4)
  const yoni = nakA.index === nakB.index ? 4 : Math.abs(nakA.index - nakB.index) % 4 === 0 ? 3 : 2;

  // 5. Graha Maitri (max 5)
  const lordA = SIGN_LORDS[moonA.signIndex];
  const lordB = SIGN_LORDS[moonB.signIndex];
  let grahaMaitri = 1;
  if (lordA === lordB) {
    grahaMaitri = 5;
  } else if (PLANET_FRIENDS[lordA]?.includes(lordB) && PLANET_FRIENDS[lordB]?.includes(lordA)) {
    grahaMaitri = 5;
  } else if (PLANET_FRIENDS[lordA]?.includes(lordB) || PLANET_FRIENDS[lordB]?.includes(lordA)) {
    grahaMaitri = 4;
  } else {
    grahaMaitri = 0.5;
  }

  // 6. Gana (max 6)
  const ganaA = NAK_GANA[nakA.index];
  const ganaB = NAK_GANA[nakB.index];
  const gana = ganaA === ganaB ? 6 : ganaA === 0 && ganaB === 1 ? 5 : ganaA === 2 || ganaB === 2 ? 1 : 3;

  // 7. Bhakoot (max 7) - 2/12, 5/9, 6/8 are classically inauspicious (0), others 7
  const bhakootDiff = ((moonB.signIndex - moonA.signIndex + 12) % 12) + 1;
  const badBhakoot = new Set([2, 6, 8, 12]);
  const bhakoot = badBhakoot.has(bhakootDiff) ? 0 : 7;

  // 8. Nadi (max 8)
  const nadi = NAK_NADI[nakA.index] !== NAK_NADI[nakB.index] ? 8 : 0;

  const kootas = [
    { name: 'Varna', score: varna, maxScore: 1, description: 'Spiritual & ego compatibility' },
    { name: 'Vashya', score: vashya, maxScore: 2, description: 'Mutual attraction & harmony' },
    { name: 'Tara', score: tara, maxScore: 3, description: 'Destiny & health alignment' },
    { name: 'Yoni', score: yoni, maxScore: 4, description: 'Temperament & intimacy' },
    { name: 'Graha Maitri', score: grahaMaitri, maxScore: 5, description: 'Mental & planetary friendship' },
    { name: 'Gana', score: gana, maxScore: 6, description: 'Nature & behavioral resonance' },
    { name: 'Bhakoot', score: bhakoot, maxScore: 7, description: 'Emotional & family prosperity' },
    { name: 'Nadi', score: nadi, maxScore: 8, description: 'Vitality & lineage harmony' },
  ];

  const totalScore = Number(kootas.reduce((acc, k) => acc + k.score, 0).toFixed(1));
  let verdict: GunaMilanResult['verdict'] = 'Challenging';
  if (totalScore >= 28) verdict = 'Excellent';
  else if (totalScore >= 21) verdict = 'Good';
  else if (totalScore >= 18) verdict = 'Average';

  const aManglik = chartA.manglik.isManglik;
  const bManglik = chartB.manglik.isManglik;
  const manglikCompatible =
    chartA.manglik.severity === 'Unavailable' || chartB.manglik.severity === 'Unavailable'
      ? true
      : aManglik === bManglik;

  return {
    totalScore,
    maxScore: 36,
    verdict,
    kootas,
    manglikCompatibility: {
      compatible: manglikCompatible,
      summary:
        chartA.manglik.severity === 'Unavailable' || chartB.manglik.severity === 'Unavailable'
          ? 'Manglik comparison is partial because one or both profiles have unknown birth time.'
          : manglikCompatible
            ? aManglik
              ? 'Both charts carry Manglik placement, which classically balances out.'
              : 'Neither chart shows Manglik Dosha from Lagna.'
            : 'One chart shows Manglik placement while the other does not; traditional review is advised.',
    },
  };
}
