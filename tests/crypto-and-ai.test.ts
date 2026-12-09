import { describe, expect, it } from 'vitest';
import { calculateKundli } from '../src/astrology';
import { buildChartContextPrompt, getAIProviderStatus } from '../src/server/ai-provider';
import { hashPassword, hmacSha256Hex, timingSafeEqual, verifyPassword } from '../src/server/crypto';

describe('Security Crypto & AI Provider', () => {
  it('hashes and verifies passwords with PBKDF2-SHA256', async () => {
    const hash = await hashPassword('AstraVeda!2026');
    expect(hash.startsWith('pbkdf2$100000$')).toBe(true);
    expect(await verifyPassword('AstraVeda!2026', hash)).toBe(true);
    expect(await verifyPassword('WrongPass', hash)).toBe(false);
  });

  it('computes and timing-safe verifies HMAC-SHA256 payment signatures', async () => {
    const secret = 'rzp_test_secret_123';
    const payload = 'order_abc|pay_xyz';
    const sig = await hmacSha256Hex(secret, payload);
    expect(timingSafeEqual(sig, await hmacSha256Hex(secret, payload))).toBe(true);
    expect(timingSafeEqual(sig, '0'.repeat(sig.length))).toBe(false);
  });

  it('disables dev mock AI in production when no external LLM or Workers AI is configured', () => {
    const prodStatus = getAIProviderStatus({ DB: {} as any, APP_ENV: 'production' });
    expect(prodStatus.configured).toBe(false);
    expect(prodStatus.isMockMode).toBe(false);

    const devStatus = getAIProviderStatus({ DB: {} as any, APP_ENV: 'development' });
    expect(devStatus.configured).toBe(true);
    expect(devStatus.isMockMode).toBe(true);
  });

  it('builds structured chart context without fabricating unknown birth time', () => {
    const chart = calculateKundli({
      fullName: 'Test Native',
      gender: 'unspecified',
      birthDate: '1995-08-15',
      birthTime: null,
      birthTimeUnknown: true,
      birthTimeAccuracy: 'unknown',
      birthplace: 'Mumbai, India',
      latitude: 19.076,
      longitude: 72.8777,
      timezone: 'Asia/Kolkata',
      isPrimary: true,
    });
    const ctx = buildChartContextPrompt('Test Native', chart, []);
    expect(ctx).toContain('Unavailable (birth time unknown');
    expect(ctx).toContain(chart.moonSign);
  });
});
