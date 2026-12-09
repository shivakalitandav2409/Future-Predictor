import { Hono } from 'hono';
import { z } from 'zod';
import { generateId } from '../crypto';
import { logAudit, requireAuth, requireRole } from '../middleware';
import type { AppContextEnv } from '../types';

const marketplace = new Hono<AppContextEnv>();

marketplace.get('/astrologers', async (c) => {
  const search = (c.req.query('q') ?? '').trim().toLowerCase();
  const category = (c.req.query('category') ?? '').trim().toLowerCase();
  const language = (c.req.query('language') ?? '').trim().toLowerCase();
  const maxPrice = Number(c.req.query('maxPrice') ?? 0);
  const minRating = Number(c.req.query('minRating') ?? 0);
  const onlineOnly = c.req.query('onlineOnly') === 'true';

  const rows = await c.env.DB.prepare(
    `SELECT * FROM astrologers WHERE approval_status = 'approved' ORDER BY is_online DESC, rating_avg DESC`
  ).all<any>();

  const filtered = rows.results.filter((a) => {
    if (onlineOnly && a.is_online !== 1) return false;
    if (maxPrice > 0 && a.session_price_inr > maxPrice) return false;
    if (minRating > 0 && a.rating_avg < minRating) return false;
    if (search) {
      const hay = `${a.display_name} ${a.bio} ${a.specialties}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    if (category && !a.specialties.toLowerCase().includes(category)) return false;
    if (language && !a.languages.toLowerCase().includes(language)) return false;
    return true;
  });

  return c.json({ astrologers: filtered });
});

marketplace.get('/astrologers/:slug', async (c) => {
  const slug = c.req.param('slug');
  const astro = await c.env.DB.prepare(
    `SELECT * FROM astrologers WHERE slug = ? AND approval_status = 'approved'`
  )
    .bind(slug)
    .first<any>();

  if (!astro) return c.json({ error: 'Astrologer not found' }, 404);

  const [availability, reviews] = await Promise.all([
    c.env.DB.prepare(
      'SELECT * FROM astrologer_availability WHERE astrologer_id = ? AND is_active = 1'
    )
      .bind(astro.id)
      .all(),
    c.env.DB.prepare(
      `SELECT r.*, u.full_name AS reviewer_name
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.astrologer_id = ? AND r.status = 'published'
       ORDER BY r.created_at DESC LIMIT 20`
    )
      .bind(astro.id)
      .all(),
  ]);

  return c.json({
    astrologer: astro,
    availability: availability.results,
    reviews: reviews.results,
  });
});

const BookingCreateSchema = z.object({
  astrologerId: z.string().min(1),
  birthProfileId: z.string().nullable().optional(),
  mode: z.enum(['chat', 'audio', 'video']),
  scheduledAt: z.string().min(4),
  durationMinutes: z.number().int().min(15).max(120).default(30),
  notes: z.string().max(1000).optional(),
});

marketplace.get('/bookings', requireAuth, async (c) => {
  const user = c.get('user')!;
  const rows = await c.env.DB.prepare(
    `SELECT b.*, a.display_name AS astrologer_name, a.slug AS astrologer_slug
     FROM bookings b
     JOIN astrologers a ON a.id = b.astrologer_id
     WHERE b.user_id = ?
     ORDER BY b.created_at DESC`
  )
    .bind(user.id)
    .all();
  return c.json({ bookings: rows.results });
});

marketplace.post('/bookings', requireAuth, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  const parsed = BookingCreateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid booking data', details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const astro = await c.env.DB.prepare(
    `SELECT * FROM astrologers WHERE id = ? AND approval_status = 'approved'`
  )
    .bind(d.astrologerId)
    .first<any>();
  if (!astro) return c.json({ error: 'Astrologer not found' }, 404);

  const amountInr = astro.session_price_inr;
  const wallet = await c.env.DB.prepare('SELECT balance_inr FROM wallet_accounts WHERE user_id = ?')
    .bind(user.id)
    .first<{ balance_inr: number }>();

  const currentBalance = wallet?.balance_inr ?? 0;
  if (currentBalance < amountInr) {
    return c.json(
      {
        error: `Insufficient wallet balance (₹${currentBalance} available, ₹${amountInr} required). Please recharge your wallet.`,
        code: 'INSUFFICIENT_BALANCE',
      },
      402
    );
  }

  const newBalance = currentBalance - amountInr;
  const bookingId = generateId('bkg');

  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE wallet_accounts SET balance_inr = ?, updated_at = datetime('now') WHERE user_id = ? AND balance_inr >= ?`
    ).bind(newBalance, user.id, amountInr),
    c.env.DB.prepare(
      `INSERT INTO wallet_ledger (id, user_id, entry_type, amount_inr, balance_after_inr, reference_type, reference_id, description)
       VALUES (?, ?, 'debit', ?, ?, 'booking', ?, ?)`
    ).bind(
      generateId('led'),
      user.id,
      amountInr,
      newBalance,
      bookingId,
      `Consultation booking with ${astro.display_name}`
    ),
    c.env.DB.prepare(
      `INSERT INTO bookings (id, user_id, astrologer_id, birth_profile_id, mode, scheduled_at, duration_minutes, amount_inr, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)`
    ).bind(
      bookingId,
      user.id,
      astro.id,
      d.birthProfileId ?? null,
      d.mode,
      d.scheduledAt,
      d.durationMinutes,
      amountInr,
      d.notes ?? null
    ),
    c.env.DB.prepare(
      `INSERT INTO notifications (id, user_id, title, body) VALUES (?, ?, ?, ?)`
    ).bind(
      generateId('ntf'),
      user.id,
      'Consultation Confirmed',
      `Your ${d.mode} session with ${astro.display_name} is confirmed for ${d.scheduledAt}.`
    ),
  ]);

  await logAudit(c.env.DB, user.id, 'booking.created', 'booking', bookingId, {
    astrologerId: astro.id,
    amountInr,
  });

  return c.json({ bookingId, amountInr, balanceAfterInr: newBalance }, 201);
});

