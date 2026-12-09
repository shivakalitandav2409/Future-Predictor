import { Hono } from 'hono';
import { generateId, hmacSha256Hex, timingSafeEqual } from '../crypto';
import { logAudit, requireAuth } from '../middleware';
import type { AppContextEnv } from '../types';

const payments = new Hono<AppContextEnv>();

payments.get('/wallet', requireAuth, async (c) => {
  const user = c.get('user')!;
  const wallet = await c.env.DB.prepare('SELECT balance_inr, updated_at FROM wallet_accounts WHERE user_id = ?')
    .bind(user.id)
    .first<{ balance_inr: number; updated_at: string }>();

  const ledger = await c.env.DB.prepare(
    'SELECT * FROM wallet_ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'
  )
    .bind(user.id)
    .all();

  return c.json({
    balanceInr: wallet?.balance_inr ?? 0,
    updatedAt: wallet?.updated_at ?? null,
    transactions: ledger.results,
    paymentMode: c.env.PAYMENT_MODE ?? 'sandbox',
    razorpayConfigured: Boolean(c.env.RAZORPAY_KEY_ID && c.env.RAZORPAY_KEY_SECRET),
  });
});

payments.get('/plans', async (c) => {
  const plans = await c.env.DB.prepare('SELECT * FROM subscription_plans WHERE is_active = 1 ORDER BY price_monthly_inr ASC').all();
  return c.json({ plans: plans.results });
});

payments.get('/subscriptions/me', requireAuth, async (c) => {
  const user = c.get('user')!;
  const sub = await c.env.DB.prepare(
    `SELECT us.*, sp.name AS plan_name, sp.slug AS plan_slug, sp.price_monthly_inr, sp.ai_messages_per_day, sp.birth_profiles_limit
     FROM user_subscriptions us
     JOIN subscription_plans sp ON sp.id = us.plan_id
     WHERE us.user_id = ? AND us.status = 'active'
     ORDER BY us.created_at DESC LIMIT 1`
  )
    .bind(user.id)
    .first();
  return c.json({ subscription: sub ?? null });
});

payments.post('/subscriptions/subscribe', requireAuth, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  const planId = typeof body?.planId === 'string' ? body.planId : '';
  const plan = await c.env.DB.prepare('SELECT * FROM subscription_plans WHERE id = ? AND is_active = 1')
    .bind(planId)
    .first<any>();
  if (!plan) return c.json({ error: 'Plan not found' }, 404);

  if (plan.price_monthly_inr > 0) {
    const wallet = await c.env.DB.prepare('SELECT balance_inr FROM wallet_accounts WHERE user_id = ?')
      .bind(user.id)
      .first<{ balance_inr: number }>();
    const bal = wallet?.balance_inr ?? 0;
    if (bal < plan.price_monthly_inr) {
      return c.json(
        { error: `Insufficient wallet balance (₹${bal} available, ₹${plan.price_monthly_inr} required).` },
        402
      );
    }
    const newBal = bal - plan.price_monthly_inr;
    const subId = generateId('sub');
    const start = new Date().toISOString();
    const end = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();

    await c.env.DB.batch([
      c.env.DB.prepare(`UPDATE user_subscriptions SET status = 'cancelled' WHERE user_id = ? AND status = 'active'`).bind(user.id),
      c.env.DB.prepare(`UPDATE wallet_accounts SET balance_inr = ?, updated_at = datetime('now') WHERE user_id = ?`).bind(newBal, user.id),
      c.env.DB.prepare(
        `INSERT INTO wallet_ledger (id, user_id, entry_type, amount_inr, balance_after_inr, reference_type, reference_id, description)
         VALUES (?, ?, 'debit', ?, ?, 'subscription', ?, ?)`
      ).bind(generateId('led'), user.id, plan.price_monthly_inr, newBal, subId, `Subscription: ${plan.name}`),
      c.env.DB.prepare(
        `INSERT INTO user_subscriptions (id, user_id, plan_id, status, current_period_start, current_period_end)
         VALUES (?, ?, ?, 'active', ?, ?)`
      ).bind(subId, user.id, plan.id, start, end),
    ]);
    await logAudit(c.env.DB, user.id, 'subscription.activated', 'subscription', subId, { planId: plan.id });
    return c.json({ subscriptionId: subId, planId: plan.id, balanceAfterInr: newBal }, 201);
  }

  const subId = generateId('sub');
  const start = new Date().toISOString();
  const end = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString();
  await c.env.DB.batch([
    c.env.DB.prepare(`UPDATE user_subscriptions SET status = 'cancelled' WHERE user_id = ? AND status = 'active'`).bind(user.id),
    c.env.DB.prepare(
      `INSERT INTO user_subscriptions (id, user_id, plan_id, status, current_period_start, current_period_end)
       VALUES (?, ?, ?, 'active', ?, ?)`
    ).bind(subId, user.id, plan.id, start, end),
  ]);
  return c.json({ subscriptionId: subId, planId: plan.id }, 201);
});

