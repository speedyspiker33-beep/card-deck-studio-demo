/* Card Deck Production Export Engine
 * Exports:
 *  - 300 PPI PNG sheets with real pHYs DPI metadata (A4 or 12×18" press sheets)
 *  - Matching Front & Back card imposition with crop/trim marks (Poker 2.5 × 3.5 in)
 *  - Tuck Box flat Die-Line net PNG (Cut Lines #ff0066 + Crease/Fold Lines #00a8e8)
 *  - Full Production ZIP bundle
 */
import { CARD_IN_W, CARD_IN_H } from './deck-data.js?v=3';

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = (n & 1) ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});

function crc32(bytes) {
  let c = 0xffffffff;
  for (const x of bytes) c = CRC_TABLE[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export async function pngWithDpi(blob, dpi = 300) {
  const b = new Uint8Array(await blob.arrayBuffer());
  const parts = [b.slice(0, 8)];
  const d = new DataView(b.buffer);
  const p = new Uint8Array(21);
  const v = new DataView(p.buffer);
  v.setUint32(0, 9);
  p.set([112, 72, 89, 115], 4); // pHYs
  const ppm = Math.round(dpi / 0.0254);
  v.setUint32(8, ppm);
  v.setUint32(12, ppm);
  p[16] = 1;
  v.setUint32(17, crc32(p.subarray(4, 17)));
  for (let i = 8; i < b.length;) {
    const n = d.getUint32(i);
    const end = i + n + 12;
    const type = String.fromCharCode(...b.subarray(i + 4, i + 8));
    if (end > b.length) break;
    if (type !== 'pHYs') parts.push(b.slice(i, end));
    if (type === 'IHDR') parts.push(p);
    i = end;
  }
  return new Blob(parts, { type: 'image/png' });
}

export function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  const u = URL.createObjectURL(blob);
  a.href = u;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}

export async function zipAndDownload(files, zipName) {
  const chunks = [];
  const central = [];
  let offset = 0;
  let centSize = 0;
  for (const f of files) {
    const b = f.data instanceof Blob
      ? new Uint8Array(await f.data.arrayBuffer())
      : typeof f.data === 'string'
        ? new TextEncoder().encode(f.data)
        : f.data;
    const n = new TextEncoder().encode(f.name);
    const crc = crc32(b);
    const h = new Uint8Array(30 + n.length);
    const v = new DataView(h.buffer);
    v.setUint32(0, 0x04034b50, true);
    v.setUint16(4, 20, true);
    v.setUint16(6, 0x800, true);
    v.setUint32(14, crc, true);
    v.setUint32(18, b.length, true);
    v.setUint32(22, b.length, true);
    v.setUint16(26, n.length, true);
    h.set(n, 30);
    chunks.push(h, b);

    const c = new Uint8Array(46 + n.length);
    const d = new DataView(c.buffer);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    d.setUint16(6, 20, true);
    d.setUint16(8, 0x800, true);
    d.setUint32(16, crc, true);
    d.setUint32(20, b.length, true);
    d.setUint32(24, b.length, true);
    d.setUint16(28, n.length, true);
    d.setUint32(42, offset, true);
    c.set(n, 46);
    central.push(c);
    centSize += c.length;
    offset += h.length + b.length;
  }
  const e = new Uint8Array(22);
  const d = new DataView(e.buffer);
  d.setUint32(0, 0x06054b50, true);
  d.setUint16(8, files.length, true);
  d.setUint16(10, files.length, true);
  d.setUint32(12, centSize, true);
  d.setUint32(16, offset, true);
  downloadBlob(new Blob([...chunks, ...central, e], { type: 'application/zip' }), zipName);
}

export const PRINT_SHEETS = {
  s12x18: { id: 's12x18', name: '12 × 18″ Press Sheet', w: 12.0, h: 18.0, cols: 4, rows: 4, gap: 0.25 },
  a4:     { id: 'a4',     name: 'A4 Sheet (8.27 × 11.69″)', w: 8.27, h: 11.69, cols: 3, rows: 3, gap: 0.14 },
};

/**
 * Renders one imposed sheet (either 'front' or 'back' — backs mirror column order for exact duplex print registration!)
 */
export function renderDeckSheet(cards, sheetId, pageIdx, side, dpi, renderCardFn, { cropMarks = true } = {}) {
  const spec = PRINT_SHEETS[sheetId] || PRINT_SHEETS.s12x18;
  const perPage = spec.cols * spec.rows;
  const pageCards = cards.slice(pageIdx * perPage, (pageIdx + 1) * perPage);

  const cv = document.createElement('canvas');
  cv.width = Math.round(spec.w * dpi);
  cv.height = Math.round(spec.h * dpi);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cv.width, cv.height);

  const cw = CARD_IN_W * dpi;
  const ch = CARD_IN_H * dpi;
  const gap = spec.gap * dpi;
  const gridW = spec.cols * cw + (spec.cols - 1) * gap;
  const gridH = spec.rows * ch + (spec.rows - 1) * gap;
  const ox = (cv.width - gridW) / 2;
  const oy = (cv.height - gridH) / 2;

  pageCards.forEach((card, i) => {
    const r = Math.floor(i / spec.cols);
    const rawCol = i % spec.cols;
    // Flip column index on the back side so double-sided printing lines up edge-to-edge!
    const c = side === 'back' ? (spec.cols - 1 - rawCol) : rawCol;
    const x = ox + c * (cw + gap);
    const y = oy + r * (ch + gap);

    const cardCv = renderCardFn(card, side, Math.round(cw), Math.round(ch));
    ctx.drawImage(cardCv, x, y, cw, ch);

    if (cropMarks) {
      const m = dpi * 0.08;
      const o = dpi * 0.03;
      ctx.strokeStyle = 'rgba(20, 20, 28, 0.55)';
      ctx.lineWidth = Math.max(1, dpi * 0.006);
      ctx.beginPath();
      // Top-left
      ctx.moveTo(x - o - m, y); ctx.lineTo(x - o, y);
      ctx.moveTo(x, y - o - m); ctx.lineTo(x, y - o);
      // Top-right
      ctx.moveTo(x + cw + o, y); ctx.lineTo(x + cw + o + m, y);
      ctx.moveTo(x + cw, y - o - m); ctx.lineTo(x + cw, y - o);
      // Bottom-left
      ctx.moveTo(x - o - m, y + ch); ctx.lineTo(x - o, y + ch);
      ctx.moveTo(x, y + ch + o); ctx.lineTo(x, y + ch + o + m);
      // Bottom-right
      ctx.moveTo(x + cw + o, y + ch); ctx.lineTo(x + cw + o + m, y + ch);
      ctx.moveTo(x + cw, y + ch + o); ctx.lineTo(x + cw, y + ch + o + m);
      ctx.stroke();
    }
  });

  // Footer sheet registration label
  const fs = Math.max(10, Math.round(dpi * 0.12));
  ctx.fillStyle = '#5f5b66';
  ctx.font = `700 ${fs}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(
    `CITY GIFT CARD STUDIO · ${side.toUpperCase()} SHEET ${pageIdx + 1} · ${spec.name} · ${dpi} PPI`,
    cv.width / 2,
    cv.height - Math.max(10, dpi * 0.18)
  );
  return cv;
}
