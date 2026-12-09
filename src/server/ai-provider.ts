import type { ChartResult } from '../shared/types';
import type { AppBindings } from './types';

export interface AIMessageInput {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AICompletionResult {
  content: string;
  provider: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  estimatedCostUsd: number;
  isMock: boolean;
}

export interface AIProviderStatus {
  configured: boolean;
  provider: string;
  model: string;
  isMockMode: boolean;
  message: string;
}

export function getAIProviderStatus(env: AppBindings): AIProviderStatus {
  const selected = env.AI_PROVIDER ?? 'mock';
  if (selected === 'openai' && env.OPENAI_API_KEY) {
    return {
      configured: true,
      provider: 'openai',
      model: env.OPENAI_MODEL ?? 'gpt-4o-mini',
      isMockMode: false,
      message: 'External LLM API configured.',
    };
  }
  if (selected === 'workers_ai' && env.AI) {
    return {
      configured: true,
      provider: 'workers_ai',
      model: env.OPENAI_MODEL ?? '@cf/meta/llama-3.1-8b-instruct',
      isMockMode: false,
      message: 'Cloudflare Workers AI configured.',
    };
  }
  const allowMock = env.APP_ENV !== 'production' && env.ALLOW_DEV_MOCK_AI !== 'false';
  if (allowMock) {
    return {
      configured: true,
      provider: 'dev_mock',
      model: 'astraveda-dev-mock-v1',
      isMockMode: true,
      message:
        'Development Mock AI active (for local testing only; configure Workers AI or OPENAI_API_KEY for production).',
    };
  }
  return {
    configured: false,
    provider: 'unconfigured',
    model: 'none',
    isMockMode: false,
    message: 'AI provider is not configured. Set OPENAI_API_KEY or bind Cloudflare Workers AI.',
  };
}

export function buildChartContextPrompt(
  profileName: string,
  chart: ChartResult | null,
  transits: Array<{ planet: string; sign: string; isRetrograde: boolean }>
): string {
  if (!chart) {
    return `No saved birth chart is attached yet. Answer general Vedic astrology questions clearly and invite the user to save a birth profile for personalised chart analysis.`;
  }

  const asc = chart.ascendant
    ? `${chart.ascendant.sign} (${chart.ascendant.signDegree.toFixed(2)}°, Nakshatra: ${chart.ascendant.nakshatra} Pada ${chart.ascendant.pada})`
    : 'Unavailable (birth time unknown — do not invent house placements)';

  const placementsText = chart.placements
    .map(
      (p) =>
        `- ${p.planet}: ${p.sign} ${p.signDegree.toFixed(2)}°${p.house ? ` (House ${p.house})` : ''}, ${p.nakshatra} Pada ${p.pada}, Dignity: ${p.dignity}${p.isRetrograde ? ' [Retrograde]' : ''}${p.isCombust ? ' [Combust]' : ''}, Navamsa: ${p.navamsaSign}`
    )
    .join('\n');

  const dashaText = chart.activeDasha
    ? `${chart.activeDasha.mahadasha} Mahadasha > ${chart.activeDasha.antardasha} Antardasha > ${chart.activeDasha.pratyantardasha} Pratyantardasha`
    : 'Unavailable';

  const transitText = transits
    .slice(0, 7)
    .map((t) => `${t.planet} in ${t.sign}${t.isRetrograde ? ' (R)' : ''}`)
    .join(', ');

  return [
    `VALIDATED VEDIC CHART CONTEXT FOR ${profileName}:`,
    `- Ayanamsha: ${chart.meta.ayanamsha} (${chart.meta.ayanamshaValue}°), House System: ${chart.meta.houseSystem}, Ephemeris: ${chart.meta.ephemerisVersion}`,
    `- Ascendant (Lagna): ${asc}`,
    `- Moon Sign (Rashi): ${chart.moonSign} | Sun Sign: ${chart.sunSign}`,
    `- Janma Nakshatra: ${chart.janmaNakshatra} Pada ${chart.janmaPada}`,
    `- Active Vimshottari Dasha: ${dashaText}`,
    `- Manglik Status: ${chart.manglik.severity} (${chart.manglik.reason})`,
    `- Planetary Placements:\n${placementsText}`,
    `- Current Sidereal Transits: ${transitText}`,
  ].join('\n');
}

export async function generateAIReply(
  env: AppBindings,
  systemInstruction: string,
  chartContext: string,
  history: AIMessageInput[],
  userQuestion: string,
  chart: ChartResult | null
): Promise<AICompletionResult> {
  const status = getAIProviderStatus(env);
  if (!status.configured) {
    throw new Error('AI_PROVIDER_NOT_CONFIGURED');
  }

  const messages: AIMessageInput[] = [
    {
      role: 'system',
      content: `${systemInstruction}\n\n${chartContext}`,
    },
    ...history.slice(-10),
    { role: 'user', content: userQuestion },
  ];

  if (status.provider === 'openai' && env.OPENAI_API_KEY) {
    const baseUrl = (env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/$/, '');
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: status.model,
        messages,
        temperature: 0.6,
        max_tokens: 800,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`LLM provider error (${res.status}): ${errText.slice(0, 200)}`);
    }
    const data: any = await res.json();
    const content = data.choices?.[0]?.message?.content ?? 'Unable to generate response.';
    const promptTokens = data.usage?.prompt_tokens ?? 0;
    const completionTokens = data.usage?.completion_tokens ?? 0;
    const estimatedCostUsd = Number(((promptTokens * 0.00015 + completionTokens * 0.0006) / 1000).toFixed(6));
    return {
      content,
      provider: 'openai',
      model: status.model,
      promptTokens,
      completionTokens,
      estimatedCostUsd,
      isMock: false,
    };
  }

  if (status.provider === 'workers_ai' && env.AI) {
    const out = await env.AI.run(status.model, { messages });
    const content = out?.response ?? out?.result?.response ?? 'Unable to generate response.';
    const promptTokens = Math.ceil(messages.map((m) => m.content.length).reduce((a, b) => a + b, 0) / 4);
    const completionTokens = Math.ceil(content.length / 4);
    return {
      content,
      provider: 'workers_ai',
      model: status.model,
      promptTokens,
      completionTokens,
      estimatedCostUsd: 0,
      isMock: false,
    };
  }

  // Development Mock Provider (clearly labeled)
  const lagna = chart?.ascendant ? `${chart.ascendant.sign} Lagna` : 'your Moon sign';
  const dasha = chart?.activeDasha
    ? `${chart.activeDasha.mahadasha} Mahadasha / ${chart.activeDasha.antardasha} Antardasha`
    : 'your current planetary cycle';
  const moon = chart ? `${chart.moonSign} (${chart.janmaNakshatra} Pada ${chart.janmaPada})` : 'your natal Moon';
  const keyPlanets = chart
    ? chart.placements
        .filter((p) => ['Jupiter', 'Saturn', 'Venus', 'Mercury'].includes(p.planet))
        .map((p) => `${p.planet} in ${p.sign}${p.house ? ` (House ${p.house})` : ''}`)
        .join(', ')
    : 'natal placements';

  const mockContent = [
    `**[Development Mock AI — Not a Production LLM]**`,
    ``,
    `Based on your validated chart calculations (**${lagna}**, Moon in **${moon}**, and active **${dasha}**):`,
    ``,
    `1. **Relevant Placements:** ${keyPlanets}.`,
    `2. **Classical Jyotish Perspective:** Regarding *"${userQuestion.slice(0, 120)}"*, traditional Vedic texts view the interplay between your active **${dasha}** lord and natal house placements as a period of deliberate alignment rather than fixed fate.`,
    `3. **Balanced Guidance:** Use this window for steady reflection and practical planning. Astrological insights highlight tendencies, not certainties, and do not replace professional career, medical, financial, or legal advice.`,
  ].join('\n');

  const promptTokens = Math.ceil(userQuestion.length / 4) + 180;
  const completionTokens = Math.ceil(mockContent.length / 4);

  return {
    content: mockContent,
    provider: 'dev_mock',
    model: status.model,
    promptTokens,
    completionTokens,
    estimatedCostUsd: 0,
    isMock: true,
  };
}
