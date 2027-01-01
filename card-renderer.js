/* Card Deck Studio V2 — Procedural Canvas2D Renderer
 * - 10 lush card & box pattern templates (Mandala, Wedding Arch, Paisley, Casino, Art Deco, Marble, Pastel Pop, Toy Stars, Chevron, Velvet Luxe)
 * - 8 frame slot shapes (Rounded, Royal Arch, Oval, Circle, Diamond, Polaroid, Double Gold, Full Bleed)
 * - Per-card photo transform (img, zoom, panX, panY, rot) on BOTH Back and Front!
 * - Front center suit icon alignment (bottom / top / corner / hidden)
 * - Independent 6-side layered Tuck Box panels (Pattern → Frame → Photo → Ribbon Text) + flat Die-Line Net
 */
import { FRONT_STYLES, COLOR_PALETTES, PIP_LAYOUTS } from './deck-data.js?v=3';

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

function slotPath(ctx, frame, x, y, w, h, r) {
  ctx.beginPath();
  if (frame === 'circle') {
    ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.48, 0, Math.PI * 2);
  } else if (frame === 'oval') {
    ctx.ellipse(x + w / 2, y + h / 2, w * 0.48, h * 0.49, 0, 0, Math.PI * 2);
  } else if (frame === 'diamond') {
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w, y + h / 2);
    ctx.lineTo(x + w / 2, y + h);
    ctx.lineTo(x, y + h / 2);
    ctx.closePath();
  } else if (frame === 'arch') {
    const ar = Math.min(w / 2, h * 0.44);
    ctx.moveTo(x, y + h - r * 0.4);
    ctx.lineTo(x, y + ar);
    ctx.arc(x + w / 2, y + ar, w / 2, Math.PI, 0, false);
    ctx.lineTo(x + w, y + h - r * 0.4);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r * 0.4, y + h);
    ctx.lineTo(x + r * 0.4, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r * 0.4);
    ctx.closePath();
  } else if (frame === 'bleed') {
    ctx.rect(x, y, w, h);
  } else {
    roundRectPath(ctx, x, y, w, h, r);
  }
}

export function getPalette(id) {
  return COLOR_PALETTES.find(p => p.id === id) || COLOR_PALETTES[0];
}
function getFrontStyle(id) {
  return FRONT_STYLES.find(s => s.id === id) || FRONT_STYLES[0];
}

