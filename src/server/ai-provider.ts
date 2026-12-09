import {
  calculateCurrentTransits,
  generateRuleBasedInterpretation,
} from '../astrology';
import type { ChartResult } from '../shared/types';
import type { AppBindings } from './types';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AIResponsePayload {
  content: string;
  source: 'workers_ai' | 'rule_based_fallback';
  model: string;
  notice?: string;
}

const SYSTEM_PROMPT = `You are AstraVeda AI, a compassionate, knowledgeable Vedic Jyotish assistant.
Rules:
1. Interpret ONLY the validated sidereal chart calculations provided in the context. Never invent or recalculate planetary positions.
2. Explain which specific placements (Lagna, Moon sign, Nakshatra, Houses, Dasha, or Transits) inform your answer.
3. Distinguish traditional astrological interpretations from scientific facts.
4. Never guarantee future events (marriage, wealth, health, lifespan) and never give medical, legal, or financial advice.
5. Keep answers well-structured with clear headings and concise bullet points.`;

function formatChartSummary(chart: ChartResult | null, name?: string): string {
  if (!chart) {
    return 'No birth chart provided yet. Answer general Vedic astrology questions clearly and invite the user to enter birth details for personalised insights.';
  }
  const asc = chart.ascendant
    ? `${chart.ascendant.sign} (${chart.ascendant.signDegree.toFixed(1)}°, ${chart.ascendant.nakshatra} Pada ${chart.ascendant.pada})`
    : 'Unknown (birth time not provided — do not invent house placements)';
  const dasha = chart.activeDasha
    ? `${chart.activeDasha.mahadasha} > ${chart.activeDasha.antardasha} > ${chart.activeDasha.pratyantardasha}`
    : 'Unavailable';
  const planets = chart.placements
    .map(
      (p) =>
        `${p.planet}: ${p.sign} ${p.signDegree.toFixed(1)}°${p.house ? ` (H${p.house})` : ''}, ${p.nakshatra} P${p.pada}, ${p.dignity}${p.isRetrograde ? ' [R]' : ''}`
    )
    .join('; ');

  return [
    `Native: ${name || 'Visitor'} | Ayanamsha: ${chart.meta.ayanamsha} (${chart.meta.ayanamshaValue}°)`,
    `Ascendant: ${asc} | Moon: ${chart.moonSign} (${chart.janmaNakshatra} P${chart.janmaPada}) | Sun: ${chart.sunSign}`,
    `Active Dasha: ${dasha} | Manglik: ${chart.manglik.severity}`,
    `Placements: ${planets}`,
  ].join('\n');
}

export async function runFreeAstrologyAI(
  env: AppBindings,
  question: string,
  chart: ChartResult | null,
  history: ChatTurn[],
  nativeName?: string
): Promise<AIResponsePayload> {
  const model = env.WORKERS_AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fast';
  const transits = calculateCurrentTransits('lahiri');

  if (env.AI) {
    try {
      const messages = [
        { role: 'system', content: `${SYSTEM_PROMPT}\n\nCHART CONTEXT:\n${formatChartSummary(chart, nativeName)}` },
        ...history.slice(-8),
        { role: 'user', content: question },
      ];
      const result = await Promise.race([
        env.AI.run(model, { messages, max_tokens: 650, temperature: 0.6 }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('AI request timed out')), 4000)),
      ]);
      const text = result?.response ?? result?.result?.response;
      if (typeof text === 'string' && text.trim().length > 0) {
        return {
          content: text.trim(),
          source: 'workers_ai',
          model,
        };
      }
    } catch (err: any) {
      return {
        content: generateRuleBasedInterpretation(question, chart, transits),
        source: 'rule_based_fallback',
        model: 'deterministic-jyotish-rules-v1',
        notice: `Live Workers AI unavailable (${err?.message ?? 'quota or binding unavailable'}); showing deterministic rule-based interpretation.`,
      };
    }
  }

  return {
    content: generateRuleBasedInterpretation(question, chart, transits),
    source: 'rule_based_fallback',
    model: 'deterministic-jyotish-rules-v1',
    notice: 'Cloudflare Workers AI binding is not active in this environment; showing deterministic rule-based interpretation.',
  };
}
