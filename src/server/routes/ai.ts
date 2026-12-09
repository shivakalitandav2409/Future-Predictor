import { Hono } from 'hono';
import { z } from 'zod';
import { runFreeAstrologyAI } from '../ai-provider';
import { checkRateLimit } from '../middleware';
import type { AppContextEnv } from '../types';

const aiRoutes = new Hono<AppContextEnv>();

const ChatRequestSchema = z.object({
  question: z.string().min(1).max(1200),
  nativeName: z.string().max(100).optional(),
  chart: z.any().nullable().optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(3000),
      })
    )
    .max(16)
    .optional()
    .default([]),
});

aiRoutes.get('/status', (c) => {
  const hasBinding = Boolean(c.env.AI);
  return c.json({
    workersAiAvailable: hasBinding,
    model: c.env.WORKERS_AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fast',
    fallbackAvailable: true,
  });
});

aiRoutes.post('/chat', async (c) => {
  const ip = c.req.header('CF-Connecting-IP') ?? 'local';
  if (!checkRateLimit(`ai:${ip}`, 25, 60)) {
    return c.json({ error: 'Rate limit reached (25 requests/minute). Please wait briefly.' }, 429);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid chat request', details: parsed.error.flatten() }, 400);
  }

  const reply = await runFreeAstrologyAI(
    c.env,
    parsed.data.question.trim(),
    parsed.data.chart ?? null,
    parsed.data.history,
    parsed.data.nativeName
  );

  return c.json(reply);
});

export default aiRoutes;
