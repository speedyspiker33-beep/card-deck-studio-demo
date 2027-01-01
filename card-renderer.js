/* Crisp Procedural Playing Card + Tuck Box Canvas2D Renderer
 * Renders:
 *  - 6 ornate Card Back templates + optional custom photo (single / suit / all) + frame shapes + text
 *  - 5 Card Front layout/suit styles + illustrated A / K / Q / J / Joker court artwork + center photo window
 *  - Tuck Box panel artwork (front, back, left/right spines, top lid, bottom) + printable flat Die-Line net
 *  - Subtle Linen Air-Cushion finish overlay
 */
import { FRONT_STYLES, COLOR_PALETTES, PIP_LAYOUTS } from './deck-data.js?v=1';

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function getPalette(id) {
  return COLOR_PALETTES.find(p => p.id === id) || COLOR_PALETTES[0];
}

function getFrontStyle(id) {
  return FRONT_STYLES.find(s => s.id === id) || FRONT_STYLES[0];
}

function drawCoverImage(ctx, img, x, y, w, h, zoom = 1, panX = 0, panY = 0) {
  const ar = img.naturalWidth / Math.max(1, img.naturalHeight);
  const tar = w / Math.max(1, h);
  let dw, dh;
  if (ar > tar) {
    dh = h * zoom;
    dw = dh * ar;
  } else {
    dw = w * zoom;
    dh = dw / ar;
  }
  const dx = x + (w - dw) / 2 + panX * w * 0.45;
  const dy = y + (h - dh) / 2 + panY * h * 0.45;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function applyPhotoFrameClip(ctx, frame, x, y, w, h, rad) {
  ctx.beginPath();
  if (frame === 'circle') {
    const r = Math.min(w, h) * 0.46;
    ctx.arc(x + w / 2, y + h / 2, r, 0, Math.PI * 2);
  } else if (frame === 'oval') {
    ctx.ellipse(x + w / 2, y + h / 2, w * 0.46, h * 0.48, 0, 0, Math.PI * 2);
  } else {
    roundRectPath(ctx, x, y, w, h, frame === 'bleed' ? 0 : rad);
  }
  ctx.clip();
}

// Subtle linen diagonal diamond weave finish
function drawLinenOverlay(ctx, w, h, alpha = 0.045) {
  ctx.save();
  ctx.strokeStyle = `rgba(30,25,38,${alpha})`;
  ctx.lineWidth = Math.max(0.7, w * 0.002);
  const step = Math.max(6, Math.round(w * 0.022));
  ctx.beginPath();
  for (let i = -h; i < w + h; i += step) {
    ctx.moveTo(i, 0); ctx.lineTo(i + h, h);
    ctx.moveTo(i, 0); ctx.lineTo(i - h, h);
  }
  ctx.stroke();
  ctx.restore();
}

// Shared decorative vector pattern painter (reused on Card Backs & Tuck Box!)
export function paintPattern(ctx, template, x, y, w, h, pal) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Rich radial studio gradient base
  const g = ctx.createRadialGradient(x + w * 0.5, y + h * 0.42, w * 0.05, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.78);
  g.addColorStop(0, pal.secondary);
  g.addColorStop(1, pal.primary);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  const cx = x + w / 2;
  const cy = y + h / 2;
  const s = Math.min(w, h);

  if (template === 'mandala' || template === 'crest') {
    // Ornate radial Indian-inspired mandala petals + concentric rings
    ctx.strokeStyle = pal.foil;
    ctx.globalAlpha = 0.35;
    const step = s * 0.095;
    for (let yy = y - step; yy < y + h + step; yy += step) {
      for (let xx = x - step; xx < x + w + step; xx += step) {
        ctx.beginPath();
        ctx.arc(xx, yy, step * 0.38, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // Central mandala medallion
    ctx.save();
    ctx.translate(cx, cy);
    for (let ring = 3; ring >= 1; ring--) {
      const r = s * (ring * 0.14);
      ctx.fillStyle = ring % 2 === 1 ? pal.primary : pal.secondary;
      ctx.strokeStyle = pal.foil;
      ctx.lineWidth = Math.max(1.5, s * 0.008);
      ctx.beginPath();
      const petals = ring === 3 ? 16 : ring === 2 ? 12 : 8;
      for (let i = 0; i <= petals * 2; i++) {
        const a = (i * Math.PI) / petals;
        const rr = i % 2 === 0 ? r : r * 0.76;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = pal.foil;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (template === 'filigree') {
    // Classic diamond casino trellis
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(1, s * 0.006);
    const d = s * 0.11;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    for (let i = -h; i < w + h; i += d) {
      ctx.moveTo(x + i, y); ctx.lineTo(x + i + h, y + h);
      ctx.moveTo(x + i, y); ctx.lineTo(x + i - h, y + h);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Double corner diamonds
    ctx.fillStyle = pal.foil;
    for (const [fx, fy] of [[0.18, 0.16], [0.82, 0.16], [0.18, 0.84], [0.82, 0.84]]) {
      ctx.save();
      ctx.translate(x + w * fx, y + h * fy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-s * 0.045, -s * 0.045, s * 0.09, s * 0.09);
      ctx.restore();
    }
    // Center rosette
    ctx.fillStyle = pal.primary;
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(2, s * 0.012);
    ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.20, s * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.foil;
    ctx.font = `900 ${Math.round(s * 0.20)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✦', cx, cy + s * 0.01);
  } else if (template === 'deco') {
    // Sleek Art Deco sunburst fans
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(1.2, s * 0.008);
    ctx.globalAlpha = 0.65;
    const radStep = s * 0.12;
    for (let row = 0; row < Math.ceil(h / (radStep * 0.9)) + 2; row++) {
      for (let col = 0; col < Math.ceil(w / (radStep * 1.4)) + 2; col++) {
        const ox = x + col * radStep * 1.4 + (row % 2) * radStep * 0.7;
        const oy = y + row * radStep * 0.9;
        for (let k = 1; k <= 3; k++) {
          ctx.beginPath();
          ctx.arc(ox, oy, radStep * 0.22 * k, Math.PI, 0, false);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    // Bold geometric center diamond frame
    ctx.fillStyle = pal.primary;
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(2, s * 0.012);
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.28);
    ctx.lineTo(cx + s * 0.22, cy);
    ctx.lineTo(cx, cy + s * 0.28);
    ctx.lineTo(cx - s * 0.22, cy);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (template === 'geo') {
    // Clean modern chevron stripes
    ctx.fillStyle = pal.foil;
    ctx.globalAlpha = 0.22;
    const band = s * 0.14;
    for (let yy = y - band; yy < y + h + band; yy += band) {
      ctx.beginPath();
      ctx.moveTo(x, yy + band * 0.5);
      ctx.lineTo(cx, yy);
      ctx.lineTo(x + w, yy + band * 0.5);
      ctx.lineTo(x + w, yy + band * 0.78);
      ctx.lineTo(cx, yy + band * 0.28);
      ctx.lineTo(x, yy + band * 0.78);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(2, s * 0.014);
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.19, 0, Math.PI * 2); ctx.stroke();
  } else if (template === 'toystars' || template === 'toy') {
    // Playful City Gift Toy Block stars & dots
    const colors = ['#ff5c7c', '#ffcf5c', '#14b8a6', '#ffffff'];
    for (let i = 0; i < 28; i++) {
      const px = x + ((i * 73) % 100) / 100 * w;
      const py = y + ((i * 41 + 17) % 100) / 100 * h;
      const rr = s * (0.025 + (i % 3) * 0.014);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.85;
      if (i % 2 === 0) {
        ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.font = `900 ${Math.round(rr * 3.1)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('★', px, py);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Ornate inner double frame
  const pad = s * 0.055;
  ctx.strokeStyle = pal.foil;
  ctx.lineWidth = Math.max(1.8, s * 0.012);
  roundRectPath(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, s * 0.04);
  ctx.stroke();

  const pad2 = s * 0.082;
  ctx.lineWidth = Math.max(1, s * 0.005);
  ctx.globalAlpha = 0.72;
  roundRectPath(ctx, x + pad2, y + pad2, w - pad2 * 2, h - pad2 * 2, s * 0.03);
  ctx.stroke();

  ctx.restore();
}

// ---------- ILLUSTRATED COURT EMBLEMS (A, K, Q, J, JOKER) ----------
function drawCourtArtwork(ctx, card, cx, cy, size, mainInk, accentInk) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (card.isAce) {
    // Grand ornate Ace crest
    ctx.strokeStyle = accentInk;
    ctx.lineWidth = Math.max(2, size * 0.028);
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = mainInk;
    ctx.font = `900 ${Math.round(size * 0.96)}px Georgia, serif`;
    ctx.fillText(card.sym, 0, size * 0.04);
    ctx.restore();
    return;
  }

  if (card.isJoker) {
    // Playful jester hat emblem
    ctx.fillStyle = mainInk;
    ctx.beginPath();
    ctx.moveTo(-size * 0.45, size * 0.10);
    ctx.quadraticCurveTo(-size * 0.52, -size * 0.48, -size * 0.16, -size * 0.30);
    ctx.lineTo(0, -size * 0.56);
    ctx.lineTo(size * 0.16, -size * 0.30);
    ctx.quadraticCurveTo(size * 0.52, -size * 0.48, size * 0.45, size * 0.10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accentInk;
    for (const [bx, by] of [[-0.44, -0.36], [0, -0.60], [0.44, -0.36]]) {
      ctx.beginPath(); ctx.arc(bx * size, by * size, size * 0.085, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = accentInk;
    ctx.fillRect(-size * 0.44, size * 0.08, size * 0.88, size * 0.12);
    ctx.fillStyle = mainInk;
    ctx.font = `900 ${Math.round(size * 0.24)}px Georgia, serif`;
    ctx.fillText('JOKER', 0, size * 0.42);
    ctx.restore();
    return;
  }

  // Royal symmetrical double-head inspired crest for K / Q / J
  const drawHalf = (flip) => {
    ctx.save();
    if (flip) ctx.rotate(Math.PI);
    // Decorative banner box
    ctx.fillStyle = mainInk;
    ctx.globalAlpha = 0.07;
    roundRectPath(ctx, -size * 0.56, -size * 0.72, size * 1.12, size * 0.68, size * 0.08);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (card.rank === 'K') {
      // Classic 5-point royal crown
      ctx.fillStyle = accentInk;
      ctx.strokeStyle = mainInk;
      ctx.lineWidth = Math.max(1.5, size * 0.02);
      ctx.beginPath();
      ctx.moveTo(-size * 0.38, -size * 0.22);
      ctx.lineTo(-size * 0.44, -size * 0.54);
      ctx.lineTo(-size * 0.18, -size * 0.38);
      ctx.lineTo(0, -size * 0.64);
      ctx.lineTo(size * 0.18, -size * 0.38);
      ctx.lineTo(size * 0.44, -size * 0.54);
      ctx.lineTo(size * 0.38, -size * 0.22);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = mainInk;
      ctx.font = `900 ${Math.round(size * 0.32)}px Georgia, serif`;
      ctx.fillText(card.sym, 0, -size * 0.35);
    } else if (card.rank === 'Q') {
      // Elegant curved tiara + jewel
      ctx.fillStyle = accentInk;
      ctx.strokeStyle = mainInk;
      ctx.lineWidth = Math.max(1.5, size * 0.02);
      ctx.beginPath();
      ctx.moveTo(-size * 0.36, -size * 0.22);
      ctx.quadraticCurveTo(-size * 0.28, -size * 0.58, 0, -size * 0.60);
      ctx.quadraticCurveTo(size * 0.28, -size * 0.58, size * 0.36, -size * 0.22);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = mainInk;
      ctx.beginPath(); ctx.arc(0, -size * 0.62, size * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.font = `900 ${Math.round(size * 0.30)}px Georgia, serif`;
      ctx.fillText(card.sym, 0, -size * 0.34);
    } else {
      // Jack plumed cap / herald shield
      ctx.fillStyle = mainInk;
      ctx.strokeStyle = accentInk;
      ctx.lineWidth = Math.max(1.8, size * 0.024);
      ctx.beginPath();
      ctx.moveTo(-size * 0.32, -size * 0.58);
      ctx.lineTo(size * 0.32, -size * 0.58);
      ctx.lineTo(size * 0.28, -size * 0.30);
      ctx.lineTo(0, -size * 0.14);
      ctx.lineTo(-size * 0.28, -size * 0.30);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = `900 ${Math.round(size * 0.28)}px Georgia, serif`;
      ctx.fillText(card.sym, 0, -size * 0.38);
    }
    ctx.restore();
  };

  drawHalf(false);
  drawHalf(true);

  // Center gold divider & bold rank emblem
  ctx.strokeStyle = accentInk;
  ctx.lineWidth = Math.max(1.8, size * 0.022);
  ctx.beginPath();
  ctx.moveTo(-size * 0.58, 0); ctx.lineTo(size * 0.58, 0);
  ctx.stroke();

  ctx.fillStyle = mainInk;
  ctx.beginPath(); ctx.arc(0, 0, size * 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${Math.round(size * 0.17)}px Georgia, serif`;
  ctx.fillText(card.rank, 0, size * 0.01);
  ctx.restore();
}

// ---------- RENDER CARD BACK ----------
export function renderCardBack(card, state, w, h) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  const pal = getPalette(state.back.palette);
  const border = state.back.whiteBorder ? Math.round(w * 0.055) : 0;

  // Rounded outer card body
  ctx.fillStyle = state.back.whiteBorder ? '#ffffff' : pal.primary;
  roundRectPath(ctx, 0, 0, w, h, w * 0.055);
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, 0, 0, w, h, w * 0.055);
  ctx.clip();

  const ix = border;
  const iy = border;
  const iw = w - border * 2;
  const ih = h - border * 2;

  paintPattern(ctx, state.back.template, ix, iy, iw, ih, pal);

  // Resolve back photo: per-card override > per-suit override > global shared photo!
  const photo = state.backPhotos.byCard[card.id]
    || state.backPhotos.bySuit[card.suit]
    || state.backPhotos.all
    || null;

  if (photo) {
    const frame = state.back.photoFrame;
    const fx = frame === 'bleed' ? ix : ix + iw * 0.10;
    const fy = frame === 'bleed' ? iy : iy + ih * 0.12;
    const fw = frame === 'bleed' ? iw : iw * 0.80;
    const fh = frame === 'bleed' ? ih : ih * 0.76;

    ctx.save();
    applyPhotoFrameClip(ctx, frame, fx, fy, fw, fh, w * 0.05);
    drawCoverImage(ctx, photo, fx, fy, fw, fh, state.back.photoZoom, state.back.panX, state.back.panY);
    ctx.restore();

    if (frame !== 'bleed') {
      ctx.save();
      ctx.strokeStyle = pal.foil;
      ctx.lineWidth = Math.max(2, w * 0.016);
      if (frame === 'circle') {
        ctx.beginPath(); ctx.arc(fx + fw / 2, fy + fh / 2, Math.min(fw, fh) * 0.46, 0, Math.PI * 2); ctx.stroke();
      } else if (frame === 'oval') {
        ctx.beginPath(); ctx.ellipse(fx + fw / 2, fy + fh / 2, fw * 0.46, fh * 0.48, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        roundRectPath(ctx, fx, fy, fw, fh, w * 0.05); ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Optional custom back monogram / text banner
  if (state.back.text && state.back.text.trim()) {
    const txt = state.back.text.trim().toUpperCase();
    ctx.save();
    const by = photo ? h * 0.86 : h * 0.5;
    const bh = h * 0.085;
    ctx.fillStyle = pal.primary;
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(1.5, w * 0.008);
    roundRectPath(ctx, w * 0.14, by - bh / 2, w * 0.72, bh, bh / 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.text;
    ctx.font = `800 ${Math.round(w * 0.072)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, w / 2, by + 1, w * 0.64);
    ctx.restore();
  }

  if (state.finish === 'linen') drawLinenOverlay(ctx, w, h, 0.045);
  ctx.restore();
  return cv;
}

// ---------- RENDER CARD FRONT ----------
export function renderCardFront(card, state, w, h) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  const style = getFrontStyle(state.front.style);
  const ink = card.color === 'red' ? style.inkRed : style.inkDark;

  // Rounded card paper base
  ctx.fillStyle = style.paper;
  roundRectPath(ctx, 0, 0, w, h, w * 0.055);
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, 0, 0, w, h, w * 0.055);
  ctx.clip();

  // Inner card border box (keeps corner indices crisp!)
  const mx = w * 0.165;
  const my = h * 0.115;
  const mw = w - mx * 2;
  const mh = h - my * 2;

  ctx.strokeStyle = style.frame;
  ctx.lineWidth = Math.max(1.4, w * 0.007);
  roundRectPath(ctx, mx, my, mw, mh, w * 0.032);
  ctx.stroke();

  // Corner Index painter (Top-Left + Rotated Bottom-Right)
  const drawCorner = (rotated) => {
    ctx.save();
    if (rotated) {
      ctx.translate(w, h);
      ctx.rotate(Math.PI);
    }
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const cx = w * 0.088;
    if (card.isJoker) {
      ctx.font = `900 ${Math.round(w * 0.064)}px ${style.fontFamily}`;
      const letters = ['J', 'O', 'K', 'E', 'R'];
      letters.forEach((ch, idx) => ctx.fillText(ch, cx, h * 0.045 + idx * h * 0.050));
    } else {
      const rankSize = card.rank === '10' ? w * 0.105 : w * 0.125;
      ctx.font = `${style.cornerBold} ${Math.round(rankSize)}px ${style.fontFamily}`;
      ctx.fillText(card.rank, cx, h * 0.036);
      ctx.font = `700 ${Math.round(w * 0.105)}px system-ui, sans-serif`;
      ctx.fillText(card.sym, cx, h * 0.132);
    }
    ctx.restore();
  };
  drawCorner(false);
  drawCorner(true);

  // Resolve optional Center Photo (per-card > global front photo)
  const centerPhoto = state.frontPhotos.byCard[card.id] || state.frontPhotos.all || null;

  if (centerPhoto) {
    const pad = w * 0.025;
    const fx = mx + pad;
    const fy = my + pad;
    const fw = mw - pad * 2;
    const fh = mh - pad * 2;

    ctx.save();
    applyPhotoFrameClip(ctx, state.front.photoFrame, fx, fy, fw, fh, w * 0.03);
    drawCoverImage(ctx, centerPhoto, fx, fy, fw, fh, state.front.photoZoom, 0, 0);
    ctx.restore();

    ctx.strokeStyle = style.accent;
    ctx.lineWidth = Math.max(1.8, w * 0.01);
    if (state.front.photoFrame === 'circle') {
      ctx.beginPath(); ctx.arc(fx + fw / 2, fy + fh / 2, Math.min(fw, fh) * 0.46, 0, Math.PI * 2); ctx.stroke();
    } else if (state.front.photoFrame === 'oval') {
      ctx.beginPath(); ctx.ellipse(fx + fw / 2, fy + fh / 2, fw * 0.46, fh * 0.48, 0, 0, Math.PI * 2); ctx.stroke();
    } else {
      roundRectPath(ctx, fx, fy, fw, fh, w * 0.03); ctx.stroke();
    }

    // Small tasteful suit stamp badge inside bottom of photo window so value is unmistakable
    if (!card.isJoker) {
      ctx.fillStyle = style.paper;
      ctx.strokeStyle = style.accent;
      ctx.lineWidth = Math.max(1.2, w * 0.006);
      ctx.beginPath(); ctx.arc(w / 2, fy + fh - w * 0.08, w * 0.068, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink;
      ctx.font = `900 ${Math.round(w * 0.08)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(card.sym, w / 2, fy + fh - w * 0.078);
    }
  } else if (card.isAce || card.isCourt || card.isJoker) {
    drawCourtArtwork(ctx, card, w / 2, h / 2, Math.min(mw, mh) * 0.68, ink, style.accent);
  } else {
    // Classic crisp Pip grid for 2..10
    const pips = PIP_LAYOUTS[card.rank] || [];
    const pipSize = Math.round(w * (pips.length >= 9 ? 0.145 : pips.length >= 7 ? 0.16 : 0.185));
    ctx.fillStyle = ink;
    ctx.font = `700 ${pipSize}px system-ui, "Segoe UI Symbol", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of pips) {
      ctx.save();
      ctx.translate(w / 2 + p.x * (mw * 0.48), h / 2 + p.y * (mh * 0.46));
      if (p.flip) ctx.rotate(Math.PI);
      ctx.fillText(card.sym, 0, 0);
      ctx.restore();
    }
  }

  // Optional bottom caption tag
  if (state.front.caption && state.front.caption.trim()) {
    ctx.fillStyle = style.accent;
    ctx.font = `800 ${Math.round(w * 0.044)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(state.front.caption.trim().toUpperCase(), w / 2, h * 0.928, mw);
  }

  if (state.finish === 'linen') drawLinenOverlay(ctx, w, h, 0.032);
  ctx.restore();
  return cv;
}

// ---------- RENDER TUCK BOX FACE / PANEL ----------
export function renderBoxPanel(panel, state, w, h) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  const pal = getPalette(state.box.palette);

  paintPattern(ctx, state.box.template, 0, 0, w, h, pal);

  if (panel === 'front' || panel === 'back') {
    const title = (state.box.title || 'ROYAL DECK').toUpperCase();
    const sub = (state.box.subtitle || 'CUSTOM EDITION').toUpperCase();
    const tag = (state.box.footer || `${state.includeJokers ? 54 : 52} PLAYING CARDS`).toUpperCase();

    if (panel === 'front' && state.boxPhoto) {
      const fx = w * 0.14;
      const fy = h * 0.24;
      const fw = w * 0.72;
      const fh = h * 0.48;
      ctx.save();
      roundRectPath(ctx, fx, fy, fw, fh, w * 0.06);
      ctx.clip();
      drawCoverImage(ctx, state.boxPhoto, fx, fy, fw, fh, 1.0, 0, 0);
      ctx.restore();
      ctx.strokeStyle = pal.foil;
      ctx.lineWidth = Math.max(2, w * 0.015);
      roundRectPath(ctx, fx, fy, fw, fh, w * 0.06);
      ctx.stroke();

      // Clean banner title above photo
      ctx.fillStyle = pal.primary;
      ctx.globalAlpha = 0.85;
      roundRectPath(ctx, w * 0.10, h * 0.08, w * 0.80, h * 0.12, h * 0.04);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.text;
      ctx.font = `900 ${Math.round(w * 0.10)}px Georgia, serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(title, w / 2, h * 0.14, w * 0.72);
    } else if (panel === 'front') {
      // Classic tuck box typographic emblem card
      ctx.fillStyle = pal.primary;
      ctx.strokeStyle = pal.foil;
      ctx.lineWidth = Math.max(2, w * 0.012);
      roundRectPath(ctx, w * 0.13, h * 0.25, w * 0.74, h * 0.46, w * 0.05);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = pal.foil;
      ctx.font = `800 ${Math.round(w * 0.08)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('♠  ♥  ♦  ♣', w / 2, h * 0.35);

      ctx.fillStyle = pal.text;
      ctx.font = `900 ${Math.round(w * 0.12)}px Georgia, serif`;
      ctx.fillText(title, w / 2, h * 0.48, w * 0.64);

      ctx.fillStyle = pal.foil;
      ctx.font = `700 ${Math.round(w * 0.052)}px system-ui, sans-serif`;
      ctx.fillText(sub, w / 2, h * 0.60, w * 0.62);
    } else {
      // Back panel with seal badge + suit crest
      ctx.fillStyle = pal.primary;
      ctx.strokeStyle = pal.foil;
      ctx.lineWidth = Math.max(2, w * 0.01);
      ctx.beginPath(); ctx.arc(w / 2, h * 0.48, w * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.foil;
      ctx.font = `900 ${Math.round(w * 0.18)}px Georgia, serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('♠', w / 2, h * 0.49);

      // Faux printed stamp seal on top
      ctx.fillStyle = '#fff5dc';
      ctx.fillRect(w * 0.36, h * 0.08, w * 0.28, h * 0.10);
      ctx.fillStyle = pal.primary;
      ctx.font = `800 ${Math.round(w * 0.042)}px system-ui, sans-serif`;
      ctx.fillText('SEALED', w / 2, h * 0.13);
    }

    // Bottom count badge
    ctx.fillStyle = pal.foil;
    ctx.font = `800 ${Math.round(w * 0.052)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(tag, w / 2, h * 0.82, w * 0.78);
  } else if (panel === 'left' || panel === 'right') {
    // Vertical spine text with crisp backing badge so ornate patterns never hurt legibility
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(panel === 'left' ? -Math.PI / 2 : Math.PI / 2);
    ctx.fillStyle = pal.primary;
    ctx.globalAlpha = 0.88;
    roundRectPath(ctx, -h * 0.36, -w * 0.28, h * 0.72, w * 0.56, w * 0.22);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(1.2, w * 0.018);
    ctx.stroke();
    ctx.fillStyle = pal.text;
    ctx.font = `800 ${Math.round(w * 0.28)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText((state.box.spine || 'CITY GIFT STUDIO').toUpperCase(), 0, 0, h * 0.66);
    ctx.restore();
  } else if (panel === 'top') {
    ctx.fillStyle = pal.primary;
    ctx.globalAlpha = 0.88;
    roundRectPath(ctx, w * 0.14, h * 0.22, w * 0.72, h * 0.56, h * 0.18);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(1.2, h * 0.018);
    ctx.stroke();
    ctx.fillStyle = pal.foil;
    ctx.font = `900 ${Math.round(h * 0.34)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText((state.box.title || 'ROYAL DECK').toUpperCase(), w / 2, h / 2, w * 0.64);
  }

  return cv;
}

// ---------- PRINTABLE FLAT TUCK BOX DIE-LINE NET ----------
export function renderBoxDieLineNet(state, dpi = 150) {
  // Real Poker Tuck Box measurements (inches): W=2.56, H=3.56, D=0.76 (or 0.80 with jokers)
  const W = 2.56;
  const H = 3.56;
  const D = state.includeJokers ? 0.82 : 0.74;
  const glue = 0.55;
  const tuck = 0.65;
  const pad = 0.65;

  const netW = glue + D + W + D + W;
  const netH = tuck + D + H + D;
  const cv = document.createElement('canvas');
  cv.width = Math.round((netW + pad * 2) * dpi);
  cv.height = Math.round((netH + pad * 2) * dpi);
  const ctx = cv.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cv.width, cv.height);

  const px = v => Math.round((pad + v) * dpi);
  const sx = v => Math.round(v * dpi);

  const x0 = glue;
  const xL = x0;
  const xF = xL + D;
  const xR = xF + W;
  const xB = xR + D;
  const yTop = tuck + D;
  const yBot = yTop + H;

  const pal = getPalette(state.box.palette);

  // Panels artwork
  ctx.drawImage(renderBoxPanel('left', state, sx(D), sx(H)), px(xL), px(yTop), sx(D), sx(H));
  ctx.drawImage(renderBoxPanel('front', state, sx(W), sx(H)), px(xF), px(yTop), sx(W), sx(H));
  ctx.drawImage(renderBoxPanel('right', state, sx(D), sx(H)), px(xR), px(yTop), sx(D), sx(H));
  ctx.drawImage(renderBoxPanel('back', state, sx(W), sx(H)), px(xB), px(yTop), sx(W), sx(H));
  ctx.drawImage(renderBoxPanel('top', state, sx(W), sx(D)), px(xB), px(tuck), sx(W), sx(D));
  ctx.drawImage(renderBoxPanel('bottom', state, sx(W), sx(D)), px(xF), px(yBot), sx(W), sx(D));

  // Glue tab + top/bottom dust flaps + tuck tab tinted softly
  ctx.fillStyle = pal.primary;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(px(0), px(yTop + 0.12), sx(glue), sx(H - 0.24));
  ctx.fillRect(px(xL), px(yTop - D * 0.72), sx(D), sx(D * 0.72));
  ctx.fillRect(px(xR), px(yTop - D * 0.72), sx(D), sx(D * 0.72));
  ctx.fillRect(px(xL), px(yBot), sx(D), sx(D * 0.72));
  ctx.fillRect(px(xR), px(yBot), sx(D), sx(D * 0.72));
  ctx.fillRect(px(xB + 0.08), px(0), sx(W - 0.16), sx(tuck));
  ctx.globalAlpha = 1;

  // Solid magenta CUT lines
  ctx.strokeStyle = '#ff0066';
  ctx.lineWidth = Math.max(1.5, dpi * 0.012);
  ctx.strokeRect(px(0), px(yTop + 0.12), sx(glue), sx(H - 0.24));
  ctx.strokeRect(px(xB), px(tuck), sx(W), sx(D));
  ctx.strokeRect(px(xB + 0.08), px(0), sx(W - 0.16), sx(tuck));
  ctx.strokeRect(px(xF), px(yBot), sx(W), sx(D));
  ctx.strokeRect(px(xL), px(yTop - D * 0.72), sx(D), sx(D * 0.72));
  ctx.strokeRect(px(xR), px(yTop - D * 0.72), sx(D), sx(D * 0.72));
  ctx.strokeRect(px(xL), px(yBot), sx(D), sx(D * 0.72));
  ctx.strokeRect(px(xR), px(yBot), sx(D), sx(D * 0.72));

  // Dashed cyan FOLD / CREASE lines
  ctx.strokeStyle = '#00a8e8';
  ctx.setLineDash([dpi * 0.08, dpi * 0.05]);
  ctx.lineWidth = Math.max(1.2, dpi * 0.01);
  ctx.beginPath();
  for (const fx of [xL, xF, xR, xB, xB + W]) {
    ctx.moveTo(px(fx), px(yTop)); ctx.lineTo(px(fx), px(yBot));
  }
  ctx.moveTo(px(xL), px(yTop)); ctx.lineTo(px(xB + W), px(yTop));
  ctx.moveTo(px(xL), px(yBot)); ctx.lineTo(px(xB + W), px(yBot));
  ctx.moveTo(px(xB), px(tuck)); ctx.lineTo(px(xB + W), px(tuck));
  ctx.stroke();
  ctx.setLineDash([]);

  // Legend
  const fs = Math.max(11, Math.round(dpi * 0.13));
  ctx.font = `800 ${fs}px system-ui, sans-serif`;
  ctx.fillStyle = '#221d2a';
  ctx.textAlign = 'center';
  ctx.fillText(
    `POKER TUCK BOX DIE-LINE (${W} × ${H} × ${D}")  ·  MAGENTA = CUT   ·   CYAN DASH = FOLD`,
    cv.width / 2,
    cv.height - Math.max(12, dpi * 0.22)
  );
  return cv;
}
