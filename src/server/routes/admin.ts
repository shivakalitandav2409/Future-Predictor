import { Hono } from 'hono';
import { generateId } from '../crypto';
import { logAudit, requireRole } from '../middleware';
import type { AppContextEnv } from '../types';

const admin = new Hono<AppContextEnv>();

admin.use('*', requireRole('admin', 'super_admin'));

admin.get('/analytics', async (c) => {
  const [users, verifiedUsers, bookings, revenue, aiUsage, astrologers] = await Promise.all([
    c.env.DB.prepare('SELECT COUNT(*) AS count FROM users').first<{ count: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) AS count FROM users WHERE email_verified = 1').first<{ count: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) AS count FROM bookings').first<{ count: number }>(),
    c.env.DB.prepare("SELECT COALESCE(SUM(amount_inr), 0) AS total FROM payment_orders WHERE status = 'paid'").first<{ total: number }>(),
    c.env.DB.prepare(
      'SELECT COUNT(*) AS messages, COALESCE(SUM(prompt_tokens + completion_tokens), 0) AS tokens, COALESCE(SUM(estimated_cost_usd), 0) AS cost FROM chat_messages WHERE role = "assistant"'
    ).first<{ messages: number; tokens: number; cost: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) AS count FROM astrologers').first<{ count: number }>(),
  ]);

  return c.json({
    totalUsers: users?.count ?? 0,
    verifiedUsers: verifiedUsers?.count ?? 0,
    totalBookings: bookings?.count ?? 0,
    revenueInr: revenue?.total ?? 0,
    aiMessages: aiUsage?.messages ?? 0,
    aiTokens: aiUsage?.tokens ?? 0,
    aiCostUsd: Number((aiUsage?.cost ?? 0).toFixed(4)),
    totalAstrologers: astrologers?.count ?? 0,
  });
});

admin.get('/users', async (c) => {
  const rows = await c.env.DB.prepare(
    'SELECT id, email, full_name, role, email_verified, is_active, created_at FROM users ORDER BY created_at DESC LIMIT 100'
  ).all();
  return c.json({ users: rows.results });
});

admin.patch('/users/:id', async (c) => {
  const actor = c.get('user')!;
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  if (typeof body?.isActive === 'boolean') {
    await c.env.DB.prepare('UPDATE users SET is_active = ? WHERE id = ?')
      .bind(body.isActive ? 1 : 0, id)
      .run();
  }
  if (typeof body?.role === 'string' && actor.role === 'super_admin') {
    await c.env.DB.prepare('UPDATE users SET role = ? WHERE id = ?').bind(body.role, id).run();
  }
  await logAudit(c.env.DB, actor.id, 'admin.user_updated', 'user', id, body ?? {});
  return c.json({ ok: true });
});

admin.get('/astrologers', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM astrologers ORDER BY created_at DESC').all();
  return c.json({ astrologers: rows.results });
});

admin.patch('/astrologers/:id', async (c) => {
  const actor = c.get('user')!;
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  if (body?.approvalStatus) {
    await c.env.DB.prepare('UPDATE astrologers SET approval_status = ?, is_verified = ? WHERE id = ?')
      .bind(body.approvalStatus, body.approvalStatus === 'approved' ? 1 : 0, id)
      .run();
  }
  await logAudit(c.env.DB, actor.id, 'admin.astrologer_updated', 'astrologer', id, body ?? {});
  return c.json({ ok: true });
});

admin.get('/bookings', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT b.*, u.email AS user_email, a.display_name AS astrologer_name
     FROM bookings b
     JOIN users u ON u.id = b.user_id
     JOIN astrologers a ON a.id = b.astrologer_id
     ORDER BY b.created_at DESC LIMIT 100`
  ).all();
  return c.json({ bookings: rows.results });
});

admin.get('/payments', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT po.*, u.email AS user_email FROM payment_orders po JOIN users u ON u.id = po.user_id ORDER BY po.created_at DESC LIMIT 100`
  ).all();
  return c.json({ payments: rows.results });
});

