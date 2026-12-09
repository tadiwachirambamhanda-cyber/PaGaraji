/**
 * The web page that draws every PaGaraji map, shown inside a WebView (the way
 * Havenly's map worked). MapLibre GL JS draws OpenFreeMap's free map data, and
 * every layer is repainted in the app's palette before the map appears, so the
 * map looks the same on iPhone and Android and works in Expo Go.
 *
 * The app and the page talk in small JSON messages (see `MapCommand` and
 * `MapEvent`). Tags, circles and dots are drawn by the page; chips, cards and
 * buttons stay in the app on top of it.
 */

/** OpenFreeMap: free, no key, commercial use allowed, but no uptime promise. Swap here if it lets us down. */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

// Pinned, with fingerprints, so the phone only runs the exact files we checked.
const MAPLIBRE_JS = 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.js';
const MAPLIBRE_JS_SRI = 'sha384-nXMl9YiLoSG5KBPTFgvxVuIqQQcqIvo0bFrvoEaGJC6r7IibIzF1S36Zbf/sKBtL';
const MAPLIBRE_CSS = 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.css';
const MAPLIBRE_CSS_SRI = 'sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK';

export type MapPalette = {
  land: string;
  residential: string;
  building: string;
  park: string;
  wood: string;
  water: string;
  roadMinor: string;
  roadMajor: string;
  roadMotorway: string;
  roadMotorwayCasing: string;
  roadCasing: string;
  rail: string;
  boundary: string;
  label: string;
  labelStrong: string;
  labelHalo: string;
  /** Round place icons (garages, car shops, fuel). */
  iconBg: string;
  iconInk: string;
  iconCar: string;
  iconFuel: string;
  /** The quieter grey badges for everyday places (schools, food, shops…). */
  iconPlace: string;
};

export const LIGHT_MAP: MapPalette = {
  land: '#EFF0EC',
  residential: '#E8E9E4',
  building: '#E5E6E1',
  park: '#CDE3C3',
  wood: '#C2DBB4',
  water: '#A9CCDE',
  roadMinor: '#FFFFFF',
  // Main roads in soft versions of our number-plate yellow.
  roadMajor: '#FFEDC0',
  roadMotorway: '#FFDF92',
  roadMotorwayCasing: '#E8C875',
  roadCasing: '#D6D8D3',
  rail: '#CFD1CB',
  boundary: '#B9BCB5',
  label: '#5A5C57',
  labelStrong: '#211D18',
  labelHalo: '#EFF0EC',
  iconBg: '#FFFFFF',
  iconInk: '#211D18',
  iconCar: '#FF6A00',
  iconFuel: '#2F7D45',
  iconPlace: '#7D817A',
};

export const DARK_MAP: MapPalette = {
  land: '#181A17',
  residential: '#1C1E1B',
  building: '#252723',
  park: '#1E3022',
  wood: '#1B2B1F',
  water: '#16303D',
  roadMinor: '#2B2E28',
  roadMajor: '#463C22',
  roadMotorway: '#6A5321',
  roadMotorwayCasing: '#4A3A17',
  roadCasing: '#121311',
  rail: '#2B2E28',
  boundary: '#4A4D45',
  label: '#ABAEA7',
  labelStrong: '#F1F2F0',
  labelHalo: '#181A17',
  iconBg: '#20221F',
  iconInk: '#F1F2F0',
  iconCar: '#E8650F',
  iconFuel: '#2F7D45',
  iconPlace: '#5A5E57',
};

export type LatLng = { latitude: number; longitude: number };

/** Something drawn on the map. `key` comes back in a `marker` event when it is tapped. */
export type MapMarker = LatLng & {
  key: string;
  /** tag: a price tag with a point. cluster: a count circle. dot: a round location dot. */
  kind: 'tag' | 'cluster' | 'dot';
  /** Tag text, cluster count, or a dot's caption ("You"). */
  label?: string;
  /** The small word under a cluster count (PARTS, WANTED, HERE). */
  sub?: string;
  /** ink: dark; accent: orange; blue: your own location. */
  tone: 'ink' | 'accent' | 'blue';
  selected?: boolean;
  /** What a screen reader says. Set as text, never as HTML. */
  a11y: string;
  /** Markers that can't be tapped (location dots) don't take touches. */
  tappable?: boolean;
};

