import { Hono } from 'hono';
import { calculateCurrentTransits, calculateKundli } from '../../astrology';
import type { ChartResult } from '../../shared/types';
import {
  buildChartContextPrompt,
  generateAIReply,
  getAIProviderStatus,
} from '../ai-provider';
import { generateId } from '../crypto';
import { checkRateLimit, requireAuth } from '../middleware';
import type { AppContextEnv } from '../types';

const aiRoutes = new Hono<AppContextEnv>();

aiRoutes.get('/status', (c) => {
  return c.json(getAIProviderStatus(c.env));
});

aiRoutes.get('/conversations', requireAuth, async (c) => {
  const user = c.get('user')!;
  const rows = await c.env.DB.prepare(
    `SELECT c.*, bp.full_name AS profile_name
     FROM ai_conversations c
     LEFT JOIN birth_profiles bp ON bp.id = c.birth_profile_id
     WHERE c.user_id = ?
     ORDER BY c.updated_at DESC`
  )
    .bind(user.id)
    .all();
  return c.json({ conversations: rows.results });
});

aiRoutes.post('/conversations', requireAuth, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  const title = typeof body?.title === 'string' && body.title.trim() ? body.title.trim() : 'New Jyotish Consultation';
  const topic = typeof body?.topic === 'string' ? body.topic : 'general';
  const birthProfileId = typeof body?.birthProfileId === 'string' ? body.birthProfileId : null;

  const id = generateId('conv');
  await c.env.DB.prepare(
    `INSERT INTO ai_conversations (id, user_id, birth_profile_id, title, topic) VALUES (?, ?, ?, ?, ?)`
  )
    .bind(id, user.id, birthProfileId, title, topic)
    .run();

  return c.json({ id, title, topic, birthProfileId }, 201);
});

aiRoutes.get('/conversations/:id', requireAuth, async (c) => {
  const user = c.get('user')!;
  const id = c.req.param('id');
  const conv = await c.env.DB.prepare(
    'SELECT * FROM ai_conversations WHERE id = ? AND user_id = ?'
  )
    .bind(id, user.id)
    .first();
  if (!conv) return c.json({ error: 'Conversation not found' }, 404);

  const messages = await c.env.DB.prepare(
    'SELECT * FROM chat_messages WHERE conversation_id = ? ORDER BY created_at ASC'
  )
    .bind(id)
    .all();

  return c.json({ conversation: conv, messages: messages.results });
});

aiRoutes.delete('/conversations/:id', requireAuth, async (c) => {
  const user = c.get('user')!;
  await c.env.DB.prepare('DELETE FROM ai_conversations WHERE id = ? AND user_id = ?')
    .bind(c.req.param('id'), user.id)
    .run();
  return c.json({ deleted: true });
});

