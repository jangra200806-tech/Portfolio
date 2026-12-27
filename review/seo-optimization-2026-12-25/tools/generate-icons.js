#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const outDir = path.join(ROOT, 'assets', 'images', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function encodePng(size, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

function insideRoundRect(x, y, w, h, r) {
  const nx = Math.max(r - x, 0, x - (w - r));
  const ny = Math.max(r - y, 0, y - (h - r));
  if (nx === 0 || ny === 0) return x >= 0 && y >= 0 && x <= w && y <= h;
  return nx * nx + ny * ny <= r * r;
}

function inPolygon(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    const hit = (yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

function makeIcon(size) {
  const scale = 4;
  const big = size * scale;
  const out = Buffer.alloc(size * size * 4);
  const radius = size * 0.22;
  // Normalized N geometry in 0..1 coordinates.
  const leftBar = [[0.27, 0.25], [0.38, 0.25], [0.38, 0.75], [0.27, 0.75]];
  const rightBar = [[0.62, 0.25], [0.73, 0.25], [0.73, 0.75], [0.62, 0.75]];
  const diagonal = [[0.30, 0.25], [0.42, 0.25], [0.70, 0.75], [0.58, 0.75]];
  const shapes = [leftBar, rightBar, diagonal];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) {
          const px = x * scale + sx + 0.5;
          const py = y * scale + sy + 0.5;
          if (!insideRoundRect(px, py, big, big, radius * scale)) continue;
          const nx = px / big, ny = py / big;
          const isN = shapes.some(poly => inPolygon(nx, ny, poly));
          if (isN) { r += 255; g += 255; b += 255; a += 255; }
          else { r += 139; g += 124; b += 246; a += 255; }
        }
      }
      const total = scale * scale;
      const o = (y * size + x) * 4;
      out[o] = Math.round(r / total);
      out[o + 1] = Math.round(g / total);
      out[o + 2] = Math.round(b / total);
      out[o + 3] = Math.round(a / total);
    }
  }
  return encodePng(size, out);
}

const files = [
  ['icon-512.png', 512],
  ['icon-192.png', 192],
  ['apple-touch-icon.png', 180]
];
for (const [name, size] of files) {
  const png = makeIcon(size);
  fs.writeFileSync(path.join(outDir, name), png);
  console.log('wrote', name, png.length, 'bytes');
}

const icoPng = makeIcon(48);
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header[6] = 48;
header[7] = 48;
header[8] = 0;
header[9] = 0;
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(icoPng.length, 14);
header.writeUInt32LE(22, 18);
fs.writeFileSync(path.join(ROOT, 'favicon.ico'), Buffer.concat([header, icoPng]));
console.log('wrote favicon.ico', header.length + icoPng.length, 'bytes');
