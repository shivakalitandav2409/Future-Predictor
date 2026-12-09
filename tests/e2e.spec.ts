import { expect, test } from '@playwright/test';

test.describe('AstraVeda Free No-Login E2E Journey', () => {
  test('opens website, enters birth details once, explores Kundli, AI Astrologer, Horoscope, Panchang, Matching, and Tools', async ({
    page,
  }) => {
    // 1. Homepage -> Hero & Birth Form
    await page.goto('/');
    await expect(page.getByText('Discover Your Cosmic Blueprint')).toBeVisible();
    await page.getByLabel('Full Name (optional)').fill('Aarav Sharma');
    await page.locator('#birth-generator').getByRole('button', { name: 'Generate My Kundli' }).click();

    // 2. Kundli page immediately renders calculated chart & interactive panels
    await expect(page.getByText('Kundli & Birth Chart Explorer')).toBeVisible();
    await expect(page.getByText('Planetary Placements & Navamsa')).toBeVisible();
    await page.getByRole('button', { name: 'South Indian' }).click();
    await expect(page.getByText('Rashi Chart (D1)')).toBeVisible();

    // 3. AI Astrologer auto-uses session birth chart without asking to re-enter birth details
    await page.goto('/ai-astrologer');
    await expect(page.getByText(/Using calculated chart for Aarav Sharma/i)).toBeVisible();
    await page.getByRole('button', { name: 'What does my chart indicate about my career?' }).click();
    await expect(page.getByText(/Career & 10th House Analysis|Rule-Based Fallback|Live Workers AI/i).first()).toBeVisible();

    // 4. Horoscope & Personalised Horoscope
    await page.goto('/horoscope');
    await expect(page.getByRole('heading', { name: 'Aries' })).toBeVisible();
    await expect(page.getByText(/Aarav Sharma Moon Sign:/i)).toBeVisible();

    // 5. Panchang with Moonrise/Moonset
    await page.goto('/panchang');
    await expect(page.getByText('Daily Vedic Panchang')).toBeVisible();
    await expect(page.getByText('Moonrise / Moonset')).toBeVisible();

    // 6. Kundli Matching (two people, no login)
    await page.goto('/matching');
    await page.getByRole('button', { name: 'Set Person 2 & Compare' }).click();
    await expect(page.getByText('/ 36')).toBeVisible();

    // 7. Tools Hub
    await page.goto('/tools');
    await expect(page.getByText('Astrology Tools Hub')).toBeVisible();
    await page.getByRole('button', { name: /Vimshottari Dasha Calculator/i }).click();
    await expect(page.getByText('Vimshottari Mahadasha Periods')).toBeVisible();

    // 8. Reset Data clears session birth profile
    await page.getByRole('button', { name: 'Reset Data' }).click();
    await page.goto('/ai-astrologer');
    await expect(page.getByText('Enter your birth details below')).toBeVisible();
  });
});