payments.post('/subscriptions/cancel', requireAuth, async (c) => {
  const user = c.get('user')!;
  await c.env.DB.prepare(
    `UPDATE user_subscriptions SET cancel_at_period_end = 1 WHERE user_id = ? AND status = 'active'`
  )
    .bind(user.id)
    .run();
  return c.json({ ok: true });
});

payments.post('/coupons/validate', async (c) => {
  const body = await c.req.json().catch(() => null);
  const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
  const coupon = await c.env.DB.prepare(
    `SELECT * FROM coupons WHERE code = ? AND is_active = 1 AND used_count < max_uses`
  )
    .bind(code)
    .first<any>();
  if (!coupon) return c.json({ valid: false, error: 'Invalid or expired coupon' }, 404);
  return c.json({ valid: true, code: coupon.code, discountPercent: coupon.discount_percent });
});

payments.post('/payments/orders', requireAuth, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  const amountInr = Number(body?.amountInr);
  const couponCode = typeof body?.couponCode === 'string' ? body.couponCode.trim().toUpperCase() : null;

  if (!Number.isFinite(amountInr) || amountInr < 50 || amountInr > 100000) {
    return c.json({ error: 'Recharge amount must be between ₹50 and ₹1,00,000' }, 400);
  }

  let finalAmount = Math.round(amountInr);
  if (couponCode) {
    const coupon = await c.env.DB.prepare(
      `SELECT * FROM coupons WHERE code = ? AND is_active = 1 AND used_count < max_uses`
    )
      .bind(couponCode)
      .first<any>();
    if (coupon) {
      finalAmount = Math.max(10, Math.round(finalAmount * (1 - coupon.discount_percent / 100)));
    }
  }

  const orderId = generateId('ord');
  const isSandbox = (c.env.PAYMENT_MODE ?? 'sandbox') === 'sandbox';
  let providerOrderId = `order_sandbox_${orderId}`;

  if (!isSandbox && c.env.RAZORPAY_KEY_ID && c.env.RAZORPAY_KEY_SECRET) {
    const authHeader = 'Basic ' + btoa(`${c.env.RAZORPAY_KEY_ID}:${c.env.RAZORPAY_KEY_SECRET}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({
        amount: finalAmount * 100,
        currency: 'INR',
        receipt: orderId,
      }),
    });
    if (!rzpRes.ok) {
      return c.json({ error: 'Failed to create Razorpay order' }, 502);
    }
    const rzpData: any = await rzpRes.json();
    providerOrderId = rzpData.id;
  } else if (!isSandbox) {
    return c.json({ error: 'Razorpay credentials are not configured for live mode' }, 503);
  }

  await c.env.DB.prepare(
    `INSERT INTO payment_orders (id, user_id, purpose, amount_inr, provider, provider_order_id, status, coupon_code)
     VALUES (?, ?, 'wallet_recharge', ?, 'razorpay', ?, 'created', ?)`
  )
    .bind(orderId, user.id, finalAmount, providerOrderId, couponCode)
    .run();

  // In sandbox mode only, provide deterministic sandbox test signature so E2E tests & dev can exercise server-side HMAC verification
  let sandboxVerification: { paymentId: string; signature: string } | undefined;
  if (isSandbox && c.env.APP_ENV !== 'production') {
    const secret = c.env.RAZORPAY_KEY_SECRET || c.env.SESSION_SECRET || 'sandbox_dev_secret';
    const paymentId = `pay_sandbox_${orderId}`;
    const signature = await hmacSha256Hex(secret, `${providerOrderId}|${paymentId}`);
    sandboxVerification = { paymentId, signature };
  }

  return c.json(
    {
      orderId,
      providerOrderId,
      amountInr: finalAmount,
      currency: 'INR',
      mode: isSandbox ? 'sandbox' : 'live',
      keyId: c.env.RAZORPAY_KEY_ID ?? 'rzp_test_sandbox',
      ...(sandboxVerification ? { sandboxVerification } : {}),
    },
    201
  );
});

payments.post('/payments/verify', requireAuth, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  const providerOrderId = String(body?.providerOrderId ?? '');
  const providerPaymentId = String(body?.providerPaymentId ?? '');
  const signature = String(body?.signature ?? '');

  if (!providerOrderId || !providerPaymentId || !signature) {
    return c.json({ error: 'Missing payment verification parameters' }, 400);
  }

  const order = await c.env.DB.prepare(
    `SELECT * FROM payment_orders WHERE provider_order_id = ? AND user_id = ?`
  )
    .bind(providerOrderId, user.id)
    .first<any>();
  if (!order) return c.json({ error: 'Order not found' }, 404);

  const isSandbox = (c.env.PAYMENT_MODE ?? 'sandbox') === 'sandbox';
  const secret = isSandbox
    ? c.env.RAZORPAY_KEY_SECRET || c.env.SESSION_SECRET || 'sandbox_dev_secret'
    : c.env.RAZORPAY_KEY_SECRET;

  if (!secret) return c.json({ error: 'Payment verification secret not configured' }, 503);

  const expectedSig = await hmacSha256Hex(secret, `${providerOrderId}|${providerPaymentId}`);
  if (!timingSafeEqual(expectedSig, signature)) {
    await logAudit(c.env.DB, user.id, 'payment.signature_failed', 'payment_order', order.id);
    return c.json({ error: 'Invalid payment signature' }, 400);
  }

  if (order.status === 'paid') {
    const wallet = await c.env.DB.prepare('SELECT balance_inr FROM wallet_accounts WHERE user_id = ?')
      .bind(user.id)
      .first<{ balance_inr: number }>();
    return c.json({ verified: true, idempotent: true, balanceInr: wallet?.balance_inr ?? 0 });
  }

  const wallet = await c.env.DB.prepare('SELECT balance_inr FROM wallet_accounts WHERE user_id = ?')
    .bind(user.id)
    .first<{ balance_inr: number }>();
  const newBalance = (wallet?.balance_inr ?? 0) + order.amount_inr;

  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE payment_orders SET status = 'paid', provider_payment_id = ?, updated_at = datetime('now') WHERE id = ?`
    ).bind(providerPaymentId, order.id),
    c.env.DB.prepare(
      `INSERT INTO wallet_accounts (user_id, balance_inr) VALUES (?, ?)
       ON CONFLICT(user_id) DO UPDATE SET balance_inr = ?, updated_at = datetime('now')`
    ).bind(user.id, newBalance, newBalance),
    c.env.DB.prepare(
      `INSERT OR IGNORE INTO wallet_ledger (id, user_id, entry_type, amount_inr, balance_after_inr, reference_type, reference_id, description)
       VALUES (?, ?, 'credit', ?, ?, 'payment_order', ?, ?)`
    ).bind(
      generateId('led'),
      user.id,
      order.amount_inr,
      newBalance,
      order.id,
      `Wallet recharge (${isSandbox ? 'Sandbox' : 'Razorpay'})`
    ),
  ]);

  await logAudit(c.env.DB, user.id, 'payment.verified', 'payment_order', order.id, {
    amountInr: order.amount_inr,
  });

  return c.json({ verified: true, balanceInr: newBalance });
});

