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
  water: string;
  roadMinor: string;
  roadMajor: string;
  roadMotorway: string;
  roadCasing: string;
  rail: string;
  boundary: string;
  label: string;
  labelHalo: string;
};

export const LIGHT_MAP: MapPalette = {
  land: '#ECEDEA',
  residential: '#E6E8E3',
  building: '#DEE0DB',
  park: '#D9E3D4',
  water: '#CBD5D8',
  roadMinor: '#FFFFFF',
  roadMajor: '#FFFFFF',
  roadMotorway: '#F7F7F5',
  roadCasing: '#D6D8D3',
  rail: '#D6D8D3',
  boundary: '#B9BCB5',
  label: '#5A5C57',
  labelHalo: '#ECEDEA',
};

export const DARK_MAP: MapPalette = {
  land: '#1B1D1A',
  residential: '#1F211E',
  building: '#262824',
  park: '#1F2A20',
  water: '#151B1E',
  roadMinor: '#2A2D27',
  roadMajor: '#34372F',
  roadMotorway: '#3D4038',
  roadCasing: '#141513',
  rail: '#2A2D27',
  boundary: '#4A4D45',
  label: '#ABAEA7',
  labelHalo: '#1B1D1A',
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
  .maplibregl-ctrl-attrib { font-size: 10px; }
  /* Dark map: dark tags would vanish, so they turn light with dark text. Orange stays orange. */
  .pg-dark .pg-tag:not(.pg-accent) .pg-pill, .pg-dark .pg-tag:not(.pg-accent) .pg-point,
  .pg-dark .pg-cluster:not(.pg-accent) { background: #F1F2F0; color: #211D18; }
  .pg-dark .pg-dot-mark { border-color: #20221F; }
  .pg-dark .maplibregl-ctrl-attrib, .pg-dark .maplibregl-ctrl-attrib-button { background-color: rgba(32,34,31,.9); color: #ABAEA7; }
  .pg-dark .maplibregl-ctrl-attrib a { color: #ABAEA7; }
</style>
</head>
<body class="${dark ? 'pg-dark' : 'pg-light'}">
<div id="map" role="application" aria-label="Map"></div>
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
      else if (l.type === 'fill' && /park|wood|landcover/.test(id)) l.paint['fill-color'] = c.park;
      else if (l.type === 'fill' && /residential|landuse/.test(id)) l.paint['fill-color'] = c.residential;
      else if (l.type === 'fill' && /building/.test(id)) { l.paint['fill-color'] = c.building; l.paint['fill-outline-color'] = c.building; }
      else if (l.type === 'fill') l.paint['fill-color'] = c.land;
      else if (l.type === 'line' && /waterway/.test(id)) l.paint['line-color'] = c.water;
      else if (l.type === 'line' && /boundary/.test(id)) l.paint['line-color'] = c.boundary;
      else if (l.type === 'line' && /rail/.test(id)) l.paint['line-color'] = c.rail;
      else if (l.type === 'line' && /casing/.test(id)) l.paint['line-color'] = c.roadCasing;
      else if (l.type === 'line' && /motorway/.test(id)) l.paint['line-color'] = c.roadMotorway;
      else if (l.type === 'line' && /major/.test(id)) l.paint['line-color'] = c.roadMajor;
      else if (l.type === 'line') l.paint['line-color'] = c.roadMinor;
      else if (l.type === 'symbol') {
        l.paint['text-color'] = c.label; l.paint['text-halo-color'] = c.labelHalo; l.paint['text-halo-width'] = 1.2;
      }
    });
    return style;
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

  fetch(CONFIG.styleUrl).then(function (r) { return r.json(); }).then(function (style) {
    map = new maplibregl.Map({
      container: 'map', style: recolor(style), center: [START.lng, START.lat], zoom: zoomFor(START.delta),
      interactive: CONFIG.interactive, dragRotate: false, pitchWithRotate: false, touchPitch: false,
      attributionControl: false,
    });
    // The map credit sits top-right, just under whatever the app floats over the map, so it's never hidden.
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'top-right');
    map.touchZoomRotate.disableRotation();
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
