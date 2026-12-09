import type { Context, Next } from 'hono';
import { getCookie } from 'hono/cookie';
import type { UserRole } from '../shared/types';
import { generateId, sha256Hex } from './crypto';
import type { AppContextEnv } from './types';

export const SESSION_COOKIE_NAME = 'astraveda_session';

const memoryRateMap = new Map<string, { count: number; resetAt: number }>();

export async function securityHeaders(c: Context<AppContextEnv>, next: Next) {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  c.header(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https:;"
  );
}

export async function sessionMiddleware(c: Context<AppContextEnv>, next: Next) {
  c.set('user', null);
  c.set('sessionId', null);

  const token = getCookie(c, SESSION_COOKIE_NAME);
  if (token) {
    const tokenHash = await sha256Hex(token);
    const row = await c.env.DB.prepare(
      `SELECT s.id AS session_id, s.expires_at, u.id, u.email, u.full_name, u.role, u.email_verified, u.preferred_language, u.is_active
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now')`
    )
      .bind(tokenHash)
      .first<{
        session_id: string;
        expires_at: string;
        id: string;
        email: string;
        full_name: string;
        role: UserRole;
        email_verified: number;
        preferred_language: string;
        is_active: number;
      }>();

    if (row && row.is_active === 1) {
      c.set('sessionId', row.session_id);
      c.set('user', {
        id: row.id,
        email: row.email,
        fullName: row.full_name,
        role: row.role,
        emailVerified: row.email_verified === 1,
        preferredLanguage: row.preferred_language,
      });
    }
  }
  await next();
}

export async function requireAuth(c: Context<AppContextEnv>, next: Next) {
  const user = c.get('user');
  if (!user) {
    return c.json({ error: 'Authentication required' }, 401);
  }
  await next();
}

export function requireRole(...roles: UserRole[]) {
  return async (c: Context<AppContextEnv>, next: Next) => {
    const user = c.get('user');
    if (!user) {
      return c.json({ error: 'Authentication required' }, 401);
    }
    if (!roles.includes(user.role)) {
      return c.json({ error: 'Forbidden: insufficient permissions' }, 403);
    }
    await next();
  };
}

export async function checkRateLimit(
  c: Context<AppContextEnv>,
  key: string,
  maxRequests: number,
  windowSeconds: number
): Promise<boolean> {
  const now = Date.now();
  if (c.env.KV) {
    const kvKey = `rl:${key}`;
    const existing = await c.env.KV.get<{ count: number; resetAt: number }>(kvKey, 'json');
    if (!existing || existing.resetAt < now) {
      await c.env.KV.put(kvKey, JSON.stringify({ count: 1, resetAt: now + windowSeconds * 1000 }), {
        expirationTtl: Math.max(60, windowSeconds + 5),
      });
      return true;
    }
    if (existing.count >= maxRequests) return false;
    await c.env.KV.put(
      kvKey,
      JSON.stringify({ count: existing.count + 1, resetAt: existing.resetAt }),
      { expirationTtl: Math.max(60, Math.ceil((existing.resetAt - now) / 1000)) }
    );
    return true;
  }

  const entry = memoryRateMap.get(key);
  if (!entry || entry.resetAt < now) {
    memoryRateMap.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

export async function logAudit(
  db: D1Database,
  actorUserId: string | null,
  action: string,
  targetType: string,
  targetId: string | null,
  details?: Record<string, unknown>
) {
  await db
    .prepare(
      `INSERT INTO audit_logs (id, actor_user_id, action, target_type, target_id, details_json)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(
      generateId('aud'),
      actorUserId,
      action,
      targetType,
      targetId,
      details ? JSON.stringify(details) : null
    )
    .run();
}
