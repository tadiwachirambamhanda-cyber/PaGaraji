/**
 * Centre points of the main Harare and Bulawayo suburbs, so a listing whose
 * location reads "Avondale, Harare" lands in Avondale instead of the city
 * centre. Points come from OpenStreetMap (looked up 2026-12-09), keeping only
 * entries it lists as a suburb, industrial area or town. Approximate, never a
 * shop's real address.
 */
type Point = { latitude: number; longitude: number };

export const SUBURB_COORDINATES: Record<string, Record<string, Point>> = {
  Harare: {
    Avondale: { latitude: -17.7932, longitude: 31.0361 },
    Borrowdale: { latitude: -17.7573, longitude: 31.1081 },
    'Mount Pleasant': { latitude: -17.7733, longitude: 31.0528 },
    Marlborough: { latitude: -17.7453, longitude: 31.0162 },
    Mabelreign: { latitude: -17.7823, longitude: 31.0008 },
    Belvedere: { latitude: -17.828, longitude: 31.0105 },
    'Milton Park': { latitude: -17.8165, longitude: 31.0225 },
    Eastlea: { latitude: -17.815, longitude: 31.0786 },
    Msasa: { latitude: -17.8437, longitude: 31.1326 },
    Graniteside: { latitude: -17.8582, longitude: 31.0515 },
    Workington: { latitude: -17.8458, longitude: 31.0265 },
    Southerton: { latitude: -17.869, longitude: 31.0172 },
    Willowvale: { latitude: -17.8805, longitude: 30.9711 },
    Mbare: { latitude: -17.8633, longitude: 31.0345 },
    Highfield: { latitude: -17.8913, longitude: 30.9861 },
    'Glen Norah': { latitude: -17.905, longitude: 30.9689 },
    'Glen View': { latitude: -17.9094, longitude: 30.9434 },
    Budiriro: { latitude: -17.8971, longitude: 30.9348 },
    Kuwadzana: { latitude: -17.8281, longitude: 30.9188 },
    Kambuzuma: { latitude: -17.8531, longitude: 30.9736 },
    'Warren Park': { latitude: -17.8333, longitude: 30.9622 },
    Dzivarasekwa: { latitude: -17.8089, longitude: 30.9302 },
    Westgate: { latitude: -17.7654, longitude: 30.9739 },
    'Bluff Hill': { latitude: -17.7703, longitude: 30.9885 },
    Greendale: { latitude: -17.8128, longitude: 31.1279 },
    Highlands: { latitude: -17.7981, longitude: 31.0902 },
    Hatfield: { latitude: -17.8784, longitude: 31.0858 },
    Waterfalls: { latitude: -17.8972, longitude: 31.0203 },
    Epworth: { latitude: -17.8877, longitude: 31.1568 },
    Mabvuku: { latitude: -17.8347, longitude: 31.1877 },
    Tafara: { latitude: -17.8411, longitude: 31.204 },
    Chitungwiza: { latitude: -18.0143, longitude: 31.0727 },
  },
  Bulawayo: {
    Belmont: { latitude: -20.1724, longitude: 28.5728 },
    Donnington: { latitude: -20.1854, longitude: 28.558 },
    Thorngrove: { latitude: -20.1444, longitude: 28.5638 },
    Bradfield: { latitude: -20.1771, longitude: 28.5893 },
    Hillside: { latitude: -20.1925, longitude: 28.6099 },
    Burnside: { latitude: -20.2091, longitude: 28.5997 },
    Mpopoma: { latitude: -20.1446, longitude: 28.5408 },
    Nkulumane: { latitude: -20.1802, longitude: 28.5152 },
    Magwegwe: { latitude: -20.1372, longitude: 28.5083 },
    Luveve: { latitude: -20.0992, longitude: 28.5084 },
    Pumula: { latitude: -20.1408, longitude: 28.4811 },
    Mzilikazi: { latitude: -20.1274, longitude: 28.5675 },
    Makokoba: { latitude: -20.142, longitude: 28.5751 },
  },
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The suburb named in a free-text location, if we know it. When the text names a
 * city, only that city's suburbs count, so "Hillside, Bulawayo" is Bulawayo's
 * Hillside; a suburb named without its city ("Msasa") is found in whichever city has it.
 */
export function matchSuburb(location: string, city?: string): { city: string; suburb: string; point: Point } | null {
  const cities = Object.keys(SUBURB_COORDINATES);
  const order = city ? (SUBURB_COORDINATES[city] ? [city] : []) : cities;
  for (const c of order) {
    for (const [suburb, point] of Object.entries(SUBURB_COORDINATES[c])) {
      if (new RegExp(`\\b${escape(suburb)}\\b`, 'i').test(location)) return { city: c, suburb, point };
    }
  }
  return null;
}
