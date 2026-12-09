import { Hono } from 'hono';
import { securityHeaders, sessionMiddleware } from './middleware';
import adminRoutes from './routes/admin';
import aiRoutes from './routes/ai';
import astrologyRoutes from './routes/astrology';
import authRoutes from './routes/auth';
import marketplaceRoutes from './routes/marketplace';
import paymentRoutes from './routes/payments';
import publicRoutes from './routes/public';
import type { AppContextEnv } from './types';

export const app = new Hono<AppContextEnv>().basePath('/api');

app.use('*', securityHeaders);
app.use('*', sessionMiddleware);

app.get('/health', (c) => {
  return c.json({ status: 'ok', service: 'astraveda-api', timestamp: new Date().toISOString() });
});

app.route('/auth', authRoutes);
app.route('/', astrologyRoutes);
app.route('/ai', aiRoutes);
app.route('/', marketplaceRoutes);
app.route('/', paymentRoutes);
app.route('/admin', adminRoutes);
app.route('/', publicRoutes);

app.notFound((c) => c.json({ error: 'API endpoint not found' }, 404));

app.onError((err, c) => {
  console.error('Unhandled API error:', err);
  return c.json({ error: 'Internal server error' }, 500);
});

export default app;
