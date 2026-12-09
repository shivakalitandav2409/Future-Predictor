import { Hono } from 'hono';
import {
  calculateCurrentTransits,
  calculateGunaMilan,
  calculateKundli,
  calculatePanchang,
  ZODIAC_SIGNS,
} from '../../astrology';
import { BirthProfileInputSchema, type AyanamshaType, type HouseSystemType } from '../../shared/types';
import { generateId } from '../crypto';
import { requireAuth } from '../middleware';
import type { AppContextEnv } from '../types';

const astrologyRoutes = new Hono<AppContextEnv>();

astrologyRoutes.get('/geo/search', async (c) => {
  const q = (c.req.query('q') ?? '').trim();
  if (!q) {
    const top = await c.env.DB.prepare(
      'SELECT id, city, state, country, latitude, longitude, timezone FROM geo_locations LIMIT 15'
    ).all();
    return c.json({ locations: top.results });
  }

  const rows = await c.env.DB.prepare(
    `SELECT id, city, state, country, latitude, longitude, timezone
     FROM geo_locations
     WHERE city LIKE ? OR country LIKE ? OR state LIKE ?
     LIMIT 12`
  )
    .bind(`%${q}%`, `%${q}%`, `%${q}%`)
    .all();

  return c.json({ locations: rows.results });
});

astrologyRoutes.get('/profiles', requireAuth, async (c) => {
  const user = c.get('user')!;
  const rows = await c.env.DB.prepare(
    `SELECT * FROM birth_profiles WHERE user_id = ? ORDER BY is_primary DESC, created_at DESC`
  )
    .bind(user.id)
    .all();
  return c.json({ profiles: rows.results });
});

