import { expect, test } from '@playwright/test';

test.describe('AstraVeda Full-Stack E2E Journey', () => {
  const uniqueEmail = `qa_${Date.now()}@astraveda.test`;

  test('completes signup, email verification, birth profile, Kundli, AI chat, compatibility, wallet, and booking', async ({
    page,
  }) => {
    // 1. Landing page & public navigation
    await page.goto('/');
    await expect(page.getByText('Vedic Wisdom Meets')).toBeVisible();

    // 2. Public Panchang & Horoscope
    await page.goto('/panchang');
    await expect(page.getByText('Daily Vedic Panchang')).toBeVisible();
    await expect(page.getByText('Tithi')).toBeVisible();

    await page.goto('/horoscope');
    await expect(page.getByRole('heading', { name: 'Aries' })).toBeVisible();

    // 3. Sign up
    await page.goto('/signup');
    await page.getByLabel('Full Name').fill('QA Seeker');
    await page.getByLabel('Email').fill(uniqueEmail);
    await page.getByLabel('Password (min 8 chars)').fill('AstraVeda!2026');
    await page.getByRole('button', { name: 'Sign Up' }).click();

    // 4. Verify Email via dev token link
    await expect(page.getByText('Verify Email Now')).toBeVisible();
    await page.getByRole('button', { name: 'Verify Email Now' }).click();
    await page.getByRole('button', { name: 'Verify Email' }).click();
    await expect(page.getByText('Email verified successfully.')).toBeVisible();

    // 5. Create primary birth profile
    await page.goto('/dashboard/birth-profile');
    await page.getByLabel('Full Name').fill('QA Primary Native');
    await page.getByRole('button', { name: 'Calculate & Save Profile' }).click();
    await expect(page.getByText('QA Primary Native').first()).toBeVisible();

    // 6. Open My Kundli & switch North / South Indian charts
    await page.goto('/dashboard/kundli');
    await expect(page.getByText('Planetary Placements')).toBeVisible();
    await page.getByRole('button', { name: 'South Indian' }).click();
    await expect(page.getByText('Rashi (D1)')).toBeVisible();

    // 7. AI Astrologer with consent
    await page.goto('/dashboard/ai-astrologer');
    await page.getByRole('button', { name: 'Grant AI Chart Consent' }).click();
    await page.getByPlaceholder('Ask about your career, marriage, Dasha, or transits...').fill('What does my Mahadasha show?');
    await page.getByRole('button', { name: 'Ask' }).click();
    await expect(page.getByText('Based on your validated chart calculations')).toBeVisible();

    // 8. Second profile & Guna Milan compatibility
    await page.goto('/dashboard/birth-profile');
    await page.getByLabel('Full Name').fill('QA Partner Native');
    await page.getByRole('button', { name: 'Calculate & Save Profile' }).click();
    await page.goto('/dashboard/compatibility');
    await page.getByRole('button', { name: 'Calculate Guna Milan' }).click();
    await expect(page.getByText('/ 36')).toBeVisible();

    // 9. Wallet Sandbox Recharge (server-verified HMAC)
    await page.goto('/dashboard/wallet');
    await page.getByLabel('Amount (INR)').fill('1000');
    await page.getByRole('button', { name: 'Proceed to Recharge' }).click();
    await expect(page.getByText('Sandbox recharge verified on server!')).toBeVisible();

    // 10. Browse Astrologers & Book Session
    await page.goto('/astrologers');
    await expect(page.getByText('Acharya Devendra Sharma')).toBeVisible();
    await page.getByRole('link', { name: 'View & Book' }).first().click();
    await page.getByRole('button', { name: /Confirm Booking/i }).click();
    await expect(page.getByText('Consultation Bookings')).toBeVisible();

    // 11. Send persistent consultation chat message
    await page.getByPlaceholder('Write a message to your astrologer...').fill('Namaste Acharya ji, looking forward to our session.');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText('Namaste Acharya ji, looking forward to our session.')).toBeVisible();

    // 12. Verify normal user cannot access admin API
    const adminRes = await page.request.get('/api/admin/analytics');
    expect(adminRes.status()).toBe(403);
  });
});