payments.post('/payments/webhook', async (c) => {
  const rawBody = await c.req.text();
  const sig = c.req.header('x-razorpay-signature') ?? '';
  const secret = c.env.RAZORPAY_WEBHOOK_SECRET || c.env.SESSION_SECRET || 'sandbox_webhook_secret';

  const expected = await hmacSha256Hex(secret, rawBody);
  if (!timingSafeEqual(expected, sig)) {
    return c.json({ error: 'Invalid webhook signature' }, 400);
  }

  const payload = JSON.parse(rawBody);
  const eventId = String(payload?.event_id ?? payload?.payload?.payment?.entity?.id ?? generateId('evt'));
  const existing = await c.env.DB.prepare(
    'SELECT id FROM payment_webhook_events WHERE event_id = ?'
  )
    .bind(eventId)
    .first();

  if (existing) {
    return c.json({ status: 'ok', idempotent: true });
  }

  await c.env.DB.prepare(
    `INSERT INTO payment_webhook_events (id, provider, event_id, event_type, payload_json)
     VALUES (?, 'razorpay', ?, ?, ?)`
  )
    .bind(generateId('whe'), eventId, String(payload?.event ?? 'payment.captured'), rawBody)
    .run();

  return c.json({ status: 'ok' });
});

export default payments;