astrologyRoutes.post('/profiles', requireAuth, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  const parsed = BirthProfileInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid birth profile', details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const profileId = generateId('bp');

  if (d.isPrimary) {
    await c.env.DB.prepare('UPDATE birth_profiles SET is_primary = 0 WHERE user_id = ?')
      .bind(user.id)
      .run();
  }

  await c.env.DB.prepare(
    `INSERT INTO birth_profiles (
       id, user_id, full_name, gender, birth_date, birth_time,
       birth_time_unknown, birth_time_accuracy, birthplace, latitude, longitude, timezone, is_primary
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      profileId,
      user.id,
      d.fullName,
      d.gender,
      d.birthDate,
      d.birthTimeUnknown ? null : d.birthTime ?? null,
      d.birthTimeUnknown ? 1 : 0,
      d.birthTimeUnknown ? 'unknown' : d.birthTimeAccuracy,
      d.birthplace,
      d.latitude,
      d.longitude,
      d.timezone,
      d.isPrimary ? 1 : 0
    )
    .run();

  // Compute and persist default Lahiri Kundli immediately
  const chart = calculateKundli(d, { ayanamsha: 'lahiri', houseSystem: 'whole_sign' });
  const chartId = generateId('cht');
  await c.env.DB.prepare(
    `INSERT INTO chart_calculations (
       id, birth_profile_id, ayanamsha, ayanamsha_value, zodiac_mode, house_system,
       ephemeris_version, ascendant_sign, ascendant_degree, moon_sign, sun_sign,
       janma_nakshatra, janma_pada, manglik_status, chart_json
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      chartId,
      profileId,
      chart.meta.ayanamsha,
      chart.meta.ayanamshaValue,
      chart.meta.zodiacMode,
      chart.meta.houseSystem,
      chart.meta.ephemerisVersion,
      chart.ascendant?.sign ?? null,
      chart.ascendant?.signDegree ?? null,
      chart.moonSign,
      chart.sunSign,
      chart.janmaNakshatra,
      chart.janmaPada,
      chart.manglik.severity,
      JSON.stringify(chart)
    )
    .run();

  const placementStmts = chart.placements.map((p) =>
    c.env.DB.prepare(
      `INSERT INTO planetary_placements (
         id, chart_id, planet, longitude, sign, sign_degree, house, nakshatra, pada, is_retrograde, is_combust, dignity, navamsa_sign
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      generateId('pl'),
      chartId,
      p.planet,
      p.longitude,
      p.sign,
      p.signDegree,
      p.house,
      p.nakshatra,
      p.pada,
      p.isRetrograde ? 1 : 0,
      p.isCombust ? 1 : 0,
      p.dignity,
      p.navamsaSign
    )
  );
  if (placementStmts.length > 0) {
    await c.env.DB.batch(placementStmts);
  }

  return c.json({ profileId, chartId, chart }, 201);
});

astrologyRoutes.delete('/profiles/:id', requireAuth, async (c) => {
  const user = c.get('user')!;
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM birth_profiles WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  return c.json({ deleted: true });
});

astrologyRoutes.get('/kundli/:profileId', requireAuth, async (c) => {
  const user = c.get('user')!;
  const profileId = c.req.param('profileId');
  const ayanamsha = (c.req.query('ayanamsha') as AyanamshaType) || 'lahiri';
  const houseSystem = (c.req.query('houseSystem') as HouseSystemType) || 'whole_sign';

  const profile = await c.env.DB.prepare(
    'SELECT * FROM birth_profiles WHERE id = ? AND user_id = ?'
  )
    .bind(profileId, user.id)
    .first<any>();

  if (!profile) return c.json({ error: 'Birth profile not found' }, 404);

  const chart = calculateKundli(
    {
      fullName: profile.full_name,
      gender: profile.gender,
      birthDate: profile.birth_date,
      birthTime: profile.birth_time,
      birthTimeUnknown: profile.birth_time_unknown === 1,
      birthTimeAccuracy: profile.birth_time_accuracy,
      birthplace: profile.birthplace,
      latitude: profile.latitude,
      longitude: profile.longitude,
      timezone: profile.timezone,
      isPrimary: profile.is_primary === 1,
    },
    { ayanamsha, houseSystem }
  );

  return c.json({ profile, chart });
});

astrologyRoutes.post('/kundli/calculate', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = BirthProfileInputSchema.safeParse(body?.profile ?? body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid birth data', details: parsed.error.flatten() }, 400);
  }
  const ayanamsha = (body?.ayanamsha as AyanamshaType) || 'lahiri';
  const houseSystem = (body?.houseSystem as HouseSystemType) || 'whole_sign';
  const chart = calculateKundli(parsed.data, { ayanamsha, houseSystem });
  return c.json({ chart });
});

astrologyRoutes.post('/compatibility/guna-milan', async (c) => {
  const body = await c.req.json().catch(() => null);
  const user = c.get('user');

  const resolveChart = async (item: any) => {
    if (typeof item === 'string' && user) {
      const p = await c.env.DB.prepare(
        'SELECT * FROM birth_profiles WHERE id = ? AND user_id = ?'
      )
        .bind(item, user.id)
        .first<any>();
      if (!p) throw new Error('Profile not found');
      return calculateKundli({
        fullName: p.full_name,
        gender: p.gender,
        birthDate: p.birth_date,
        birthTime: p.birth_time,
        birthTimeUnknown: p.birth_time_unknown === 1,
        birthTimeAccuracy: p.birth_time_accuracy,
        birthplace: p.birthplace,
        latitude: p.latitude,
        longitude: p.longitude,
        timezone: p.timezone,
        isPrimary: false,
      });
    }
    const parsed = BirthProfileInputSchema.parse(item);
    return calculateKundli(parsed);
  };

  try {
    const [chartA, chartB] = await Promise.all([
      resolveChart(body?.profileA),
      resolveChart(body?.profileB),
    ]);
    const result = calculateGunaMilan(chartA, chartB);
    return c.json({ result, chartA, chartB });
  } catch (err: any) {
    return c.json({ error: err?.message ?? 'Invalid compatibility request' }, 400);
  }
});

astrologyRoutes.get('/panchang', async (c) => {
  const date = c.req.query('date') || new Date().toISOString().slice(0, 10);
  const lat = Number(c.req.query('lat') ?? 28.6139);
  const lon = Number(c.req.query('lon') ?? 77.209);
  const timezone = c.req.query('timezone') || 'Asia/Kolkata';

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(lat) || Number.isNaN(lon)) {
    return c.json({ error: 'Invalid date or coordinates' }, 400);
  }

  const panchang = calculatePanchang(date, lat, lon, timezone);
  return c.json({ panchang });
});

astrologyRoutes.get('/transits', (c) => {
  const ayanamsha = (c.req.query('ayanamsha') as AyanamshaType) || 'lahiri';
  return c.json({ transits: calculateCurrentTransits(ayanamsha) });
});

astrologyRoutes.get('/horoscope', async (c) => {
  const periodType = (c.req.query('period') || 'daily') as 'daily' | 'weekly' | 'monthly' | 'yearly';
  const date = c.req.query('date') || new Date().toISOString().slice(0, 10);
  const rashiFilter = c.req.query('rashi');

  const stored = await c.env.DB.prepare(
    `SELECT * FROM horoscope_records WHERE period_type = ? AND period_date = ?`
  )
    .bind(periodType, date)
    .all<any>();

  const storedMap = new Map(stored.results.map((r) => [r.rashi.toLowerCase(), r]));
  const transits = calculateCurrentTransits('lahiri');
  const moonTransit = transits.find((t) => t.planet === 'Moon')!;
  const jupiterTransit = transits.find((t) => t.planet === 'Jupiter')!;

  const list = ZODIAC_SIGNS.filter(
    (s) => !rashiFilter || s.toLowerCase() === rashiFilter.toLowerCase()
  ).map((rashi, idx) => {
    const dbRow = storedMap.get(rashi.toLowerCase());
    if (dbRow) return dbRow;

    const themes = [
      'focused initiative and leadership',
      'steady financial consolidation',
      'clear communication and learning',
      'emotional grounding and home harmony',
      'creative expression and recognition',
      'methodical problem solving',
      'balanced partnerships and diplomacy',
      'deep reflection and strategic clarity',
      'expanded vision and travel planning',
      'disciplined career milestones',
      'collaborative innovation',
      'intuitive clarity and inner calm',
    ];
    const colors = ['Saffron Gold', 'Ivory White', 'Emerald Green', 'Silver Pearl', 'Ruby Amber', 'Sage', 'Rose Quartz', 'Deep Maroon', 'Turmeric Yellow', 'Midnight Blue', 'Electric Indigo', 'Seafoam'];
    const theme = themes[idx % themes.length];

    return {
      rashi,
      period_type: periodType,
      period_date: date,
      summary: `With the Moon transiting ${moonTransit.sign} and Jupiter in ${jupiterTransit.sign}, ${rashi} natives benefit from ${theme}.`,
      career: `Prioritize structured execution and clear documentation in professional matters today.`,
      love: `Honest, patient dialogue strengthens mutual understanding with close companions.`,
      finance: `Review recurring commitments before making discretionary purchases.`,
      health: `Maintain consistent hydration, gentle movement, and restful sleep.`,
      traditional_lucky_color: `${colors[idx % colors.length]} (traditional)`,
      traditional_lucky_number: `${((idx + new Date(date).getUTCDate()) % 9) + 1} (traditional)`,
      source: 'transit_baseline',
    };
  });

  return c.json({ periodType, date, horoscopes: list });
});

astrologyRoutes.get('/reports', requireAuth, async (c) => {
  const user = c.get('user')!;
  const rows = await c.env.DB.prepare(
    'SELECT id, report_type, title, payload_json, created_at FROM saved_reports WHERE user_id = ? ORDER BY created_at DESC'
  )
    .bind(user.id)
    .all();
  return c.json({ reports: rows.results });
});

astrologyRoutes.post('/reports', requireAuth, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => null);
  const reportType = body?.reportType;
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  if (!['kundli', 'compatibility', 'panchang'].includes(reportType) || !title) {
    return c.json({ error: 'Invalid report payload' }, 400);
  }
  const id = generateId('rep');
  await c.env.DB.prepare(
    `INSERT INTO saved_reports (id, user_id, report_type, title, payload_json) VALUES (?, ?, ?, ?, ?)`
  )
    .bind(id, user.id, reportType, title, JSON.stringify(body.payload ?? {}))
    .run();
  return c.json({ id }, 201);
});

astrologyRoutes.delete('/reports/:id', requireAuth, async (c) => {
  const user = c.get('user')!;
  await c.env.DB.prepare('DELETE FROM saved_reports WHERE id = ? AND user_id = ?')
    .bind(c.req.param('id'), user.id)
    .run();
  return c.json({ deleted: true });
});

export default astrologyRoutes;