aiRoutes.post('/conversations/:id/messages', requireAuth, async (c) => {
  const user = c.get('user')!;
  const convId = c.req.param('id');

  const allowed = await checkRateLimit(c, `ai:${user.id}`, 30, 60);
  if (!allowed) return c.json({ error: 'AI rate limit reached. Please wait a minute.' }, 429);

  const conv = await c.env.DB.prepare(
    'SELECT * FROM ai_conversations WHERE id = ? AND user_id = ?'
  )
    .bind(convId, user.id)
    .first<any>();
  if (!conv) return c.json({ error: 'Conversation not found' }, 404);

  // Check explicit AI chart processing consent if a birth profile is attached
  if (conv.birth_profile_id) {
    const consent = await c.env.DB.prepare(
      `SELECT granted FROM user_consents WHERE user_id = ? AND consent_type = 'ai_chart_processing'`
    )
      .bind(user.id)
      .first<{ granted: number }>();
    if (!consent || consent.granted !== 1) {
      return c.json(
        {
          error: 'Explicit consent for AI chart processing is required before sharing birth chart data.',
          code: 'CONSENT_REQUIRED',
        },
        403
      );
    }
  }

  const body = await c.req.json().catch(() => null);
  const content = typeof body?.content === 'string' ? body.content.trim() : '';
  if (!content || content.length > 2000) {
    return c.json({ error: 'Message content must be between 1 and 2000 characters' }, 400);
  }

  let chart: ChartResult | null = null;
  let profileName = user.fullName;
  if (conv.birth_profile_id) {
    const bp = await c.env.DB.prepare(
      'SELECT * FROM birth_profiles WHERE id = ? AND user_id = ?'
    )
      .bind(conv.birth_profile_id, user.id)
      .first<any>();
    if (bp) {
      profileName = bp.full_name;
      chart = calculateKundli({
        fullName: bp.full_name,
        gender: bp.gender,
        birthDate: bp.birth_date,
        birthTime: bp.birth_time,
        birthTimeUnknown: bp.birth_time_unknown === 1,
        birthTimeAccuracy: bp.birth_time_accuracy,
        birthplace: bp.birthplace,
        latitude: bp.latitude,
        longitude: bp.longitude,
        timezone: bp.timezone,
        isPrimary: false,
      });
    }
  }

  const historyRows = await c.env.DB.prepare(
    'SELECT role, content FROM chat_messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT 20'
  )
    .bind(convId)
    .all<{ role: 'user' | 'assistant' | 'system'; content: string }>();

  const sysSetting = await c.env.DB.prepare(
    `SELECT value FROM admin_settings WHERE key = 'ai_system_prompt'`
  ).first<{ value: string }>();
  const systemPrompt =
    sysSetting?.value ??
    'You are AstraVeda AI, a Vedic Jyotish assistant. Interpret only the provided validated chart calculations.';

  const chartContext = buildChartContextPrompt(
    profileName,
    chart,
    calculateCurrentTransits('lahiri')
  );

  const userMsgId = generateId('msg');
  await c.env.DB.prepare(
    `INSERT INTO chat_messages (id, conversation_id, role, content) VALUES (?, ?, 'user', ?)`
  )
    .bind(userMsgId, convId, content)
    .run();

  try {
    const reply = await generateAIReply(
      c.env,
      systemPrompt,
      chartContext,
      historyRows.results,
      content,
      chart
    );

    const assistantMsgId = generateId('msg');
    await c.env.DB.batch([
      c.env.DB.prepare(
        `INSERT INTO chat_messages (id, conversation_id, role, content, provider, model, prompt_tokens, completion_tokens, estimated_cost_usd, is_mock)
         VALUES (?, ?, 'assistant', ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        assistantMsgId,
        convId,
        reply.content,
        reply.provider,
        reply.model,
        reply.promptTokens,
        reply.completionTokens,
        reply.estimatedCostUsd,
        reply.isMock ? 1 : 0
      ),
      c.env.DB.prepare(
        `UPDATE ai_conversations SET updated_at = datetime('now') WHERE id = ?`
      ).bind(convId),
    ]);

    return c.json({
      userMessage: { id: userMsgId, role: 'user', content },
      assistantMessage: {
        id: assistantMsgId,
        role: 'assistant',
        content: reply.content,
        provider: reply.provider,
        model: reply.model,
        isMock: reply.isMock,
      },
    });
  } catch (err: any) {
    if (err?.message === 'AI_PROVIDER_NOT_CONFIGURED') {
      return c.json(
        {
          error: 'AI provider is not configured. Please configure Workers AI or an external LLM API key.',
          code: 'AI_PROVIDER_NOT_CONFIGURED',
        },
        503
      );
    }
    return c.json({ error: err?.message ?? 'AI generation failed' }, 502);
  }
});

aiRoutes.post('/messages/:id/save', requireAuth, async (c) => {
  const user = c.get('user')!;
  const messageId = c.req.param('id');
  await c.env.DB.prepare(
    `INSERT OR IGNORE INTO saved_responses (id, user_id, message_id) VALUES (?, ?, ?)`
  )
    .bind(generateId('sav'), user.id, messageId)
    .run();
  return c.json({ saved: true });
});

aiRoutes.get('/saved', requireAuth, async (c) => {
  const user = c.get('user')!;
  const rows = await c.env.DB.prepare(
    `SELECT sr.id, sr.created_at AS saved_at, cm.content, cm.model, cm.is_mock
     FROM saved_responses sr
     JOIN chat_messages cm ON cm.id = sr.message_id
     WHERE sr.user_id = ?
     ORDER BY sr.created_at DESC`
  )
    .bind(user.id)
    .all();
  return c.json({ saved: rows.results });
});

export default aiRoutes;
