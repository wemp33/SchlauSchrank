// SchlauSchrank — PWA icon generator. The mark is the letter "S" drawn as
// pure geometry: two 270° arcs on a shared vertical axis, stretched 1.3× on
// the x axis so the stroke picks up a little typographic stress. Black on
// white, no font file, no bitmap source — every size renders exactly.
//   node tools/gen-icons.mjs      (run from the SchlauSchrank/ directory)
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(process.cwd(), 'icons');

/* ---------- minimal PNG encoder ---------- */
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(width, height, rgba) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter: none
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // truecolour + alpha
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ---------- geometry of the letter "S" ----------
   Normalised 0..1 inside the glyph box. Upper bowl: 270° of a circle centred
   at (.5,.32); lower bowl: 270° of a circle centred at (.5,.70), turning the
   other way. Round caps close the two terminals. SX stretches the whole thing
   horizontally, which also thickens the horizontal parts of the stroke — the
   stress a drawn S is supposed to have.                                      */
const CX = 0.50;
const CY1 = 0.32, CY2 = 0.70;   // bowl centres
const R = 0.19;                 // bowl radius (centre-line)
const HW = 0.06;                // half stroke width
const SX = 1.30;                // horizontal stretch

function inGlyph(x, y) {
  const gx = CX + (x - CX) / SX;   // undo the stretch, then test as circles

  // upper bowl: everything except the bottom-right quadrant
  const ux = gx - CX, uy = y - CY1;
  if (!(ux > 0 && uy > 0) && Math.abs(Math.hypot(ux, uy) - R) <= HW) return true;

  // lower bowl: everything except the top-left quadrant
  const lx = gx - CX, ly = y - CY2;
  if (!(lx < 0 && ly < 0) && Math.abs(Math.hypot(lx, ly) - R) <= HW) return true;

  // round caps on the two terminals
  if (Math.hypot(gx - (CX + R), y - CY1) <= HW) return true;
  if (Math.hypot(gx - (CX - R), y - CY2) <= HW) return true;

  return false;
}

/* ---------- colours: white ground, black mark ---------- */
const WHITE = [0xff, 0xff, 0xff];
const BLACK = [0x0a, 0x0a, 0x0a];

function renderIcon(size, { padding = 0.13, radius = null, invert = false } = {}) {
  const SS = 4; // supersampling
  const buf = Buffer.alloc(size * size * 4);
  const inner = 1 - 2 * padding;
  const ground = invert ? BLACK : WHITE;
  const mark = invert ? WHITE : BLACK;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const fx = (x + (sx + 0.5) / SS) / size;
          const fy = (y + (sy + 0.5) / SS) / size;

          let bgA = 1;
          if (radius !== null) {
            const cx = Math.min(Math.max(fx, radius), 1 - radius);
            const cy = Math.min(Math.max(fy, radius), 1 - radius);
            bgA = Math.hypot(fx - cx, fy - cy) <= radius ? 1 : 0;
          }

          const lx = (fx - padding) / inner;
          const ly = (fy - padding) / inner;
          const on = lx >= 0 && lx <= 1 && ly >= 0 && ly <= 1 && inGlyph(lx, ly);

          const px = on ? mark : ground;
          r += px[0] * bgA; g += px[1] * bgA; b += px[2] * bgA; a += 255 * bgA;
        }
      }
      const n = SS * SS;
      const i = (y * size + x) * 4;
      buf[i] = Math.round(r / n);
      buf[i + 1] = Math.round(g / n);
      buf[i + 2] = Math.round(b / n);
      buf[i + 3] = Math.round(a / n);
    }
  }
  return encodePNG(size, size, buf);
}

fs.mkdirSync(OUT, { recursive: true });

const targets = [
  ['icon-180.png', 180, { padding: 0.16 }],          // apple-touch-icon (iOS rounds it itself)
  ['icon-192.png', 192, { padding: 0.16 }],
  ['icon-512.png', 512, { padding: 0.16 }],
  ['icon-maskable-512.png', 512, { padding: 0.26 }], // safe zone for Android masks
  ['favicon-64.png', 64, { padding: 0.14, radius: 0.22 }],
];

for (const [name, size, opts] of targets) {
  fs.writeFileSync(path.join(OUT, name), renderIcon(size, opts));
  console.log('ok:', name, size + 'x' + size);
}

/* ---------- vector version (same numbers, ×100) ---------- */
const p = (v) => +(v * 100).toFixed(2);
const D = `M${p(CX + R)} ${p(CY1)} A${p(R)} ${p(R)} 0 1 0 ${p(CX)} ${p(CY1 + R)} A${p(R)} ${p(R)} 0 1 1 ${p(CX - R)} ${p(CY2)}`;
const G = `<g transform="translate(${p(CX)} 0) scale(${SX} 1) translate(-${p(CX)} 0)"><path d="${D}" fill="none" stroke="#0A0A0A" stroke-width="${p(HW * 2)}" stroke-linecap="round"/></g>`;

fs.writeFileSync(path.join(OUT, 'favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="22" fill="#FFFFFF"/>
  ${G}
</svg>
`);
console.log('ok: favicon.svg');
console.log('\nlogo markup (paste into index.html):\n' + G);
