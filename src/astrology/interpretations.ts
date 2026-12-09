import type {
  ChartResult,
  PlanetaryAspect,
  PlanetaryPlacement,
  YogaCombination,
} from '../shared/types';
import { ZODIAC_SIGNS } from './vedic';

export const RASHI_PROFILES: Record<
  string,
  {
    sanskrit: string;
    element: 'Fire' | 'Earth' | 'Air' | 'Water';
    lord: string;
    quality: string;
    traits: string;
    symbol: string;
  }
> = {
  Aries: { sanskrit: 'Mesha', element: 'Fire', lord: 'Mars', quality: 'Movable (Chara)', traits: 'Initiative, courage, pioneering drive, directness', symbol: '♈' },
  Taurus: { sanskrit: 'Vrishabha', element: 'Earth', lord: 'Venus', quality: 'Fixed (Sthira)', traits: 'Steadiness, sensory appreciation, patience, resourcefulness', symbol: '♉' },
  Gemini: { sanskrit: 'Mithuna', element: 'Air', lord: 'Mercury', quality: 'Dual (Dwiswabhava)', traits: 'Curiosity, articulation, adaptability, analytical wit', symbol: '♊' },
  Cancer: { sanskrit: 'Karka', element: 'Water', lord: 'Moon', quality: 'Movable (Chara)', traits: 'Empathy, intuition, nurturing instincts, emotional depth', symbol: '♋' },
  Leo: { sanskrit: 'Simha', element: 'Fire', lord: 'Sun', quality: 'Fixed (Sthira)', traits: 'Leadership, dignity, creative warmth, generosity', symbol: '♌' },
  Virgo: { sanskrit: 'Kanya', element: 'Earth', lord: 'Mercury', quality: 'Dual (Dwiswabhava)', traits: 'Precision, service, discernment, practical craft', symbol: '♍' },
  Libra: { sanskrit: 'Tula', element: 'Air', lord: 'Venus', quality: 'Movable (Chara)', traits: 'Balance, diplomacy, aesthetic harmony, partnership', symbol: '♎' },
  Scorpio: { sanskrit: 'Vrishchika', element: 'Water', lord: 'Mars', quality: 'Fixed (Sthira)', traits: 'Intensity, resilience, investigative focus, transformation', symbol: '♏' },
  Sagittarius: { sanskrit: 'Dhanu', element: 'Fire', lord: 'Jupiter', quality: 'Dual (Dwiswabhava)', traits: 'Philosophy, optimism, higher learning, dharma', symbol: '♐' },
  Capricorn: { sanskrit: 'Makara', element: 'Earth', lord: 'Saturn', quality: 'Movable (Chara)', traits: 'Discipline, endurance, structure, long-term ambition', symbol: '♑' },
  Aquarius: { sanskrit: 'Kumbha', element: 'Air', lord: 'Saturn', quality: 'Fixed (Sthira)', traits: 'Innovation, humanitarian outlook, independence, systems thinking', symbol: '♒' },
  Pisces: { sanskrit: 'Meena', element: 'Water', lord: 'Jupiter', quality: 'Dual (Dwiswabhava)', traits: 'Compassion, imagination, spirituality, holistic insight', symbol: '♓' },
};

