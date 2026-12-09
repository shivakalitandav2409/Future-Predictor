import { Hono } from 'hono';
import { BRAND_CONFIG } from '../../shared/brand';
import { generateId } from '../crypto';
import { requireAuth } from '../middleware';
import type { AppContextEnv } from '../types';

const publicRoutes = new Hono<AppContextEnv>();

publicRoutes.get('/public/brand', (c) => {
  return c.json({ brand: BRAND_CONFIG });
});

publicRoutes.get('/public/blog', async (c) => {
  const rows = await c.env.DB.prepare(
    'SELECT id, slug, title, excerpt, category, author_name, published_at FROM blog_posts WHERE is_published = 1 ORDER BY published_at DESC'
  ).all();
  return c.json({ posts: rows.results });
});

publicRoutes.get('/public/blog/:slug', async (c) => {
  const post = await c.env.DB.prepare(
    'SELECT * FROM blog_posts WHERE slug = ? AND is_published = 1'
  )
    .bind(c.req.param('slug'))
    .first();
  if (!post) return c.json({ error: 'Article not found' }, 404);
  return c.json({ post });
});

publicRoutes.post('/public/contact', async (c) => {
  const body = await c.req.json().catch(() => null);
  const name = String(body?.name ?? '').trim();
  const email = String(body?.email ?? '').trim();
  const subject = String(body?.subject ?? '').trim();
  const message = String(body?.message ?? '').trim();

  if (!name || !email || !subject || !message) {
    return c.json({ error: 'All fields are required' }, 400);
  }

  const id = generateId('cnt');
  await c.env.DB.prepare(
    'INSERT INTO contact_messages (id, name, email, subject, message) VALUES (?, ?, ?, ?, ?)'
  )
    .bind(id, name, email, subject, message)
    .run();

  return c.json({ id, submitted: true }, 201);
});

publicRoutes.get('/notifications', requireAuth, async (c) => {
  const user = c.get('user')!;
  const rows = await c.env.DB.prepare(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'
  )
    .bind(user.id)
    .all();
  return c.json({ notifications: rows.results });
});

publicRoutes.patch('/notifications/:id/read', requireAuth, async (c) => {
  const user = c.get('user')!;
  await c.env.DB.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?')
    .bind(c.req.param('id'), user.id)
    .run();
  return c.json({ ok: true });
});

export default publicRoutes;