export type Padding = { top: number; right: number; bottom: number; left: number };

/** Messages from the app to the page. */
export type MapCommand =
  | { type: 'markers'; markers: MapMarker[] }
  | { type: 'padding'; padding: Padding }
  | { type: 'flyTo'; center: LatLng; delta: number; animate: boolean }
  | { type: 'fit'; points: LatLng[]; padding: Padding; animate: boolean };

/** Messages from the page to the app. */
export type MapEvent =
  | { type: 'ready' }
  | { type: 'marker'; key: string }
  | { type: 'mapPress' }
  | { type: 'region'; center: LatLng; latitudeDelta: number; longitudeDelta: number }
  | { type: 'error'; message: string };

type PageOptions = {
  center: LatLng;
  /** How many degrees of longitude fit across the map at the start. */
  delta: number;
  dark: boolean;
  /** Pans and zooms; off for maps that are only a picture. */
  interactive: boolean;
};

const num = (n: number) => (Number.isFinite(n) ? String(n) : '0');

/** Builds the whole page. Only numbers and our own constants go into it; data arrives later as messages. */
export function buildMapHtml({ center, delta, dark, interactive }: PageOptions): string {
  const p = dark ? DARK_MAP : LIGHT_MAP;
  const config = JSON.stringify({ styleUrl: MAP_STYLE_URL, palette: p, interactive });
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="${MAPLIBRE_CSS}" integrity="${MAPLIBRE_CSS_SRI}" crossorigin="anonymous">
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; background: ${p.land}; overflow: hidden; }
  body { -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none;
    font-family: -apple-system, system-ui, Roboto, sans-serif; }
  .pg { border: 0; padding: 0; margin: 0; background: none; cursor: pointer; font: inherit; }
  .pg-tag { min-width: 44px; min-height: 44px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding: 0 4px; }
  .pg-pill { min-height: 24px; box-sizing: border-box; display: flex; align-items: center; padding: 0 10px;
    border-radius: 14px; border: 2px solid #fff; background: #211D18; color: #fff;
    font-weight: 800; font-size: 13px; white-space: nowrap; box-shadow: 0 2px 6px rgba(0,0,0,.25); transition: transform .15s; }
  .pg-point { width: 10px; height: 10px; margin-top: -6px; background: #211D18; transform: rotate(45deg);
    border-right: 2px solid #fff; border-bottom: 2px solid #fff; }
  .pg-accent .pg-pill, .pg-accent .pg-point, .pg-cluster.pg-accent { background: #FF6A00; color: #211D18; }
  .pg-selected { z-index: 10; }
  .pg-selected .pg-pill { border-color: #FF6A00; transform: scale(1.12); }
  .pg-cluster { width: 58px; height: 58px; border-radius: 29px; border: 3px solid #fff; background: #211D18; color: #fff;
    display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1;
    box-shadow: 0 0 0 6px rgba(33,29,24,.15), 0 4px 10px rgba(0,0,0,.25); z-index: 5; }
  .pg-count { font-weight: 800; font-size: 19px; }
  .pg-sub { font-weight: 700; font-size: 10px; letter-spacing: .5px; margin-top: 2px; }
  .pg-dot { display: flex; flex-direction: column; align-items: center; pointer-events: none; }
  .pg-dot-mark { width: 14px; height: 14px; border-radius: 10px; border: 3px solid #fff; background: #211D18; box-shadow: 0 0 0 6px rgba(33,29,24,.18); }
  .pg-blue .pg-dot-mark { background: #2F6FE4; box-shadow: 0 0 0 8px rgba(47,111,228,.2); }
  .pg-accent .pg-dot-mark { background: #FF6A00; box-shadow: 0 0 0 6px rgba(255,106,0,.2); }
  .pg-caption { margin-top: 4px; padding: 1px 6px; border-radius: 8px; background: #fff; color: #211D18; font-size: 11px; font-weight: 700; }
  /* The map credit stays visible as one small, quiet line (OpenStreetMap asks for it to be easy to see). */
  .maplibregl-ctrl-top-right .maplibregl-ctrl { margin: 6px 8px 0 0; }
  .maplibregl-ctrl-attrib { font-size: 9px; line-height: 14px; padding: 0 6px; border-radius: 7px; background-color: rgba(255,255,255,.7); color: #5A5C57; }
  .maplibregl-ctrl-attrib a { color: #5A5C57; }
  /* A soft fade at the top so the floating chips sit cleanly on the map. */
  #fade { position: absolute; left: 0; right: 0; top: 0; height: 0; pointer-events: none; z-index: 1;
    background: linear-gradient(to bottom, ${p.land}, ${p.land}00); }
  /* Dark map: dark tags would vanish, so they turn light with dark text. Orange stays orange. */
  .pg-dark .pg-tag:not(.pg-accent) .pg-pill, .pg-dark .pg-tag:not(.pg-accent) .pg-point,
  .pg-dark .pg-cluster:not(.pg-accent) { background: #F1F2F0; color: #211D18; }
  .pg-dark .pg-dot-mark { border-color: #20221F; }
  .pg-dark .maplibregl-ctrl-attrib { background-color: rgba(32,34,31,.7); color: #ABAEA7; }
  .pg-dark .maplibregl-ctrl-attrib a { color: #ABAEA7; }
</style>
</head>
<body class="${dark ? 'pg-dark' : 'pg-light'}">
<div id="map" role="application" aria-label="Map"></div>
<div id="fade"></div>
<script src="${MAPLIBRE_JS}" integrity="${MAPLIBRE_JS_SRI}" crossorigin="anonymous"></script>
<script>
(function () {
  var CONFIG = ${config};
  var START = { lng: ${num(center.longitude)}, lat: ${num(center.latitude)}, delta: ${num(delta)} };
  function post(msg) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg)); }
  if (!window.maplibregl) { post({ type: 'error', message: 'map script did not load' }); return; }

  // How far to zoom so "delta" degrees of longitude fit across the screen (512px tiles).
  function zoomFor(delta) {
    var w = Math.max(window.innerWidth, 1);
    return Math.max(1, Math.min(18, Math.log2((360 * w) / (512 * Math.max(delta, 0.0001)))));
  }

  // Repaints every layer in our palette and drops the clutter, the way Havenly's recolor() did.
  function recolor(style) {
    var c = CONFIG.palette;
    style.layers = style.layers.filter(function (l) {
      return !/shield|aeroway|airport|railway_transit|_dashline|ice_shelf|glacier/.test(l.id);
    });
    style.layers.forEach(function (l) {
      var id = l.id; l.paint = l.paint || {};
      if (l.type === 'background') l.paint['background-color'] = c.land;
      else if (l.type === 'fill' && /water/.test(id)) l.paint['fill-color'] = c.water;
      else if (l.type === 'fill' && /wood/.test(id)) l.paint['fill-color'] = c.wood;
      else if (l.type === 'fill' && /park|landcover/.test(id)) l.paint['fill-color'] = c.park;
      else if (l.type === 'fill' && /residential|landuse/.test(id)) l.paint['fill-color'] = c.residential;
      else if (l.type === 'fill' && /building/.test(id)) { l.paint['fill-color'] = c.building; l.paint['fill-outline-color'] = c.roadCasing; l.paint['fill-opacity'] = 0.8; }
      else if (l.type === 'fill') l.paint['fill-color'] = c.land;
      else if (l.type === 'line' && /waterway/.test(id)) l.paint['line-color'] = c.water;
      else if (l.type === 'line' && /boundary/.test(id)) l.paint['line-color'] = c.boundary;
      else if (l.type === 'line' && /rail/.test(id)) l.paint['line-color'] = c.rail;
      else if (l.type === 'line' && /motorway|major/.test(id) && /casing/.test(id)) l.paint['line-color'] = c.roadMotorwayCasing;
      else if (l.type === 'line' && /casing/.test(id)) l.paint['line-color'] = c.roadCasing;
      else if (l.type === 'line' && /motorway/.test(id)) l.paint['line-color'] = c.roadMotorway;
      else if (l.type === 'line' && /major/.test(id)) l.paint['line-color'] = c.roadMajor;
      else if (l.type === 'line') l.paint['line-color'] = c.roadMinor;
      else if (l.type === 'symbol') {
        var strong = /city|town|country|state/.test(id);
        l.paint['text-color'] = strong ? c.labelStrong : c.label; l.paint['text-halo-color'] = c.labelHalo; l.paint['text-halo-width'] = 1.4;
      }
    });
    // Everyday places as quiet grey badges, from neighbourhood zoom (14). Added before the garage/fuel
    // layer so that layer is placed first and wins any collision; better-known places (lower
    // rank) are placed before lesser ones, and the rest hide when crowded.
    var groupOf = ['match', ['get', 'class']];
    Object.keys(PLACE_GROUPS).forEach(function (group) { groupOf.push(PLACE_GROUPS[group], 'pg-' + group); });
    groupOf.push('');
    style.layers.push({
      id: 'pg-poi', type: 'symbol', source: 'openmaptiles', 'source-layer': 'poi', minzoom: 14,
      filter: ['!=', groupOf, ''],
      layout: {
        'icon-image': groupOf,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 14, 0.75, 17, 1],
        'icon-allow-overlap': false,
        // No extra gap around each badge, so neighbours on a busy street both fit.
        'icon-padding': 0,
        'symbol-sort-key': ['coalesce', ['get', 'rank'], 99],
        'text-field': ['step', ['zoom'], '', 16, ['coalesce', ['get', 'name:latin'], ['get', 'name']]],
        'text-font': ['Noto Sans Regular'], 'text-size': 10, 'text-offset': [0, 1.3], 'text-anchor': 'top', 'text-optional': true,
        'text-max-width': 8,
      },
      paint: { 'text-color': c.label, 'text-halo-color': c.labelHalo, 'text-halo-width': 1.4 },
    });
    // Our own place icons: only what matters when you're after a part (garages, car shops, fuel).
    style.layers.push({
      id: 'pg-places', type: 'symbol', source: 'openmaptiles', 'source-layer': 'poi', minzoom: 13,
      filter: ['match', ['get', 'class'], ['car', 'fuel'], true, false],
      layout: {
        'icon-image': ['match', ['get', 'class'], 'fuel', 'pg-fuel', 'pg-car'],
        'icon-size': ['interpolate', ['linear'], ['zoom'], 13, 0.7, 16, 1],
        'icon-allow-overlap': false,
        'text-field': ['step', ['zoom'], '', 15, ['coalesce', ['get', 'name:latin'], ['get', 'name']]],
        'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, 1.5], 'text-anchor': 'top', 'text-optional': true,
      },
      paint: { 'text-color': c.label, 'text-halo-color': c.labelHalo, 'text-halo-width': 1.4 },
    });
    return style;
  }

  // Which OpenFreeMap place types ("class") belong to each grey badge. Anything else isn't drawn.
  var PLACE_GROUPS = {
    school: ['school', 'college', 'library', 'kindergarten'],
    health: ['hospital', 'pharmacy', 'dentist', 'doctors'],
    food: ['restaurant', 'fast_food', 'cafe', 'bar', 'beer', 'ice_cream'],
    shop: ['shop', 'grocery', 'clothing_store', 'hardware', 'furniture', 'mobile_phone', 'electronics', 'bakery', 'butcher', 'shoe', 'jewelry', 'books', 'gift', 'florist', 'optician', 'alcohol_shop', 'hairdresser', 'laundry', 'car_parts'],
    bank: ['bank', 'atm'],
    office: ['office', 'town_hall', 'post'],
    sights: ['attraction', 'museum', 'cinema', 'art_gallery', 'monument', 'theatre', 'castle', 'zoo'],
    police: ['police'],
    worship: ['place_of_worship'],
    lodging: ['lodging'],
    bus: ['bus'],
    park: ['park', 'playground', 'stadium', 'garden', 'sports_centre', 'pitch', 'swimming_pool', 'golf'],
  };

  // Round badge icons drawn in our colours: bright for garages and fuel, small and grey for everyday places.
  var GLYPHS = {
    'pg-car': { color: 'iconCar', path: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3.6 17.4a1.5 1.5 0 0 0 2.1 2.1l5.7-5.7a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.1-.6-.6-2.1z' },
    'pg-fuel': { color: 'iconFuel', path: 'M5 20V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V20M3.5 20h12M7 8h5M14 10h1.5a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 0 3 0V8.5L17.5 6' },
    'pg-school': { color: 'iconPlace', small: true, path: 'M3 5.5h6a3 3 0 0 1 3 3V20a2.5 2.5 0 0 0-2.5-2.5H3zM21 5.5h-6a3 3 0 0 0-3 3V20a2.5 2.5 0 0 1 2.5-2.5H21z' },
    'pg-health': { color: 'iconPlace', small: true, path: 'M12 4.5v15M4.5 12h15' },
    'pg-food': { color: 'iconPlace', small: true, path: 'M6 3v6a2.5 2.5 0 0 0 5 0V3M8.5 3v18M17 21V3c-2.5 1.5-3.5 5-3 9h3' },
    'pg-shop': { color: 'iconPlace', small: true, path: 'M5 8h14l-1.2 12.5H6.2zM9 8V6.5a3 3 0 0 1 6 0V8' },
    'pg-bank': { color: 'iconPlace', small: true, path: 'M3 9.5 12 4l9 5.5M5.5 10v8M10 10v8M14 10v8M18.5 10v8M3 20.5h18' },
    'pg-police': { color: 'iconPlace', small: true, path: 'M12 3.5l7.5 3v5c0 4.5-3.2 7.8-7.5 9.5-4.3-1.7-7.5-5-7.5-9.5v-5z' },
    'pg-worship': { color: 'iconPlace', small: true, path: 'M12 3v18M6.5 8.5h11' },
    'pg-lodging': { color: 'iconPlace', small: true, path: 'M3 19V6M3 15h18v4M21 15v-2.5A2.5 2.5 0 0 0 18.5 10H11v5M6.5 12.5h1' },
    'pg-bus': { color: 'iconPlace', small: true, path: 'M6.5 4h11A2.5 2.5 0 0 1 20 6.5V17H4V6.5A2.5 2.5 0 0 1 6.5 4zM4 11.5h16M7.5 17v2.5M16.5 17v2.5' },
    'pg-park': { color: 'iconPlace', small: true, path: 'M12 21v-6.5M12 3l6.5 9.5h-13z' },
    'pg-office': { color: 'iconPlace', small: true, path: 'M4 8h16v11H4zM9 8V5.5h6V8M4 13h16' },
    'pg-sights': { color: 'iconPlace', small: true, path: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z' },
  };
  function addIcon(name) {
    var c = CONFIG.palette, ratio = 2;
    var g = GLYPHS[name];
    if (!g || map.hasImage(name)) return;
    // 30px badge for garages and fuel, 24px for everyday places; the symbol scales with the circle.
    var size = g.small ? 24 : 30, mid = size / 2, radius = mid - 3, scale = radius * 0.05;
    (function () {
      var canvas = document.createElement('canvas');
      canvas.width = canvas.height = size * ratio;
      var ctx = canvas.getContext('2d');
      ctx.scale(ratio, ratio);
      ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
      ctx.beginPath(); ctx.arc(mid, mid, radius, 0, Math.PI * 2); ctx.fillStyle = c[g.color]; ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 2; ctx.strokeStyle = c.iconBg; ctx.stroke();
      ctx.save(); ctx.translate(mid - 12 * scale, mid - 12 * scale); ctx.scale(scale, scale);
      ctx.lineWidth = g.small ? 2.6 : 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#FFFFFF';
      ctx.stroke(new Path2D(g.path)); ctx.restore();
      map.addImage(name, ctx.getImageData(0, 0, size * ratio, size * ratio), { pixelRatio: ratio });
    })();
  }

  var map = null;
  var markers = {};
  var pending = [];

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function build(m) {
    var root;
    if (m.kind === 'cluster') {
      root = el('button', 'pg pg-cluster' + (m.tone === 'accent' ? ' pg-accent' : ''));
      root.appendChild(el('span', 'pg-count', m.label || ''));
      if (m.sub) root.appendChild(el('span', 'pg-sub', m.sub));
    } else if (m.kind === 'dot') {
      root = el('div', 'pg-dot pg-' + m.tone);
      root.appendChild(el('span', 'pg-dot-mark'));
      if (m.label) root.appendChild(el('span', 'pg-caption', m.label));
    } else {
      root = el('button', 'pg pg-tag' + (m.tone === 'accent' ? ' pg-accent' : '') + (m.selected ? ' pg-selected' : ''));
      root.appendChild(el('span', 'pg-pill', m.label || ''));
      root.appendChild(el('span', 'pg-point'));
    }
    root.setAttribute('aria-label', m.a11y || '');
    root.classList.add('pg-marker');
    if (m.tappable !== false && m.kind !== 'dot') {
      root.setAttribute('type', 'button');
      root.addEventListener('click', function (e) { e.stopPropagation(); post({ type: 'marker', key: m.key }); });
    }
    return root;
  }

  function setMarkers(list) {
    var next = {};
    list.forEach(function (m) {
      var sig = JSON.stringify(m);
      var old = markers[m.key];
      if (old && old.sig === sig) { next[m.key] = old; delete markers[m.key]; return; }
      if (old) { old.marker.remove(); delete markers[m.key]; }
      var anchor = m.kind === 'tag' ? 'bottom' : m.kind === 'dot' && m.label ? 'top' : 'center';
      var marker = new maplibregl.Marker({ element: build(m), anchor: anchor, offset: m.kind === 'dot' && m.label ? [0, -10] : [0, 0] })
        .setLngLat([m.longitude, m.latitude]).addTo(map);
      next[m.key] = { marker: marker, sig: sig };
    });
    Object.keys(markers).forEach(function (k) { markers[k].marker.remove(); });
    markers = next;
  }

  function padOf(p) { return { top: p.top || 0, right: p.right || 0, bottom: p.bottom || 0, left: p.left || 0 }; }

  function handle(cmd) {
    if (!map) { pending.push(cmd); return; }
    if (cmd.type === 'markers') setMarkers(cmd.markers || []);
    else if (cmd.type === 'padding') {
      var pad = padOf(cmd.padding);
      map.setPadding(pad);
      var corner = document.querySelector('.maplibregl-ctrl-top-right');
      if (corner) corner.style.top = pad.top + 'px';
      document.getElementById('fade').style.height = pad.top ? (pad.top + 24) + 'px' : '0';
    }
    else if (cmd.type === 'flyTo') {
      var opts = { center: [cmd.center.longitude, cmd.center.latitude], zoom: zoomFor(cmd.delta) };
      if (cmd.animate) map.flyTo(Object.assign(opts, { duration: 600 })); else map.jumpTo(opts);
    } else if (cmd.type === 'fit' && cmd.points && cmd.points.length) {
      var b = new maplibregl.LngLatBounds();
      cmd.points.forEach(function (pt) { b.extend([pt.longitude, pt.latitude]); });
      map.fitBounds(b, { padding: padOf(cmd.padding), maxZoom: 16, duration: cmd.animate ? 600 : 0 });
    }
  }
  window.pgReceive = function (cmd) { try { handle(cmd); } catch (e) { post({ type: 'error', message: String(e && e.message) }); } };

  function region() {
    var b = map.getBounds(); var c = map.getCenter();
    post({ type: 'region', center: { latitude: c.lat, longitude: c.lng },
      latitudeDelta: Math.abs(b.getNorth() - b.getSouth()), longitudeDelta: Math.abs(b.getEast() - b.getWest()) });
  }

  fetch(CONFIG.styleUrl).then(function (r) { if (!r.ok) throw new Error('map style ' + r.status); return r.json(); }).then(function (style) {
    map = new maplibregl.Map({
      container: 'map', style: recolor(style), center: [START.lng, START.lat], zoom: zoomFor(START.delta),
      interactive: CONFIG.interactive, dragRotate: false, pitchWithRotate: false, touchPitch: false,
      attributionControl: false,
    });
    // The map credit sits top-right, just under whatever the app floats over the map, so it's never hidden.
    map.addControl(new maplibregl.AttributionControl({ compact: false }), 'top-right');
    map.touchZoomRotate.disableRotation();
    // The map asks for each place icon the first time it needs one.
    map.on('styleimagemissing', function (e) { addIcon(e.id); });
    map.on('moveend', region);
    map.on('click', function (e) {
      var t = e.originalEvent && e.originalEvent.target;
      if (t && t.closest && t.closest('.pg-marker')) return;
      post({ type: 'mapPress' });
    });
    map.once('load', function () {
      var queued = pending; pending = [];
      queued.forEach(handle);
      region();
    });
    post({ type: 'ready' });
  }).catch(function (e) { post({ type: 'error', message: 'map style did not load' }); });
})();
</script>
</body>
</html>`;
}
