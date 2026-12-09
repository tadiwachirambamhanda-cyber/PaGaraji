// Draws the splash logo, app icons and favicon from one design, so they always match.
// Run: node --experimental-strip-types scripts/make-brand-images.mts
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';

const FONT = 'node_modules/@expo-google-fonts/archivo-black/400Regular/ArchivoBlack_400Regular.ttf';
const ORANGE = '#FF6A00';
const CHARCOAL = '#211D18';
const WHITE = '#FFFFFF';
// The same wrench as components/icons.tsx, drawn in a 24×24 box.
const WRENCH = 'M14.7 6.3a4 4 0 0 0-5.4 5.4l-6.6 6.6a1.5 1.5 0 0 0 2.1 2.1l6.6-6.6a4 4 0 0 0 5.4-5.4l-2.7 2.7-2-2 2.6-2.8z';

const fontOptions = { fontFiles: [FONT], loadSystemFonts: false, defaultFontFamily: 'Archivo Black' };

function render(svg: string, width: number): Buffer {
  return new Resvg(svg, { font: fontOptions, fitTo: { mode: 'width', value: width } }).render().asPng();
}

// PNG checksum (CRC-32), needed to write a PNG by hand.
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes: Buffer): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** Renders without a transparency channel at all: the App Store rejects icons that have one. */
function renderOpaque(svg: string, width: number): Buffer {
  const image = new Resvg(svg, { font: fontOptions, fitTo: { mode: 'width', value: width } }).render();
  const { width: w, height: h, pixels } = image;
  const rows = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    rows[y * (1 + w * 3)] = 0; // no row filter
    for (let x = 0; x < w; x++) {
      const from = (y * w + x) * 4;
      const to = y * (1 + w * 3) + 1 + x * 3;
      rows[to] = pixels[from];
      rows[to + 1] = pixels[from + 1];
      rows[to + 2] = pixels[from + 2];
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(w, 0);
  header.writeUInt32BE(h, 4);
  header[8] = 8; // bits per channel
  header[9] = 2; // colour type 2: RGB, no alpha
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Width and height of a word at a font size, measured by drawing it. */
function measure(text: string, size: number): { width: number; height: number; x: number; y: number } {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="4000" height="1000"><text x="0" y="${size}" font-family="Archivo Black" font-size="${size}">${text}</text></svg>`;
  const box = new Resvg(svg, { font: fontOptions }).getBBox();
  if (!box) throw new Error(`Could not measure "${text}": is the font at ${FONT}?`);
  return box;
}

function wrench(x: number, y: number, size: number, color: string): string {
  const scale = size / 24;
  return `<g transform="translate(${x} ${y}) rotate(-12 ${size / 2} ${size / 2}) scale(${scale})"><path d="${WRENCH}" fill="${color}" stroke="${color}" stroke-width="1.2" stroke-linejoin="round"/></g>`;
}

/** "Pa" with the wrench at its top right, centred in a square. */
function paMark(canvas: number, fontSize: number, letters: string, tool: string, background?: string): string {
  const pa = measure('Pa', fontSize);
  const toolSize = fontSize * 0.4;
  const groupWidth = pa.width + toolSize * 0.7;
  const left = (canvas - groupWidth) / 2 - pa.x;
  const baseline = (canvas - pa.height) / 2 + (fontSize - pa.y);
  const toolX = left + pa.x + pa.width - toolSize * 0.25;
  const toolY = baseline - pa.height - toolSize * 0.35;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas}" height="${canvas}" viewBox="0 0 ${canvas} ${canvas}">
${background ? `<rect width="${canvas}" height="${canvas}" fill="${background}"/>` : ''}
<text x="${left}" y="${baseline}" font-family="Archivo Black" font-size="${fontSize}" letter-spacing="${-fontSize * 0.02}" fill="${letters}">Pa</text>
${wrench(toolX, toolY, toolSize, tool)}
</svg>`;
}

/** The full wordmark on a see-through background: orange "Pa", wrench, white "Garaji". */
function wordmark(): string {
  const size = 260;
  const pa = measure('Pa', size);
  const garaji = measure('Garaji', size);
  const toolSize = size * 0.32;
  const gap = toolSize * 0.55;
  const padX = 40;
  const width = Math.ceil(padX * 2 + pa.width + gap + garaji.width);
  const height = 374;
  // Centre on "Garaji": it has both the tallest capital and the "j" below the line.
  const baseline = (height - garaji.height) / 2 + (size - garaji.y);
  const paX = padX - pa.x;
  const garajiX = padX + pa.width + gap - garaji.x;
  const toolX = padX + pa.width + gap / 2 - toolSize / 2;
  const toolY = baseline - (size - pa.y) - toolSize * 0.1;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<text x="${paX}" y="${baseline}" font-family="Archivo Black" font-size="${size}" letter-spacing="${-size * 0.02}" fill="${ORANGE}">Pa</text>
${wrench(toolX, toolY, toolSize, ORANGE)}
<text x="${garajiX}" y="${baseline}" font-family="Archivo Black" font-size="${size}" letter-spacing="${-size * 0.02}" fill="${WHITE}">Garaji</text>
</svg>`;
}

const OUT = 'assets/images';
const files: Record<string, Buffer> = {
  // Splash: sits on the charcoal splash background set in app.json.
  'splash-icon-v3.png': render(wordmark(), 1240),
  // iPhone icon: solid background, no see-through pixels (the App Store requires it).
  'icon-v3.png': renderOpaque(paMark(1024, 520, ORANGE, ORANGE, CHARCOAL), 1024),
  // Android: the logo kept inside the middle two-thirds, which every icon mask shows.
  'android-icon-foreground-v3.png': render(paMark(1024, 330, ORANGE, ORANGE), 1024),
  'android-icon-monochrome-v3.png': render(paMark(1024, 330, WHITE, WHITE), 1024),
  // Browser tab icon.
  'favicon-v3.png': render(paMark(256, 140, ORANGE, ORANGE, CHARCOAL), 256),
};
for (const [name, png] of Object.entries(files)) {
  writeFileSync(`${OUT}/${name}`, png);
  console.log(`wrote ${OUT}/${name} (${png.length} bytes)`);
}
