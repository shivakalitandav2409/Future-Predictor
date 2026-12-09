import type { PanchangResult } from '../shared/types';
import {
  computeMoonriseMoonset,
  computeSunriseSunset,
  computeTropicalPositions,
  localDateTimeToUtc,
  normalize360,
} from './astronomy';
import { getNakshatraInfo } from './nakshatra';
import { getAyanamshaDegrees, getSignInfo, tropicalToSidereal } from './vedic';

const TITHIS = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Amavasya',
];

const YOGAS = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma',
  'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana',
  'Vajra', 'Siddhi', 'Vyatipata', 'Variyan', 'Parigha', 'Shiva', 'Siddha',
  'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti',
];

const KARANAS = [
  'Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti (Bhadra)',
];

const VARAS = ['Ravivara (Sunday)', 'Somavara (Monday)', 'Mangalavara (Tuesday)', 'Budhavara (Wednesday)', 'Guruvara (Thursday)', 'Shukravara (Friday)', 'Shanivara (Saturday)'];

// Rahu Kaal 8-part slot index (0..7) by weekday (0=Sun..6=Sat)
const RAHU_KAAL_SLOT = [7, 1, 6, 4, 5, 3, 2];

function formatClock(ms: number, timezone: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(ms));
}

export function calculatePanchang(
  dateStr: string,
  latitude: number,
  longitude: number,
  timezone: string
): PanchangResult {
  const { sunrise, sunset, sunriseDate, sunsetDate } = computeSunriseSunset(
    dateStr,
    latitude,
    longitude,
    timezone
  );
  const { moonrise, moonset } = computeMoonriseMoonset(
    dateStr,
    latitude,
    longitude,
    timezone
  );
  // Evaluate at sunrise (or 06:00 local if polar)
  const evalUtc = sunriseDate ?? localDateTimeToUtc(dateStr, '06:00:00', timezone);
  const trop = computeTropicalPositions(evalUtc);
  const ayanamsha = getAyanamshaDegrees(trop.julianDate, 'lahiri');

  const sunSid = tropicalToSidereal(trop.planets.Sun.longitude, ayanamsha);
  const moonSid = tropicalToSidereal(trop.planets.Moon.longitude, ayanamsha);

  const elongation = normalize360(moonSid - sunSid);
  const tithiIdx = Math.floor(elongation / 12) % 30;
  const paksha = tithiIdx < 15 ? 'Shukla' : 'Krishna';

  const nak = getNakshatraInfo(moonSid);
  const yogaIdx = Math.floor(normalize360(sunSid + moonSid) / (360 / 27)) % 27;

  const karanaHalf = Math.floor(elongation / 6) % 60;
  let karana = 'Kimstughna';
  if (karanaHalf === 0) karana = 'Kimstughna';
  else if (karanaHalf === 57) karana = 'Shakuni';
  else if (karanaHalf === 58) karana = 'Chatushpada';
  else if (karanaHalf === 59) karana = 'Naga';
  else karana = KARANAS[(karanaHalf - 1) % 7];

  const [y, m, d] = dateStr.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();

  let rahuKaal = '07:30 - 09:00';
  let abhijitMuhurta = '11:45 - 12:33';
  if (sunriseDate && sunsetDate) {
    const dayDuration = sunsetDate.getTime() - sunriseDate.getTime();
    const eighth = dayDuration / 8;
    const slot = RAHU_KAAL_SLOT[weekday];
    const rkStart = sunriseDate.getTime() + slot * eighth;
    const rkEnd = rkStart + eighth;
    rahuKaal = `${formatClock(rkStart, timezone)} - ${formatClock(rkEnd, timezone)}`;

    const midDay = sunriseDate.getTime() + dayDuration / 2;
    const muhurtaHalf = dayDuration / 30; // ~24 min
    abhijitMuhurta = `${formatClock(midDay - muhurtaHalf, timezone)} - ${formatClock(midDay + muhurtaHalf, timezone)}`;
  }

  return {
    date: dateStr,
    timezone,
    latitude,
    longitude,
    vara: VARAS[weekday],
    tithi: {
      name: TITHIS[tithiIdx],
      paksha,
      number: (tithiIdx % 15) + 1,
    },
    nakshatra: {
      name: nak.name,
      lord: nak.lord,
      pada: nak.pada,
    },
    yoga: YOGAS[yogaIdx],
    karana,
    sunrise,
    sunset,
    moonrise,
    moonset,
    rahuKaal,
    abhijitMuhurta,
    moonSign: getSignInfo(moonSid).sign,
    sunSign: getSignInfo(sunSid).sign,
  };
}