marketplace.patch('/bookings/:id', requireAuth, async (c) => {
  const user = c.get('user')!;
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const action = body?.action as 'cancel' | 'reschedule' | 'complete';

  const booking = await c.env.DB.prepare(
    `SELECT b.*, a.user_id AS astro_user_id
     FROM bookings b JOIN astrologers a ON a.id = b.astrologer_id
     WHERE b.id = ?`
  )
    .bind(id)
    .first<any>();

  if (!booking) return c.json({ error: 'Booking not found' }, 404);
  if (booking.user_id !== user.id && booking.astro_user_id !== user.id && !['admin', 'super_admin'].includes(user.role)) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  if (action === 'cancel' && booking.status !== 'cancelled' && booking.status !== 'completed') {
    const wallet = await c.env.DB.prepare('SELECT balance_inr FROM wallet_accounts WHERE user_id = ?')
      .bind(booking.user_id)
      .first<{ balance_inr: number }>();
    const newBal = (wallet?.balance_inr ?? 0) + booking.amount_inr;

    await c.env.DB.batch([
      c.env.DB.prepare(`UPDATE bookings SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?`).bind(id),
      c.env.DB.prepare(`UPDATE wallet_accounts SET balance_inr = ?, updated_at = datetime('now') WHERE user_id = ?`).bind(
        newBal,
        booking.user_id
      ),
      c.env.DB.prepare(
        `INSERT OR IGNORE INTO wallet_ledger (id, user_id, entry_type, amount_inr, balance_after_inr, reference_type, reference_id, description)
         VALUES (?, ?, 'refund', ?, ?, 'booking_cancel', ?, ?)`
      ).bind(generateId('led'), booking.user_id, booking.amount_inr, newBal, id, 'Booking cancellation refund'),
    ]);
    return c.json({ status: 'cancelled', refundedInr: booking.amount_inr });
  }

  if (action === 'reschedule' && typeof body?.scheduledAt === 'string') {
    await c.env.DB.prepare(
      `UPDATE bookings SET scheduled_at = ?, status = 'rescheduled', updated_at = datetime('now') WHERE id = ?`
    )
      .bind(body.scheduledAt, id)
      .run();
    return c.json({ status: 'rescheduled', scheduledAt: body.scheduledAt });
  }

  if (action === 'complete') {
    await c.env.DB.prepare(
      `UPDATE bookings SET status = 'completed', updated_at = datetime('now') WHERE id = ?`
    )
      .bind(id)
      .run();
    return c.json({ status: 'completed' });
  }

  return c.json({ error: 'Unsupported booking action' }, 400);
});

marketplace.get('/bookings/:id/messages', requireAuth, async (c) => {
  const user = c.get('user')!;
  const id = c.req.param('id');
  const booking = await c.env.DB.prepare(
    `SELECT b.user_id, a.user_id AS astro_user_id
     FROM bookings b JOIN astrologers a ON a.id = b.astrologer_id
     WHERE b.id = ?`
  )
    .bind(id)
    .first<any>();

  if (!booking) return c.json({ error: 'Booking not found' }, 404);
  if (booking.user_id !== user.id && booking.astro_user_id !== user.id) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const msgs = await c.env.DB.prepare(
    `SELECT cm.*, u.full_name AS sender_name, u.role AS sender_role
     FROM consultation_messages cm
     JOIN users u ON u.id = cm.sender_user_id
     WHERE cm.booking_id = ?
     ORDER BY cm.created_at ASC`
  )
    .bind(id)
    .all();

  return c.json({ messages: msgs.results });
});

