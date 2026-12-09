import { Hono } from 'hono';
import { deleteCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import {
  generateId,
  hashPassword,
  randomTokenHex,
  sha256Hex,
  verifyPassword,
} from '../crypto';
import {
  checkRateLimit,
  logAudit,
  requireAuth,
  SESSION_COOKIE_NAME,
} from '../middleware';
import type { AppContextEnv } from '../types';

const auth = new Hono<AppContextEnv>();

const SignupSchema = z.object({
  email: z.string().email().max(180),
  password: z.string().min(8).max(128),
  fullName: z.string().min(2).max(120),
  acceptTerms: z.boolean().refine((v) => v === true, 'Terms acceptance required'),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

async function createSessionForUser(
  db: D1Database,
  userId: string,
  userAgent: string | null,
  ip: string | null
): Promise<string> {
  const rawToken = randomTokenHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const sessionId = generateId('ses');
  const expiresAt = new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString();

  await db
    .prepare(
      `INSERT INTO sessions (id, user_id, token_hash, user_agent, ip_address, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(sessionId, userId, tokenHash, userAgent, ip, expiresAt)
    .run();

  return rawToken;
}

function setSessionCookie(c: any, rawToken: string) {
  const isProd = c.env.APP_ENV === 'production';
  setCookie(c, SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'Lax',
    path: '/',
    maxAge: 14 * 24 * 3600,
  });
}

auth.post('/signup', async (c) => {
  const ip = c.req.header('CF-Connecting-IP') ?? 'local';
  const allowed = await checkRateLimit(c, `signup:${ip}`, 10, 60);
  if (!allowed) return c.json({ error: 'Too many signup attempts. Please wait.' }, 429);

  const body = await c.req.json().catch(() => null);
  const parsed = SignupSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid input', details: parsed.error.flatten() }, 400);
  }

  const email = parsed.data.email.toLowerCase().trim();
  const dup = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (dup) {
    return c.json({ error: 'An account with this email already exists.' }, 409);
  }

  const userId = generateId('usr');
  const passwordHash = await hashPassword(parsed.data.password);
  const verifyToken = randomTokenHex(24);
  const verifyHash = await sha256Hex(verifyToken);
  const verifyExpires = new Date(Date.now() + 24 * 3600 * 1000).toISOString();

  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO users (id, email, password_hash, full_name, role, email_verified)
       VALUES (?, ?, ?, ?, 'user', 0)`
    ).bind(userId, email, passwordHash, parsed.data.fullName.trim()),
    c.env.DB.prepare(`INSERT INTO wallet_accounts (user_id, balance_inr) VALUES (?, 0)`).bind(
      userId
    ),
    c.env.DB.prepare(
      `INSERT INTO user_consents (id, user_id, consent_type, granted) VALUES (?, ?, 'terms_privacy', 1)`
    ).bind(generateId('cns'), userId),
    c.env.DB.prepare(
      `INSERT INTO email_verifications (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)`
    ).bind(generateId('evf'), userId, verifyHash, verifyExpires),
  ]);

  const rawSession = await createSessionForUser(
    c.env.DB,
    userId,
    c.req.header('User-Agent') ?? null,
    ip
  );
  setSessionCookie(c, rawSession);
  await logAudit(c.env.DB, userId, 'user.signup', 'user', userId);

  return c.json(
    {
      user: {
        id: userId,
        email,
        fullName: parsed.data.fullName.trim(),
        role: 'user',
        emailVerified: false,
      },
      // In non-production mode, return verification token so automated tests & local dev can verify without SMTP
      ...(c.env.APP_ENV !== 'production' ? { devVerificationToken: verifyToken } : {}),
    },
    201
  );
});

