// Builds the map page (src/lib/map-html.ts) in light and dark and checks it has what it must.
// Run: node --experimental-strip-types scripts/check-map-page.mts
import { buildMapHtml } from '../src/lib/map-html.ts';

let failed = false;
for (const dark of [false, true]) {
  const html = buildMapHtml({ center: { latitude: -17.8292, longitude: 31.0522 }, delta: 0.12, dark, interactive: true });
  const bad = ['undefined', 'NaN', '[object Object]'].filter((word) => html.includes(word));
  const missing = ['tiles.openfreemap.org', 'integrity="sha384-', 'AttributionControl', 'pgReceive', "id: 'pg-poi'", 'PLACE_GROUPS', 'pg-school', 'pg-health', 'pg-food', 'pg-shop', 'pg-bank', 'pg-police', 'pg-worship', 'pg-lodging', 'pg-bus', 'pg-park', 'pg-office', 'pg-sights'].filter((word) => !html.includes(word));
  const ok = bad.length === 0 && missing.length === 0;
  if (!ok) failed = true;
  console.log(`${dark ? 'dark ' : 'light'} ${ok ? 'PASS' : `FAIL bad=[${bad}] missing=[${missing}]`}`);
}
process.exit(failed ? 1 : 0);
