import type { HouseSystemType } from '../shared/types';
import { normalize360 } from './astronomy';
import { ZODIAC_SIGNS } from './vedic';

/**
 * Computes tropical Ascendant longitude in degrees from GMST (hours),
 * geographic latitude/longitude (degrees), and obliquity (degrees).
 */
export function computeTropicalAscendant(
  gmstHours: number,
  latitudeDeg: number,
  longitudeDeg: number,
  obliquityDeg: number
): number {
  const lstDeg = normalize360(gmstHours * 15 + longitudeDeg);
  const ramc = (lstDeg * Math.PI) / 180;
  const lat = (latitudeDeg * Math.PI) / 180;
  const eps = (obliquityDeg * Math.PI) / 180;

  const y = Math.cos(ramc);
  const x = -(Math.sin(ramc) * Math.cos(eps) + Math.tan(lat) * Math.sin(eps));
  const ascRad = Math.atan2(y, x);
  return normalize360((ascRad * 180) / Math.PI);
}

/**
 * Computes house number (1..12) for a planet given the sidereal Ascendant.
 */
export function getHousePlacement(
  planetLon: number,
  planetSignIndex: number,
  ascendantLon: number,
  ascendantSignIndex: number,
  houseSystem: HouseSystemType = 'whole_sign'
): number {
  if (houseSystem === 'equal') {
    const diff = normalize360(planetLon - ascendantLon);
    return Math.floor(diff / 30) + 1;
  }
  return ((planetSignIndex - ascendantSignIndex + 12) % 12) + 1;
}

/**
 * Computes Navamsa (D9) sign index & name from sidereal longitude.
 */
export function getNavamsaSign(siderealDeg: number): { signIndex: number; sign: string } {
  const norm = normalize360(siderealDeg);
  const rashiIndex = Math.floor(norm / 30) % 12;
  const degInSign = norm % 30;
  const navamsaPart = Math.floor(degInSign / (30 / 9)); // 0..8

  // Element determines starting Navamsa sign:
  // Fire (0,4,8) -> Aries (0); Earth (1,5,9) -> Capricorn (9);
  // Air (2,6,10) -> Libra (6); Water (3,7,11) -> Cancer (3)
  const startByElement = [0, 9, 6, 3][rashiIndex % 4];
  const signIndex = (startByElement + navamsaPart) % 12;
  return { signIndex, sign: ZODIAC_SIGNS[signIndex] };
}