export const HOUSE_MEANINGS: Record<number, { name: string; domain: string; summary: string }> = {
  1: { name: 'Tanu Bhava (1st House)', domain: 'Self, Vitality & Path', summary: 'Represents physical constitution, outward temperament, self-direction, and how you initiate life chapters.' },
  2: { name: 'Dhana Bhava (2nd House)', domain: 'Wealth, Speech & Family', summary: 'Governs accumulated resources, vocal expression, values, and early family foundation.' },
  3: { name: 'Sahaja Bhava (3rd House)', domain: 'Courage, Skills & Siblings', summary: 'Reflects self-effort, communication, writing, short journeys, and sibling bonds.' },
  4: { name: 'Sukha Bhava (4th House)', domain: 'Home, Mother & Inner Peace', summary: 'Indicates emotional security, domestic life, property, vehicles, and foundational education.' },
  5: { name: 'Putra Bhava (5th House)', domain: 'Creativity, Intellect & Children', summary: 'Associated with creative intelligence, romance, speculative wisdom, mantra, and progeny.' },
  6: { name: 'Ripu Bhava (6th House)', domain: 'Service, Health & Obstacles', summary: 'Covers daily routines, problem-solving, competition, debt management, and physical resilience.' },
  7: { name: 'Kalatra Bhava (7th House)', domain: 'Marriage & Partnerships', summary: 'Represents committed partnerships, spouse dynamics, contracts, and public collaboration.' },
  8: { name: 'Randhra Bhava (8th House)', domain: 'Transformation & Research', summary: 'Relates to deep psychological renewal, shared assets, longevity, and esoteric inquiry.' },
  9: { name: 'Dharma Bhava (9th House)', domain: 'Fortune, Dharma & Higher Learning', summary: 'Governs mentors, philosophy, long-distance travel, ethics, and grace.' },
  10: { name: 'Karma Bhava (10th House)', domain: 'Career, Authority & Karma', summary: 'Indicates vocation, public reputation, leadership responsibility, and tangible achievements.' },
  11: { name: 'Labha Bhava (11th House)', domain: 'Gains, Networks & Aspirations', summary: 'Reflects income flow, supportive communities, elder siblings, and fulfillment of long-term goals.' },
  12: { name: 'Vyaya Bhava (12th House)', domain: 'Solitude, Expenses & Liberation', summary: 'Governs rest, foreign lands, charitable release, subconscious patterns, and spiritual moksha.' },
};

export const PLANET_MEANINGS: Record<string, { role: string; summary: string }> = {
  Sun: { role: 'Atma Karaka (Soul & Authority)', summary: 'Signifies vitality, core identity, leadership, fatherly archetypes, and clarity of purpose.' },
  Moon: { role: 'Manas Karaka (Mind & Emotions)', summary: 'Governs emotional rhythm, intuition, receptivity, comfort, and maternal nurturing.' },
  Mars: { role: 'Bhratri Karaka (Energy & Courage)', summary: 'Represents drive, willpower, technical execution, assertiveness, and protective action.' },
  Mercury: { role: 'Buddhi Karaka (Intellect & Speech)', summary: 'Rules analytical reasoning, commerce, language, adaptability, and pattern recognition.' },
  Jupiter: { role: 'Guru (Wisdom & Expansion)', summary: 'Signifies dharma, mentorship, optimism, ethical judgment, and constructive growth.' },
  Venus: { role: 'Kalatra Karaka (Harmony & Art)', summary: 'Governs affection, aesthetics, diplomacy, comfort, and relational grace.' },
  Saturn: { role: 'Karma Karaka (Discipline & Time)', summary: 'Represents perseverance, structure, accountability, realism, and enduring mastery.' },
  Rahu: { role: 'North Node (Ambition & Innovation)', summary: 'Amplifies worldly curiosity, unconventional paths, breakthroughs, and intense focus.' },
  Ketu: { role: 'South Node (Detachment & Insight)', summary: 'Points toward past mastery, spiritual discernment, minimalism, and intuitive precision.' },
};

export function computePlanetaryAspects(placements: PlanetaryPlacement[]): PlanetaryAspect[] {
  const aspects: PlanetaryAspect[] = [];

  for (const p of placements) {
    const offsets = [7];
    if (p.planet === 'Mars') offsets.push(4, 8);
    if (p.planet === 'Jupiter') offsets.push(5, 9);
    if (p.planet === 'Saturn') offsets.push(3, 10);

    for (const offset of offsets) {
      const targetSignIdx = (p.signIndex + offset - 1) % 12;
      const targetHouse = p.house !== null ? ((p.house + offset - 2) % 12) + 1 : null;
      const aspectingPlanets = placements
        .filter((other) => other.signIndex === targetSignIdx && other.planet !== p.planet)
        .map((other) => other.planet);

      aspects.push({
        fromPlanet: p.planet,
        fromHouse: p.house,
        toHouse: targetHouse,
        toSign: ZODIAC_SIGNS[targetSignIdx],
        aspectType: offset === 7 ? '7th (Full)' : `${offset}th (Special)`,
        aspectingPlanets,
      });
    }
  }
  return aspects;
}