admin.post('/payments/:id/refund', async (c) => {
  const actor = c.get('user')!;
  const id = c.req.param('id');
  const order = await c.env.DB.prepare('SELECT * FROM payment_orders WHERE id = ?').bind(id).first<any>();
  if (!order || order.status !== 'paid') {
    return c.json({ error: 'Only paid orders can be refunded' }, 400);
  }
  await c.env.DB.prepare("UPDATE payment_orders SET status = 'refunded', updated_at = datetime('now') WHERE id = ?")
    .bind(id)
    .run();
  await logAudit(c.env.DB, actor.id, 'admin.payment_refunded', 'payment_order', id);
  return c.json({ ok: true });
});

admin.get('/reviews', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT r.*, u.full_name AS user_name, a.display_name AS astrologer_name
     FROM reviews r JOIN users u ON u.id = r.user_id JOIN astrologers a ON a.id = r.astrologer_id
     ORDER BY r.created_at DESC LIMIT 100`
  ).all();
  return c.json({ reviews: rows.results });
});

admin.patch('/reviews/:id', async (c) => {
  const actor = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  await c.env.DB.prepare('UPDATE reviews SET status = ? WHERE id = ?')
    .bind(String(body?.status ?? 'published'), c.req.param('id'))
    .run();
  await logAudit(c.env.DB, actor.id, 'admin.review_moderated', 'review', c.req.param('id'), body ?? {});
  return c.json({ ok: true });
});

admin.get('/blog', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM blog_posts ORDER BY published_at DESC').all();
  return c.json({ posts: rows.results });
});

admin.post('/blog', async (c) => {
  const actor = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  const id = generateId('post');
  const slug = String(body?.title ?? 'article')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') + '-' + id.slice(-4);
  await c.env.DB.prepare(
    `INSERT INTO blog_posts (id, slug, title, excerpt, content_md, category, author_name, is_published)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
  )
    .bind(
      id,
      slug,
      String(body?.title ?? ''),
      String(body?.excerpt ?? ''),
      String(body?.contentMd ?? ''),
      String(body?.category ?? 'Vedic Foundations'),
      actor.fullName
    )
    .run();
  await logAudit(c.env.DB, actor.id, 'admin.blog_created', 'blog_post', id);
  return c.json({ id, slug }, 201);
});

admin.get('/coupons', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM coupons ORDER BY code ASC').all();
  return c.json({ coupons: rows.results });
});

admin.post('/coupons', async (c) => {
  const actor = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  const id = generateId('coup');
  await c.env.DB.prepare(
    `INSERT INTO coupons (id, code, discount_percent, max_uses, is_active) VALUES (?, ?, ?, ?, 1)`
  )
    .bind(id, String(body?.code ?? '').toUpperCase(), Number(body?.discountPercent ?? 10), Number(body?.maxUses ?? 100))
    .run();
  await logAudit(c.env.DB, actor.id, 'admin.coupon_created', 'coupon', id);
  return c.json({ id }, 201);
});

admin.get('/feature-flags', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM feature_flags').all();
  return c.json({ flags: rows.results });
});

admin.patch('/feature-flags', async (c) => {
  const actor = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  await c.env.DB.prepare(`UPDATE feature_flags SET enabled = ?, updated_at = datetime('now') WHERE key = ?`)
    .bind(body?.enabled ? 1 : 0, String(body?.key ?? ''))
    .run();
  await logAudit(c.env.DB, actor.id, 'admin.flag_toggled', 'feature_flag', String(body?.key ?? ''), body ?? {});
  return c.json({ ok: true });
});

admin.get('/settings', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM admin_settings').all();
  return c.json({ settings: rows.results });
});

admin.patch('/settings', async (c) => {
  const actor = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  await c.env.DB.prepare(
    `INSERT INTO admin_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  )
    .bind(String(body?.key ?? ''), String(body?.value ?? ''))
    .run();
  await logAudit(c.env.DB, actor.id, 'admin.setting_updated', 'admin_setting', String(body?.key ?? ''));
  return c.json({ ok: true });
});

admin.get('/audit-logs', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT al.*, u.email AS actor_email FROM audit_logs al LEFT JOIN users u ON u.id = al.actor_user_id ORDER BY al.created_at DESC LIMIT 100`
  ).all();
  return c.json({ logs: rows.results });
});

export default admin;
