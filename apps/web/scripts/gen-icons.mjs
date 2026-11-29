// Gera os ícones provisórios do PWA (sem dependências): node scripts/gen-icons.mjs
// Desenho: fundo rosa, "folha de calendário" branca com topo marrom e marcadores rosa.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.resolve(here, '../public');

const PINK = [214, 69, 122];
const BROWN = [107, 68, 48];
const WHITE = [255, 255, 255];
const SOFT = [251, 230, 238];

function crc32(buf) {
  let c;
  const table = crc32.table ??= Array.from({ length: 256 }, (_, n) => {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(size, pixel) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b] = pixel(x + 0.5, y + 0.5);
      const i = y * (size * 3 + 1) + 1 + x * 3;
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function inRoundRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

/** scale: tamanho do desenho em relação ao ícone (maskable usa área segura menor). */
function icon(size, scale) {
  const s = size;
  const pad = (s * (1 - scale)) / 2;
  const u = (s - 2 * pad) / 100; // unidade em "pontos" de 0..100
  const X = (v) => pad + v * u;
  return png(size, (x, y) => {
    // folha do calendário
    const card = inRoundRect(x, y, X(18), X(22), X(82), X(84), 9 * u);
    if (card) {
      if (y < X(40)) return BROWN; // topo
      const dots = [
        [32, 54], [50, 54], [68, 54],
        [32, 71], [50, 71],
      ];
      for (const [cx, cy] of dots) {
        if ((x - X(cx)) ** 2 + (y - X(cy)) ** 2 <= (6 * u) ** 2) return cx === 68 && cy === 54 ? PINK : SOFT;
      }
      return WHITE;
    }
    // argolas
    for (const cx of [36, 64]) {
      if (inRoundRect(x, y, X(cx - 3.5), X(14), X(cx + 3.5), X(30), 3.5 * u)) return WHITE;
    }
    return PINK;
  });
}

fs.mkdirSync(path.join(pub, 'icons'), { recursive: true });
fs.writeFileSync(path.join(pub, 'icons/icon-192.png'), icon(192, 0.86));
fs.writeFileSync(path.join(pub, 'icons/icon-512.png'), icon(512, 0.86));
fs.writeFileSync(path.join(pub, 'icons/icon-maskable-512.png'), icon(512, 0.66));
fs.writeFileSync(path.join(pub, 'apple-touch-icon.png'), icon(180, 0.8));
fs.writeFileSync(path.join(pub, 'favicon.ico'), icon(48, 0.9)); // PNG dentro de .ico é aceito pelos navegadores
console.log('Ícones gerados em apps/web/public');