export function detectClassicalYogas(placements: PlanetaryPlacement[]): YogaCombination[] {
  const yogas: YogaCombination[] = [];
  const get = (name: string) => placements.find((p) => p.planet === name);

  const sun = get('Sun');
  const moon = get('Moon');
  const mars = get('Mars');
  const mercury = get('Mercury');
  const jupiter = get('Jupiter');

  if (sun && mercury && sun.signIndex === mercury.signIndex) {
    yogas.push({
      name: 'Budhaditya Yoga',
      description: 'Sun and Mercury occupy the same sign, classically associated with sharp intellect and analytical communication.',
      planets: ['Sun', 'Mercury'],
    });
  }

  if (moon && jupiter) {
    const diff = ((jupiter.signIndex - moon.signIndex + 12) % 12) + 1;
    if ([1, 4, 7, 10].includes(diff)) {
      yogas.push({
        name: 'Gajakesari Yoga',
        description: 'Jupiter is in a Kendra (1st, 4th, 7th, or 10th) from the Moon, traditionally linked with wisdom, goodwill, and resilience.',
        planets: ['Moon', 'Jupiter'],
      });
    }
  }

  if (moon && mars && moon.signIndex === mars.signIndex) {
    yogas.push({
      name: 'Chandra-Mangala Yoga',
      description: 'Moon and Mars conjoin, classically symbolizing energetic drive and resourcefulness when balanced with patience.',
      planets: ['Moon', 'Mars'],
    });
  }

  const kendraHouses = new Set([1, 4, 7, 10]);
  for (const p of placements) {
    if (
      ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].includes(p.planet) &&
      p.house !== null &&
      kendraHouses.has(p.house) &&
      (p.dignity === 'Exalted' || p.dignity === 'Own')
    ) {
      yogas.push({
        name: `Pancha Mahapurusha (${p.planet})`,
        description: `${p.planet} is in ${p.dignity} dignity in Kendra House ${p.house}, a classical strength indicator.`,
        planets: [p.planet],
      });
    }
  }

  return yogas;
}