marketplace.post('/bookings/:id/messages', requireAuth, async (c) => {
  const user = c.get('user')!;
  const id = c.req.param('id');
  const booking = await c.env.DB.prepare(
    `SELECT b.user_id, a.user_id AS astro_user_id
     FROM bookings b JOIN astrologers a ON a.id = b.astrologer_id
     WHERE b.id = ?`
  )
    .bind(id)
    .first<any>();

  if (!booking) return c.json({ error: 'Booking not found' }, 404);
  if (booking.user_id !== user.id && booking.astro_user_id !== user.id) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const body = await c.req.json().catch(() => null);
  const content = typeof body?.content === 'string' ? body.content.trim() : '';
  if (!content) return c.json({ error: 'Message content required' }, 400);

  const msgId = generateId('cmsg');
  await c.env.DB.prepare(
    `INSERT INTO consultation_messages (id, booking_id, sender_user_id, content) VALUES (?, ?, ?, ?)`
  )
    .bind(msgId, id, user.id, content)
    .run();

  return c.json({ id: msgId, content, senderUserId: user.id }, 201);
});

marketplace.post('/bookings/:id/video-token', requireAuth, async (c) => {
  const provider = c.env.VIDEO_PROVIDER ?? 'none';
  if (provider === 'none' || !c.env.LIVEKIT_URL || !c.env.LIVEKIT_API_KEY || !c.env.LIVEKIT_API_SECRET) {
    return c.json(
      {
        error:
          'Audio/Video consultation provider (LiveKit / Daily) is not configured in environment variables.',
        code: 'VIDEO_PROVIDER_NOT_CONFIGURED',
      },
      503
    );
  }
  return c.json({
    provider,
    roomUrl: c.env.LIVEKIT_URL,
    roomName: `astraveda_${c.req.param('id')}`,
  });
});

marketplace.post('/bookings/:id/review', requireAuth, async (c) => {
  const user = c.get('user')!;
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const rating = Number(body?.rating);
  const comment = typeof body?.comment === 'string' ? body.comment.trim() : '';
  if (!(rating >= 1 && rating <= 5) || !comment) {
    return c.json({ error: 'Rating (1-5) and comment required' }, 400);
  }

  const booking = await c.env.DB.prepare(
    'SELECT id, astrologer_id, user_id FROM bookings WHERE id = ? AND user_id = ?'
  )
    .bind(id, user.id)
    .first<any>();
  if (!booking) return c.json({ error: 'Booking not found' }, 404);

  await c.env.DB.prepare(
    `INSERT INTO reviews (id, booking_id, user_id, astrologer_id, rating, comment) VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(generateId('rev'), id, user.id, booking.astrologer_id, rating, comment)
    .run();

  const stats = await c.env.DB.prepare(
    `SELECT AVG(rating) AS avg_r, COUNT(*) AS cnt FROM reviews WHERE astrologer_id = ? AND status = 'published'`
  )
    .bind(booking.astrologer_id)
    .first<{ avg_r: number; cnt: number }>();

  await c.env.DB.prepare(
    `UPDATE astrologers SET rating_avg = ?, review_count = ? WHERE id = ?`
  )
    .bind(Number((stats?.avg_r ?? 5).toFixed(2)), stats?.cnt ?? 1, booking.astrologer_id)
    .run();

  return c.json({ ok: true }, 201);
});

// Astrologer Portal
marketplace.get('/astrologer-portal/me', requireRole('astrologer', 'admin', 'super_admin'), async (c) => {
  const user = c.get('user')!;
  const astro = await c.env.DB.prepare('SELECT * FROM astrologers WHERE user_id = ?')
    .bind(user.id)
    .first<any>();
  if (!astro) return c.json({ astrologer: null, bookings: [], availability: [] });

  const [bookings, availability, reviews] = await Promise.all([
    c.env.DB.prepare(
      `SELECT b.*, u.full_name AS client_name FROM bookings b JOIN users u ON u.id = b.user_id WHERE b.astrologer_id = ? ORDER BY b.created_at DESC`
    )
      .bind(astro.id)
      .all(),
    c.env.DB.prepare('SELECT * FROM astrologer_availability WHERE astrologer_id = ?')
      .bind(astro.id)
      .all(),
    c.env.DB.prepare('SELECT * FROM reviews WHERE astrologer_id = ? ORDER BY created_at DESC')
      .bind(astro.id)
      .all(),
  ]);

  const earningsInr = bookings.results
    .filter((b: any) => b.status === 'completed' || b.status === 'confirmed')
    .reduce((acc: number, b: any) => acc + Number(b.amount_inr ?? 0), 0);

  return c.json({
    astrologer: astro,
    bookings: bookings.results,
    availability: availability.results,
    reviews: reviews.results,
    earningsInr,
  });
});

marketplace.put('/astrologer-portal/profile', requireRole('astrologer', 'admin', 'super_admin'), async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  await c.env.DB.prepare(
    `UPDATE astrologers SET bio = ?, session_price_inr = ?, price_per_minute_inr = ?, is_online = ? WHERE user_id = ?`
  )
    .bind(
      String(body?.bio ?? ''),
      Number(body?.sessionPriceInr ?? 499),
      Number(body?.pricePerMinuteInr ?? 25),
      body?.isOnline ? 1 : 0,
      user.id
    )
    .run();
  return c.json({ ok: true });
});

export default marketplace;