auth.post('/verify-email', async (c) => {
  const body = await c.req.json().catch(() => null);
  const token = typeof body?.token === 'string' ? body.token.trim() : '';
  if (!token) return c.json({ error: 'Verification token required' }, 400);

  const tokenHash = await sha256Hex(token);
  const row = await c.env.DB.prepare(
    `SELECT id, user_id FROM email_verifications
     WHERE token_hash = ? AND verified_at IS NULL AND expires_at > datetime('now')`
  )
    .bind(tokenHash)
    .first<{ id: string; user_id: string }>();

  if (!row) return c.json({ error: 'Invalid or expired verification token' }, 400);

  await c.env.DB.batch([
    c.env.DB.prepare(`UPDATE users SET email_verified = 1, updated_at = datetime('now') WHERE id = ?`).bind(
      row.user_id
    ),
    c.env.DB.prepare(
      `UPDATE email_verifications SET verified_at = datetime('now') WHERE id = ?`
    ).bind(row.id),
  ]);

  await logAudit(c.env.DB, row.user_id, 'user.email_verified', 'user', row.user_id);
  return c.json({ verified: true });
});

auth.post('/login', async (c) => {
  const ip = c.req.header('CF-Connecting-IP') ?? 'local';
  const allowed = await checkRateLimit(c, `login:${ip}`, 15, 60);
  if (!allowed) return c.json({ error: 'Too many login attempts. Try again shortly.' }, 429);

  const body = await c.req.json().catch(() => null);
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: 'Email and password are required' }, 400);

  const email = parsed.data.email.toLowerCase().trim();
  const user = await c.env.DB.prepare(
    `SELECT id, email, password_hash, full_name, role, email_verified, preferred_language, is_active, failed_login_attempts, locked_until
     FROM users WHERE email = ?`
  )
    .bind(email)
    .first<any>();

  if (!user || user.is_active !== 1) {
    return c.json({ error: 'Invalid email or password' }, 401);
  }

  if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
    return c.json({ error: 'Account temporarily locked due to repeated failed attempts.' }, 423);
  }

  const valid = await verifyPassword(parsed.data.password, user.password_hash);
  if (!valid) {
    const attempts = (user.failed_login_attempts ?? 0) + 1;
    const lockedUntil =
      attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
    await c.env.DB.prepare(
      `UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?`
    )
      .bind(attempts, lockedUntil, user.id)
      .run();
    return c.json({ error: 'Invalid email or password' }, 401);
  }

  await c.env.DB.prepare(
    `UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?`
  )
    .bind(user.id)
    .run();

  const rawToken = await createSessionForUser(
    c.env.DB,
    user.id,
    c.req.header('User-Agent') ?? null,
    ip
  );
  setSessionCookie(c, rawToken);
  await logAudit(c.env.DB, user.id, 'user.login', 'user', user.id);

  return c.json({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      emailVerified: user.email_verified === 1,
      preferredLanguage: user.preferred_language,
    },
  });
});

auth.post('/logout', async (c) => {
  const sessionId = c.get('sessionId');
  if (sessionId) {
    await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(sessionId).run();
  }
  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
  return c.json({ ok: true });
});

auth.get('/me', async (c) => {
  const user = c.get('user');
  if (!user) return c.json({ user: null });

  const consents = await c.env.DB.prepare(
    'SELECT consent_type, granted FROM user_consents WHERE user_id = ?'
  )
    .bind(user.id)
    .all<{ consent_type: string; granted: number }>();

  const wallet = await c.env.DB.prepare('SELECT balance_inr FROM wallet_accounts WHERE user_id = ?')
    .bind(user.id)
    .first<{ balance_inr: number }>();

  return c.json({
    user,
    walletBalanceInr: wallet?.balance_inr ?? 0,
    consents: Object.fromEntries(consents.results.map((r) => [r.consent_type, r.granted === 1])),
  });
});

auth.post('/forgot-password', async (c) => {
  const body = await c.req.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.toLowerCase().trim() : '';
  if (!email) return c.json({ error: 'Email required' }, 400);

  const user = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first<{ id: string }>();

  let devResetToken: string | undefined;
  if (user) {
    const rawToken = randomTokenHex(24);
    const tokenHash = await sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    await c.env.DB.prepare(
      `INSERT INTO password_resets (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)`
    )
      .bind(generateId('pwr'), user.id, tokenHash, expiresAt)
      .run();
    if (c.env.APP_ENV !== 'production') {
      devResetToken = rawToken;
    }
  }

  return c.json({
    message: 'If an account exists for that email, a reset link has been issued.',
    ...(devResetToken ? { devResetToken } : {}),
  });
});