function drawSlotPhoto(ctx, photoObj, x, y, w, h, fit = 'cover') {
  const img = photoObj.img || photoObj;
  const zoom = photoObj.zoom ?? 1;
  const panX = photoObj.panX ?? 0;
  const panY = photoObj.panY ?? 0;
  const rot = photoObj.rot ?? 0;

  const ar = img.naturalWidth / Math.max(1, img.naturalHeight);
  const tar = w / Math.max(1, h);
  let dw, dh;
  if ((fit === 'cover' && ar > tar) || (fit === 'contain' && ar < tar)) {
    dh = h * zoom;
    dw = dh * ar;
  } else {
    dw = w * zoom;
    dh = dw / ar;
  }

  ctx.save();
  ctx.translate(x + w / 2 + panX * w * 0.48, y + h / 2 + panY * h * 0.48);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

function drawLinenOverlay(ctx, w, h, alpha = 0.04) {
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

export function paintPattern(ctx, template, x, y, w, h, pal) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();

  const g = ctx.createRadialGradient(x + w * 0.5, y + h * 0.40, w * 0.04, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.80);
  g.addColorStop(0, pal.secondary);
  g.addColorStop(1, pal.primary);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  const cx = x + w / 2;
  const cy = y + h / 2;
  const s = Math.min(w, h);

  if (template === 'mandala') {
    ctx.strokeStyle = pal.foil;
    ctx.globalAlpha = 0.30;
    const step = s * 0.11;
    for (let yy = y; yy < y + h + step; yy += step) {
      for (let xx = x; xx < x + w + step; xx += step) {
        ctx.beginPath(); ctx.arc(xx, yy, step * 0.36, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(cx, cy);
    for (let ring = 3; ring >= 1; ring--) {
      const r = s * (ring * 0.14);
      ctx.fillStyle = ring % 2 === 1 ? pal.primary : pal.secondary;
      ctx.strokeStyle = pal.foil;
      ctx.lineWidth = Math.max(1.4, s * 0.008);
      ctx.beginPath();
      const petals = ring === 3 ? 16 : ring === 2 ? 12 : 8;
      for (let i = 0; i <= petals * 2; i++) {
        const a = (i * Math.PI) / petals;
        const rr = i % 2 === 0 ? r : r * 0.76;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = pal.foil;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.04, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (template === 'wedding') {
    // Festive ornate Indian wedding arch + floral dots
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(1.6, s * 0.01);
    slotPath(ctx, 'arch', x + s * 0.11, y + s * 0.11, w - s * 0.22, h - s * 0.22, s * 0.04);
    ctx.stroke();
    ctx.globalAlpha = 0.45;
    slotPath(ctx, 'arch', x + s * 0.15, y + s * 0.15, w - s * 0.30, h - s * 0.30, s * 0.03);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Top floral crown diamond
    ctx.fillStyle = pal.foil;
    for (const [ox, oy, rr] of [[0, -0.02, 0.03], [-0.07, 0.01, 0.018], [0.07, 0.01, 0.018]]) {
      ctx.beginPath(); ctx.arc(cx + ox * s, y + s * 0.12 + oy * s, rr * s, 0, Math.PI * 2); ctx.fill();
    }
    for (const [fx, fy] of [[0.18, 0.85], [0.82, 0.85]]) {
      ctx.beginPath(); ctx.arc(x + w * fx, y + h * fy, s * 0.028, 0, Math.PI * 2); ctx.fill();
    }
  } else if (template === 'paisley') {
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(1.2, s * 0.007);
    ctx.globalAlpha = 0.48;
    const cols = 4, rows = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = x + ((c + 0.5) / cols) * w;
        const py = y + ((r + 0.5) / rows) * h;
        ctx.save(); ctx.translate(px, py); ctx.rotate((r + c) % 2 === 0 ? 0.5 : -0.5);
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.055);
        ctx.bezierCurveTo(s * 0.05, -s * 0.02, s * 0.04, s * 0.055, 0, s * 0.055);
        ctx.bezierCurveTo(-s * 0.04, s * 0.055, -s * 0.025, 0, 0, -s * 0.055);
        ctx.stroke();
        ctx.fillStyle = pal.foil;
        ctx.beginPath(); ctx.arc(0, s * 0.018, s * 0.012, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  } else if (template === 'filigree') {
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
    ctx.fillStyle = pal.primary;
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(2, s * 0.012);
    ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.20, s * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.foil;
    ctx.font = `900 ${Math.round(s * 0.20)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✦', cx, cy + s * 0.01);
  } else if (template === 'deco') {
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(1.2, s * 0.008);
    ctx.globalAlpha = 0.62;
    const radStep = s * 0.13;
    for (let row = 0; row < Math.ceil(h / (radStep * 0.9)) + 2; row++) {
      for (let col = 0; col < Math.ceil(w / (radStep * 1.4)) + 2; col++) {
        const ox = x + col * radStep * 1.4 + (row % 2) * radStep * 0.7;
        const oy = y + row * radStep * 0.9;
        for (let k = 1; k <= 3; k++) {
          ctx.beginPath(); ctx.arc(ox, oy, radStep * 0.22 * k, Math.PI, 0, false); ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  } else if (template === 'marble') {
    // Organic luxury stone veins + gold crackle
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(1.4, s * 0.008);
    ctx.globalAlpha = 0.42;
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      let yy = y + (k / 5) * h;
      ctx.moveTo(x, yy);
      for (let xx = x; xx <= x + w; xx += w / 6) {
        yy += Math.sin(xx * 0.04 + k * 2.1) * s * 0.08;
        ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (template === 'polaroid') {
    // Soft Toy Block pastel confetti circles
    const cols = ['#ff5c7c', '#ffd56b', '#14b8a6', '#ffffff'];
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.globalAlpha = 0.36;
      const px = x + ((i * 59 + 11) % 100) / 100 * w;
      const py = y + ((i * 37 + 23) % 100) / 100 * h;
      ctx.beginPath(); ctx.arc(px, py, s * (0.04 + (i % 3) * 0.025), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (template === 'toystars') {
    const colors = ['#ff5c7c', '#ffcf5c', '#14b8a6', '#ffffff'];
    for (let i = 0; i < 24; i++) {
      const px = x + ((i * 73) % 100) / 100 * w;
      const py = y + ((i * 41 + 17) % 100) / 100 * h;
      const rr = s * (0.024 + (i % 3) * 0.013);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.85;
      if (i % 2 === 0) {
        ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.font = `900 ${Math.round(rr * 3.0)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('★', px, py);
      }
    }
    ctx.globalAlpha = 1;
  } else if (template === 'geo') {
    ctx.fillStyle = pal.foil;
    ctx.globalAlpha = 0.22;
    const band = s * 0.14;
    for (let yy = y - band; yy < y + h + band; yy += band) {
      ctx.beginPath();
      ctx.moveTo(x, yy + band * 0.5); ctx.lineTo(cx, yy); ctx.lineTo(x + w, yy + band * 0.5);
      ctx.lineTo(x + w, yy + band * 0.78); ctx.lineTo(cx, yy + band * 0.28); ctx.lineTo(x, yy + band * 0.78);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Ornate inner double frame
  const pad = s * 0.055;
  ctx.strokeStyle = pal.foil;
  ctx.lineWidth = Math.max(1.6, s * 0.011);
  roundRectPath(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, s * 0.036);
  ctx.stroke();

  const pad2 = s * 0.082;
  ctx.lineWidth = Math.max(1, s * 0.005);
  ctx.globalAlpha = 0.70;
  roundRectPath(ctx, x + pad2, y + pad2, w - pad2 * 2, h - pad2 * 2, s * 0.025);
  ctx.stroke();

  ctx.restore();
}

function drawFramedPhoto(ctx, photoObj, frame, fx, fy, fw, fh, rad, pal, fit = 'cover') {
  if (frame === 'polaroid') {
    // Crisp white Polaroid backing card inside pattern
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = Math.max(4, fw * 0.04);
    roundRectPath(ctx, fx, fy, fw, fh, rad * 0.6);
    ctx.fill();
    ctx.restore();
    const pad = fw * 0.06;
    ctx.save();
    roundRectPath(ctx, fx + pad, fy + pad, fw - pad * 2, fh - pad * 2.8, rad * 0.2);
    ctx.clip();
    drawSlotPhoto(ctx, photoObj, fx + pad, fy + pad, fw - pad * 2, fh - pad * 2.8, fit);
    ctx.restore();
    return;
  }

  ctx.save();
  slotPath(ctx, frame, fx, fy, fw, fh, rad);
  ctx.clip();
  drawSlotPhoto(ctx, photoObj, fx, fy, fw, fh, fit);
  ctx.restore();

  if (frame !== 'bleed') {
    ctx.save();
    ctx.strokeStyle = pal.foil;
    ctx.lineWidth = Math.max(2, fw * 0.022);
    slotPath(ctx, frame, fx, fy, fw, fh, rad);
    ctx.stroke();
    if (frame === 'double') {
      ctx.lineWidth = Math.max(1, fw * 0.01);
      ctx.globalAlpha = 0.78;
      slotPath(ctx, 'rounded', fx + fw * 0.035, fy + fh * 0.035, fw * 0.93, fh * 0.93, rad * 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawCourtArtwork(ctx, card, cx, cy, size, mainInk, accentInk) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (card.isAce) {
    ctx.strokeStyle = accentInk;
    ctx.lineWidth = Math.max(2, size * 0.028);
    ctx.beginPath(); ctx.arc(0, 0, size * 0.62, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = mainInk;
    ctx.font = `900 ${Math.round(size * 0.96)}px Georgia, serif`;
    ctx.fillText(card.sym, 0, size * 0.04);
    ctx.restore();
    return;
  }

  if (card.isJoker) {
    ctx.fillStyle = mainInk;
    ctx.beginPath();
    ctx.moveTo(-size * 0.45, size * 0.10);
    ctx.quadraticCurveTo(-size * 0.52, -size * 0.48, -size * 0.16, -size * 0.30);
    ctx.lineTo(0, -size * 0.56);
    ctx.lineTo(size * 0.16, -size * 0.30);
    ctx.quadraticCurveTo(size * 0.52, -size * 0.48, size * 0.45, size * 0.10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = accentInk;
    for (const [bx, by] of [[-0.44, -0.36], [0, -0.60], [0.44, -0.36]]) {
      ctx.beginPath(); ctx.arc(bx * size, by * size, size * 0.085, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillRect(-size * 0.44, size * 0.08, size * 0.88, size * 0.12);
    ctx.fillStyle = mainInk;
    ctx.font = `900 ${Math.round(size * 0.24)}px Georgia, serif`;
    ctx.fillText('JOKER', 0, size * 0.42);
    ctx.restore();
    return;
  }

  const drawHalf = (flip) => {
    ctx.save();
    if (flip) ctx.rotate(Math.PI);
    ctx.fillStyle = mainInk;
    ctx.globalAlpha = 0.07;
    roundRectPath(ctx, -size * 0.56, -size * 0.72, size * 1.12, size * 0.68, size * 0.08);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (card.rank === 'K') {
      ctx.fillStyle = accentInk; ctx.strokeStyle = mainInk; ctx.lineWidth = Math.max(1.5, size * 0.02);
      ctx.beginPath();
      ctx.moveTo(-size * 0.38, -size * 0.22); ctx.lineTo(-size * 0.44, -size * 0.54);
      ctx.lineTo(-size * 0.18, -size * 0.38); ctx.lineTo(0, -size * 0.64);
      ctx.lineTo(size * 0.18, -size * 0.38); ctx.lineTo(size * 0.44, -size * 0.54);
      ctx.lineTo(size * 0.38, -size * 0.22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = mainInk; ctx.font = `900 ${Math.round(size * 0.32)}px Georgia, serif`;
      ctx.fillText(card.sym, 0, -size * 0.35);
    } else if (card.rank === 'Q') {
      ctx.fillStyle = accentInk; ctx.strokeStyle = mainInk; ctx.lineWidth = Math.max(1.5, size * 0.02);
      ctx.beginPath();
      ctx.moveTo(-size * 0.36, -size * 0.22);
      ctx.quadraticCurveTo(-size * 0.28, -size * 0.58, 0, -size * 0.60);
      ctx.quadraticCurveTo(size * 0.28, -size * 0.58, size * 0.36, -size * 0.22);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = mainInk; ctx.beginPath(); ctx.arc(0, -size * 0.62, size * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.font = `900 ${Math.round(size * 0.30)}px Georgia, serif`;
      ctx.fillText(card.sym, 0, -size * 0.34);
    } else {
      ctx.fillStyle = mainInk; ctx.strokeStyle = accentInk; ctx.lineWidth = Math.max(1.8, size * 0.024);
      ctx.beginPath();
      ctx.moveTo(-size * 0.32, -size * 0.58); ctx.lineTo(size * 0.32, -size * 0.58);
      ctx.lineTo(size * 0.28, -size * 0.30); ctx.lineTo(0, -size * 0.14);
      ctx.lineTo(-size * 0.28, -size * 0.30); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(size * 0.28)}px Georgia, serif`;
      ctx.fillText(card.sym, 0, -size * 0.38);
    }
    ctx.restore();
  };
  drawHalf(false);
  drawHalf(true);

  ctx.strokeStyle = accentInk;
  ctx.lineWidth = Math.max(1.8, size * 0.022);
  ctx.beginPath(); ctx.moveTo(-size * 0.58, 0); ctx.lineTo(size * 0.58, 0); ctx.stroke();
  ctx.fillStyle = mainInk; ctx.beginPath(); ctx.arc(0, 0, size * 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(size * 0.17)}px Georgia, serif`;
  ctx.fillText(card.rank, 0, size * 0.01);
  ctx.restore();
}

export function getResolvedBackPhoto(card, state) {
  return state.backPhotos.byCard[card.id] || state.backPhotos.bySuit[card.suit] || state.backPhotos.all || null;
}
export function getResolvedFrontPhoto(card, state) {
  return state.frontPhotos.byCard[card.id] || state.frontPhotos.all || null;
}

export function renderCardBack(card, state, w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const pal = getPalette(state.back.palette);
  const border = state.back.whiteBorder ? Math.round(w * 0.055) : 0;

  ctx.fillStyle = state.back.whiteBorder ? '#ffffff' : pal.primary;
  roundRectPath(ctx, 0, 0, w, h, w * 0.055);
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, 0, 0, w, h, w * 0.055);
  ctx.clip();

  const ix = border, iy = border, iw = w - border * 2, ih = h - border * 2;
  paintPattern(ctx, state.back.template, ix, iy, iw, ih, pal);

  const photoObj = getResolvedBackPhoto(card, state);
  if (photoObj) {
    const frame = state.back.photoFrame;
    const fx = frame === 'bleed' ? ix : ix + iw * 0.10;
    const fy = frame === 'bleed' ? iy : iy + ih * 0.11;
    const fw = frame === 'bleed' ? iw : iw * 0.80;
    const fh = frame === 'bleed' ? ih : ih * 0.78;
    drawFramedPhoto(ctx, photoObj, frame, fx, fy, fw, fh, w * 0.05, pal, photoObj.fit || 'cover');
  }

  if (state.back.text && state.back.text.trim()) {
    const txt = state.back.text.trim().toUpperCase();
    const by = photoObj ? h * 0.86 : h * 0.5;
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
  }

  if (state.finish === 'linen') drawLinenOverlay(ctx, w, h, 0.042);
  ctx.restore();
  return cv;
}

export function renderCardFront(card, state, w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const style = getFrontStyle(state.front.style);
  const ink = card.color === 'red' ? style.inkRed : style.inkDark;

  ctx.fillStyle = style.paper;
  roundRectPath(ctx, 0, 0, w, h, w * 0.055);
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, 0, 0, w, h, w * 0.055);
  ctx.clip();

  const mx = w * 0.165, my = h * 0.115, mw = w - mx * 2, mh = h - my * 2;
  ctx.strokeStyle = style.frame;
  ctx.lineWidth = Math.max(1.4, w * 0.007);
  roundRectPath(ctx, mx, my, mw, mh, w * 0.032);
  ctx.stroke();

  const drawCorner = (rotated) => {
    ctx.save();
    if (rotated) { ctx.translate(w, h); ctx.rotate(Math.PI); }
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const cx = w * 0.088;
    if (card.isJoker) {
      ctx.font = `900 ${Math.round(w * 0.064)}px ${style.fontFamily}`;
      ['J', 'O', 'K', 'E', 'R'].forEach((ch, idx) => ctx.fillText(ch, cx, h * 0.045 + idx * h * 0.050));
    } else {
      ctx.font = `${style.cornerBold} ${Math.round(card.rank === '10' ? w * 0.105 : w * 0.125)}px ${style.fontFamily}`;
      ctx.fillText(card.rank, cx, h * 0.036);
      ctx.font = `700 ${Math.round(w * 0.105)}px system-ui, sans-serif`;
      ctx.fillText(card.sym, cx, h * 0.132);
    }
    ctx.restore();
  };
  drawCorner(false);
  drawCorner(true);

  const photoObj = getResolvedFrontPhoto(card, state);
  if (photoObj) {
    const pad = w * 0.025;
    const fx = mx + pad, fy = my + pad, fw = mw - pad * 2, fh = mh - pad * 2;
    const pal = { foil: style.accent };
    drawFramedPhoto(ctx, photoObj, state.front.photoFrame, fx, fy, fw, fh, w * 0.03, pal, photoObj.fit || 'cover');

    // Configurable suit emblem badge position so it never blocks faces!
    const pos = state.front.iconPos || 'bottom';
    if (!card.isJoker && pos !== 'hidden' && pos !== 'corner') {
      const by = pos === 'top' ? fy + w * 0.085 : fy + fh - w * 0.085;
      ctx.fillStyle = style.paper;
      ctx.strokeStyle = style.accent;
      ctx.lineWidth = Math.max(1.4, w * 0.008);
      ctx.beginPath(); ctx.arc(w / 2, by, w * 0.070, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink;
      ctx.font = `900 ${Math.round(w * 0.082)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(card.sym, w / 2, by + 1);
    }
  } else if (card.isAce || card.isCourt || card.isJoker) {
    drawCourtArtwork(ctx, card, w / 2, h / 2, Math.min(mw, mh) * 0.68, ink, style.accent);
  } else {
    const pips = PIP_LAYOUTS[card.rank] || [];
    const pipSize = Math.round(w * (pips.length >= 9 ? 0.145 : pips.length >= 7 ? 0.16 : 0.185));
    ctx.fillStyle = ink;
    ctx.font = `700 ${pipSize}px system-ui, "Segoe UI Symbol", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const p of pips) {
      ctx.save();
      ctx.translate(w / 2 + p.x * (mw * 0.48), h / 2 + p.y * (mh * 0.46));
      if (p.flip) ctx.rotate(Math.PI);
      ctx.fillText(card.sym, 0, 0);
      ctx.restore();
    }
  }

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

// ---------- INDEPENDENT 6-SIDE LAYERED TUCK BOX PANEL ----------
export function renderBoxPanel(panelId, state, w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const p = state.boxPanels[panelId] || state.boxPanels.front;
  const pal = getPalette(p.palette);
  const isSpine = panelId === 'left' || panelId === 'right';
  const isCap = panelId === 'top' || panelId === 'bottom';

  // Layer 1: Pattern Background
  paintPattern(ctx, p.template, 0, 0, w, h, pal);

  // Layer 2: Optional Photo layered inside Frame Slot right on top of the pattern!
  if (p.photo) {
    const padX = isSpine ? w * 0.14 : w * 0.12;
    const padY = isCap ? h * 0.16 : isSpine ? h * 0.10 : h * 0.22;
    const fw = w - padX * 2;
    const fh = isCap ? h - padY * 2 : isSpine ? h - padY * 2 : h * 0.48;
    const fy = isCap ? padY : isSpine ? padY : h * 0.24;
    drawFramedPhoto(ctx, p.photo, p.frame || 'rounded', padX, fy, fw, fh, Math.min(fw, fh) * 0.09, pal, 'cover');
  }

  // Layer 3: Crisp Readable Text Ribbon / Emblem
  const title = (p.title || '').trim().toUpperCase();
  const sub = (p.sub || '').trim().toUpperCase();

  if (isSpine && title) {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(panelId === 'left' ? -Math.PI / 2 : Math.PI / 2);
    ctx.fillStyle = pal.primary; ctx.globalAlpha = 0.88;
    roundRectPath(ctx, -h * 0.36, -w * 0.28, h * 0.72, w * 0.56, w * 0.22);
    ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.foil; ctx.lineWidth = Math.max(1.2, w * 0.018); ctx.stroke();
    ctx.fillStyle = pal.text;
    ctx.font = `800 ${Math.round(w * 0.28)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(title, 0, 0, h * 0.66);
    ctx.restore();
  } else if (isCap && title) {
    ctx.fillStyle = pal.primary; ctx.globalAlpha = 0.88;
    roundRectPath(ctx, w * 0.14, h * 0.22, w * 0.72, h * 0.56, h * 0.18);
    ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.foil; ctx.lineWidth = Math.max(1.2, h * 0.018); ctx.stroke();
    ctx.fillStyle = pal.foil;
    ctx.font = `900 ${Math.round(h * 0.33)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, h / 2, w * 0.64);
  } else if (!isSpine && !isCap) {
    if (p.photo) {
      if (title) {
        ctx.fillStyle = pal.primary; ctx.globalAlpha = 0.90;
        roundRectPath(ctx, w * 0.11, h * 0.08, w * 0.78, h * 0.12, h * 0.04);
        ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = pal.foil; ctx.lineWidth = Math.max(1.5, w * 0.01); ctx.stroke();
        ctx.fillStyle = pal.text;
        ctx.font = `900 ${Math.round(w * 0.095)}px Georgia, serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(title, w / 2, h * 0.14, w * 0.70);
      }
      if (sub) {
        ctx.fillStyle = pal.foil;
        ctx.font = `800 ${Math.round(w * 0.050)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(sub, w / 2, h * 0.80, w * 0.76);
      }
    } else {
      // Decorative frame box with typographic emblem
      ctx.save();
      ctx.fillStyle = pal.primary; ctx.globalAlpha = 0.90;
      slotPath(ctx, p.frame === 'bleed' ? 'rounded' : (p.frame || 'rounded'), w * 0.13, h * 0.24, w * 0.74, h * 0.48, w * 0.05);
      ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = pal.foil; ctx.lineWidth = Math.max(2, w * 0.014); ctx.stroke();
      ctx.restore();

      ctx.fillStyle = pal.foil;
      ctx.font = `800 ${Math.round(w * 0.078)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(panelId === 'back' ? '♠' : '♠  ♥  ♦  ♣', w / 2, h * 0.36);
      if (title) {
        ctx.fillStyle = pal.text;
        ctx.font = `900 ${Math.round(w * 0.11)}px Georgia, serif`;
        ctx.fillText(title, w / 2, h * 0.49, w * 0.62);
      }
      if (sub) {
        ctx.fillStyle = pal.foil;
        ctx.font = `700 ${Math.round(w * 0.050)}px system-ui, sans-serif`;
        ctx.fillText(sub, w / 2, h * 0.60, w * 0.60);
      }
      ctx.fillStyle = pal.foil;
      ctx.font = `800 ${Math.round(w * 0.048)}px system-ui, sans-serif`;
      ctx.fillText(`${state.includeJokers ? 54 : 52} PLAYING CARDS`, w / 2, h * 0.82, w * 0.76);
    }
  }
  return cv;
}

export function renderBoxDieLineNet(state, dpi = 150) {
  const W = 2.56, H = 3.56, D = state.includeJokers ? 0.82 : 0.74;
  const glue = 0.55, tuck = 0.65, pad = 0.65;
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
  const xL = glue, xF = xL + D, xR = xF + W, xB = xR + D;
  const yTop = tuck + D, yBot = yTop + H;
  const pal = getPalette(state.boxPanels.front.palette);

  ctx.drawImage(renderBoxPanel('left', state, sx(D), sx(H)), px(xL), px(yTop), sx(D), sx(H));
  ctx.drawImage(renderBoxPanel('front', state, sx(W), sx(H)), px(xF), px(yTop), sx(W), sx(H));
  ctx.drawImage(renderBoxPanel('right', state, sx(D), sx(H)), px(xR), px(yTop), sx(D), sx(H));
  ctx.drawImage(renderBoxPanel('back', state, sx(W), sx(H)), px(xB), px(yTop), sx(W), sx(H));
  ctx.drawImage(renderBoxPanel('top', state, sx(W), sx(D)), px(xB), px(tuck), sx(W), sx(D));
  ctx.drawImage(renderBoxPanel('bottom', state, sx(W), sx(D)), px(xF), px(yBot), sx(W), sx(D));

  ctx.fillStyle = pal.primary; ctx.globalAlpha = 0.22;
  ctx.fillRect(px(0), px(yTop + 0.12), sx(glue), sx(H - 0.24));
  ctx.fillRect(px(xL), px(yTop - D * 0.72), sx(D), sx(D * 0.72));
  ctx.fillRect(px(xR), px(yTop - D * 0.72), sx(D), sx(D * 0.72));
  ctx.fillRect(px(xL), px(yBot), sx(D), sx(D * 0.72));
  ctx.fillRect(px(xR), px(yBot), sx(D), sx(D * 0.72));
  ctx.fillRect(px(xB + 0.08), px(0), sx(W - 0.16), sx(tuck));
  ctx.globalAlpha = 1;

  ctx.strokeStyle = '#ff0066'; ctx.lineWidth = Math.max(1.5, dpi * 0.012);
  ctx.strokeRect(px(0), px(yTop + 0.12), sx(glue), sx(H - 0.24));
  ctx.strokeRect(px(xB), px(tuck), sx(W), sx(D));
  ctx.strokeRect(px(xB + 0.08), px(0), sx(W - 0.16), sx(tuck));
  ctx.strokeRect(px(xF), px(yBot), sx(W), sx(D));
  ctx.strokeRect(px(xL), px(yTop - D * 0.72), sx(D), sx(D * 0.72));
  ctx.strokeRect(px(xR), px(yTop - D * 0.72), sx(D), sx(D * 0.72));
  ctx.strokeRect(px(xL), px(yBot), sx(D), sx(D * 0.72));
  ctx.strokeRect(px(xR), px(yBot), sx(D), sx(D * 0.72));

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

  const fs = Math.max(11, Math.round(dpi * 0.13));
  ctx.font = `800 ${fs}px system-ui, sans-serif`;
  ctx.fillStyle = '#221d2a'; ctx.textAlign = 'center';
  ctx.fillText(`POKER TUCK BOX DIE-LINE (${W}×${H}×${D}") · MAGENTA = CUT · CYAN = FOLD`, cv.width / 2, cv.height - Math.max(12, dpi * 0.22));
  return cv;
}