export function generateRuleBasedInterpretation(
  question: string,
  chart: ChartResult | null,
  transits: Array<{ planet: string; sign: string; isRetrograde: boolean }>
): string {
  if (!chart) {
    return [
      '**[Rule-Based Offline Interpretation — No Birth Chart Attached]**',
      '',
      'Please enter your birth details first so I can reference your calculated Lagna, Moon sign, Nakshatra, and Vimshottari Dasha.',
      '',
      '*Note: This response is generated by our deterministic rule-based Jyotish engine, not an external LLM.*',
    ].join('\n');
  }

  const q = question.toLowerCase();
  const lagna = chart.ascendant ? `${chart.ascendant.sign} Lagna (${chart.ascendant.signDegree.toFixed(1)}°)` : 'Unknown Lagna (birth time omitted)';
  const dasha = chart.activeDasha
    ? `${chart.activeDasha.mahadasha} Mahadasha / ${chart.activeDasha.antardasha} Antardasha`
    : 'N/A';

  const findHouse = (h: number) => chart.placements.filter((p) => p.house === h);
  const lines: string[] = [
    '**[Rule-Based Offline Interpretation — Deterministic Jyotish Engine]**',
    '',
    `Your chart anchors on **${lagna}**, Moon in **${chart.moonSign}** (**${chart.janmaNakshatra}**, Pada ${chart.janmaPada}), and active **${dasha}**.`,
    '',
  ];

  if (q.includes('career') || q.includes('profession') || q.includes('tenth') || q.includes('10th') || q.includes('job')) {
    const h10 = findHouse(10);
    const saturn = chart.placements.find((p) => p.planet === 'Saturn')!;
    lines.push(
      `**Career & 10th House Analysis:**`,
      h10.length
        ? `- Your 10th house holds **${h10.map((p) => `${p.planet} (${p.sign}, ${p.dignity})`).join(', ')}**, shaping your public responsibilities and professional style.`
        : `- Your 10th house has no natal planets, so its results are guided by the 10th sign lord and **Saturn** (Karma Karaka, placed in **${saturn.sign}**${saturn.house ? `, House ${saturn.house}` : ''}).`,
      `- Your current **${dasha}** highlights steady skill-building and structured execution.`
    );
  } else if (q.includes('marriage') || q.includes('relationship') || q.includes('love') || q.includes('seventh') || q.includes('7th') || q.includes('compat')) {
    const h7 = findHouse(7);
    const venus = chart.placements.find((p) => p.planet === 'Venus')!;
    lines.push(
      `**Marriage & 7th House Analysis:**`,
      h7.length
        ? `- Your 7th house contains **${h7.map((p) => `${p.planet} (${p.sign})`).join(', ')}**, influencing partnership expectations.`
        : `- With an unoccupied 7th house, look to **Venus** (in **${venus.sign}**${venus.house ? `, House ${venus.house}` : ''}, Navamsa: **${venus.navamsaSign}**) for relational harmony.`,
      `- Traditional Manglik status: **${chart.manglik.severity}** (${chart.manglik.reason}).`
    );
  } else if (q.includes('money') || q.includes('wealth') || q.includes('finance') || q.includes('second') || q.includes('eleventh')) {
    const h2 = findHouse(2);
    const h11 = findHouse(11);
    const jupiter = chart.placements.find((p) => p.planet === 'Jupiter')!;
    lines.push(
      `**Wealth & Prosperity Houses (2nd & 11th):**`,
      `- 2nd House (Resources): ${h2.length ? h2.map((p) => p.planet).join(', ') : 'Unoccupied — governed by sign lord'}.`,
      `- 11th House (Gains): ${h11.length ? h11.map((p) => p.planet).join(', ') : 'Unoccupied — governed by sign lord'}.`,
      `- **Jupiter** (classical Dhana Karaka) is in **${jupiter.sign}** (${jupiter.dignity}).`
    );
  } else if (q.includes('saturn') || q.includes('rahu') || q.includes('nakshatra')) {
    const saturn = chart.placements.find((p) => p.planet === 'Saturn')!;
    const rahu = chart.placements.find((p) => p.planet === 'Rahu')!;
    lines.push(
      `**Key Planetary & Nakshatra Insights:**`,
      `- **Saturn:** ${saturn.sign} ${saturn.signDegree.toFixed(1)}°${saturn.house ? ` (House ${saturn.house})` : ''}, ${saturn.nakshatra}, Dignity: ${saturn.dignity}${saturn.isRetrograde ? ' [Retrograde]' : ''}.`,
      `- **Rahu:** ${rahu.sign} ${rahu.signDegree.toFixed(1)}°${rahu.house ? ` (House ${rahu.house})` : ''}, ${rahu.nakshatra}.`,
      `- **Moon Nakshatra:** ${chart.janmaNakshatra} (Pada ${chart.janmaPada}).`
    );
  } else {
    const yogasText = chart.yogas.length
      ? chart.yogas.map((y) => y.name).join(', ')
      : 'Balanced planetary distribution';
    const transitSummary = transits
      .slice(0, 4)
      .map((t) => `${t.planet} in ${t.sign}`)
      .join(', ');
    lines.push(
      `**Kundli Overview:**`,
      `- **Sun:** ${chart.sunSign} | **Moon:** ${chart.moonSign} | **Yogas:** ${yogasText}.`,
      `- **Active Dasha:** ${dasha}.`,
      `- **Current Transits:** ${transitSummary}.`
    );
  }

  lines.push(
    '',
    '*Disclaimer: Traditional Vedic interpretations offer reflective perspective, not scientific certainty or guaranteed future outcomes, and do not replace medical, legal, or financial advice.*'
  );

  return lines.join('\n');
}