auth.post('/reset-password', async (c) => {
  const body = await c.req.json().catch(() => null);
  const token = typeof body?.token === 'string' ? body.token.trim() : '';
  const newPassword = typeof body?.password === 'string' ? body.password : '';
  if (!token || newPassword.length < 8) {
    return c.json({ error: 'Valid token and password (min 8 chars) required' }, 400);
  }

  const tokenHash = await sha256Hex(token);
  const row = await c.env.DB.prepare(
    `SELECT id, user_id FROM password_resets
     WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now')`
  )
    .bind(tokenHash)
    .first<{ id: string; user_id: string }>();

  if (!row) return c.json({ error: 'Invalid or expired reset token' }, 400);

  const passwordHash = await hashPassword(newPassword);
  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE users SET password_hash = ?, failed_login_attempts = 0, locked_until = NULL WHERE id = ?`
    ).bind(passwordHash, row.user_id),
    c.env.DB.prepare(`UPDATE password_resets SET used_at = datetime('now') WHERE id = ?`).bind(
      row.id
    ),
    c.env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(row.user_id),
  ]);

  await logAudit(c.env.DB, row.user_id, 'user.password_reset', 'user', row.user_id);
  return c.json({ reset: true });
});

auth.get('/sessions', requireAuth, async (c) => {
  const user = c.get('user')!;
  const currentId = c.get('sessionId');
  const rows = await c.env.DB.prepare(
    `SELECT id, user_agent, ip_address, expires_at, created_at FROM sessions WHERE user_id = ? ORDER BY created_at DESC`
  )
    .bind(user.id)
    .all();

  return c.json({
    sessions: rows.results.map((s: any) => ({ ...s, isCurrent: s.id === currentId })),
  });
});

auth.delete('/sessions/:id', requireAuth, async (c) => {
  const user = c.get('user')!;
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM sessions WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  return c.json({ ok: true });
});

auth.patch('/profile', requireAuth, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : user.fullName;
  const preferredLanguage =
    typeof body?.preferredLanguage === 'string' ? body.preferredLanguage : user.preferredLanguage;

  await c.env.DB.prepare(
    `UPDATE users SET full_name = ?, preferred_language = ?, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(fullName, preferredLanguage, user.id)
    .run();

  return c.json({ ok: true, fullName, preferredLanguage });
});

auth.post('/consents', requireAuth, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  const consentType = body?.consentType;
  const granted = body?.granted ? 1 : 0;

  if (!['ai_chart_processing', 'astrologer_chart_sharing'].includes(consentType)) {
    return c.json({ error: 'Invalid consent type' }, 400);
  }

  await c.env.DB.prepare(
    `INSERT INTO user_consents (id, user_id, consent_type, granted, updated_at)
     VALUES (?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, consent_type) DO UPDATE SET granted = excluded.granted, updated_at = datetime('now')`
  )
    .bind(generateId('cns'), user.id, consentType, granted)
    .run();

  await logAudit(c.env.DB, user.id, 'user.consent_updated', 'user', user.id, {
    consentType,
    granted: granted === 1,
  });
  return c.json({ ok: true, consentType, granted: granted === 1 });
});

auth.get('/export-data', requireAuth, async (c) => {
  const user = c.get('user')!;
  const [profiles, conversations, bookings, transactions] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM birth_profiles WHERE user_id = ?').bind(user.id).all(),
    c.env.DB.prepare('SELECT * FROM ai_conversations WHERE user_id = ?').bind(user.id).all(),
    c.env.DB.prepare('SELECT * FROM bookings WHERE user_id = ?').bind(user.id).all(),
    c.env.DB.prepare('SELECT * FROM wallet_ledger WHERE user_id = ?').bind(user.id).all(),
  ]);

  return c.json({
    exportedAt: new Date().toISOString(),
    user,
    birthProfiles: profiles.results,
    aiConversations: conversations.results,
    bookings: bookings.results,
    walletLedger: transactions.results,
  });
});

auth.delete('/account', requireAuth, async (c) => {
  const user = c.get('user')!;
  await logAudit(c.env.DB, user.id, 'user.account_deleted', 'user', user.id);
  await c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id).run();
  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
  return c.json({ deleted: true });
});

export default auth;
