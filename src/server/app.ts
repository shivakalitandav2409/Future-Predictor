import { Hono } from 'hono';
import { securityHeaders } from './middleware';
import aiRoutes from './routes/ai';
import type { AppContextEnv } from './types';

export const app = new Hono<AppContextEnv>().basePath('/api');

app.use('*', securityHeaders);

app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    service: 'astraveda-free-api',
    workersAiBound: Boolean(c.env.AI),
  });
});

app.route('/ai', aiRoutes);

app.notFound((c) => c.json({ error: 'API endpoint not found' }, 404));

app.onError((err, c) => {
  console.error('API error:', err);
  return c.json({ error: 'Internal server error' }, 500);
});

export default app;
