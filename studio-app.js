/* Card Deck Studio V2 — Zero-Scroll Toy Block Controller
 * Exact City Gift Studio 2-tier bottom rail + sub-drawer pattern,
 * Direct flat 2D photo slot editor (drag pan + center snap + Front/Back + Apply to All 52),
 * Independent 6-side layered Tuck Box customizer with auto-orbiting 3D camera,
 * True top-entry physics Box Pack Finale + Duplex 300 PPI Export.
 */
import {
  buildDeckCards, TEMPLATES, FRAME_SLOTS, ICON_POSITIONS,
  FRONT_STYLES, COLOR_PALETTES, FINISH_TYPES, BOX_PANELS,
  createDefaultBoxPanels,
} from './deck-data.js?v=3';
import {
  renderCardFront, renderCardBack, renderBoxDieLineNet,
  getResolvedBackPhoto, getResolvedFrontPhoto,
} from './card-renderer.js?v=3';
import {
  PRINT_SHEETS, renderDeckSheet, pngWithDpi, downloadBlob, zipAndDownload,
} from './export-engine.js?v=3';
import { createDeckScene } from './scene-3d.js?v=4';

const $ = id => document.getElementById(id);

const state = {
  includeJokers: false,
  finish: 'linen',
  viewMode: '3d',    // '3d' | 'edit' | 'grid' | 'net'
  editSide: 'back',  // 'back' | 'front'
  gridSide: 'front',
  suitFilter: 'all',
  selectedIndex: 0,
  activeRail: 'back', // 'back' | 'front' | 'edit' | 'box' | 'magic'
  activeSub: 'design',
  drawerOpen: true,
  activeBoxPanel: 'front',
  back: {
    template: 'mandala',
    palette: 'navy',
    whiteBorder: true,
    photoFrame: 'rounded',
    text: 'ROYAL 2027',
  },
  front: {
    style: 'royal',
    photoFrame: 'rounded',
    iconPos: 'bottom',
    caption: '',
  },
  boxPanels: createDefaultBoxPanels(),
  backPhotos: { all: null, bySuit: {}, byCard: {} },
  frontPhotos: { all: null, byCard: {} },
  export: { side: 'front', sheetId: 's12x18', pageIdx: 0, cropMarks: true },
};

let cards = buildDeckCards(state.includeJokers);
let scene3d = null;
let finaleTimer = null;

function activeCard() { return cards[state.selectedIndex] || cards[0]; }

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2100);
}

function getActivePhotoObj(side = state.editSide, card = activeCard()) {
  if (side === 'box') return state.boxPanels[state.activeBoxPanel].photo;
  return side === 'back' ? getResolvedBackPhoto(card, state) : getResolvedFrontPhoto(card, state);
}

function ensureEditablePhotoObj(side = state.editSide, card = activeCard()) {
  if (side === 'back') {
    let p = state.backPhotos.byCard[card.id];
    if (!p) {
      const base = getResolvedBackPhoto(card, state);
      if (!base) return null;
      p = { ...base };
      state.backPhotos.byCard[card.id] = p;
    }
    return p;
  }
  let p = state.frontPhotos.byCard[card.id];
  if (!p) {
    const base = getResolvedFrontPhoto(card, state);
    if (!base) return null;
    p = { ...base };
    state.frontPhotos.byCard[card.id] = p;
  }
  return p;
}

function readImageFile(file, cb) {
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => cb(im);
    im.src = r.result;
  };
  r.readAsDataURL(file);
}

// ---------- SUB-DRAWER CONFIG (ZERO VERTICAL SCROLL!) ----------
const SUB_TABS = {
  back:  [{ id: 'design', lbl: 'Design' }, { id: 'color', lbl: 'Color' }, { id: 'photo', lbl: 'Photo' }, { id: 'frame', lbl: 'Frame' }, { id: 'text', lbl: 'Text' }],
  front: [{ id: 'style', lbl: 'Style' }, { id: 'photo', lbl: 'Photo' }, { id: 'icon', lbl: 'Icon' }, { id: 'finish', lbl: 'Finish' }, { id: 'deck', lbl: 'Deck' }],
  edit:  [{ id: 'zoom', lbl: 'Zoom/Rot' }, { id: 'frame', lbl: 'Slot' }, { id: 'apply', lbl: 'Apply' }],
  box:   [{ id: 'panel', lbl: 'Side (6)' }, { id: 'design', lbl: 'Design' }, { id: 'frame', lbl: 'Frame' }, { id: 'photo', lbl: 'Photo' }, { id: 'text', lbl: 'Text' }, { id: 'color', lbl: 'Color' }],
  magic: [{ id: 'modes', lbl: 'Show' }, { id: 'actions', lbl: 'Tricks' }],
};

function renderSubDrawer() {
  const drawer = $('subDrawer');
  drawer.classList.toggle('hidden', !state.drawerOpen);
  if (!state.drawerOpen) return;

  const rail = state.activeRail;
  const tabs = SUB_TABS[rail] || [];
  if (!tabs.some(t => t.id === state.activeSub)) state.activeSub = tabs[0].id;

  const cat = $('subCatScroll');
  cat.innerHTML = tabs.map(t =>
    `<button class="cd-cat-ico ${t.id === state.activeSub ? 'active' : ''}" data-sub="${t.id}" type="button">${t.lbl}</button>`
  ).join('');
  cat.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => {
    state.activeSub = b.dataset.sub;
    renderSubDrawer();
  });

  const body = $('subBody');
  body.innerHTML = '';

  const addOpt = (label, sub, active, cls, onClick) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cd-pill-opt ${cls || ''} ${active ? 'active' : ''}`;
    btn.innerHTML = sub ? `${label}<small>${sub}</small>` : label;
    btn.onclick = onClick;
    body.appendChild(btn);
  };

  const addBtn = (label, cls, onClick) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cd-act-btn ${cls}`;
    btn.textContent = label;
    btn.onclick = onClick;
    body.appendChild(btn);
  };

  const addPalettes = (cur, onPick) => {
    for (const p of COLOR_PALETTES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `cd-swatch ${p.id === cur ? 'active' : ''}`;
      b.title = p.name;
      b.style.background = p.primary;
      b.style.setProperty('--foil', p.foil);
      b.onclick = () => onPick(p.id);
      body.appendChild(b);
    }
  };

  const addSlider = (label, min, max, step, val, fmt, onInput) => {
    const wrap = document.createElement('label');
    wrap.className = 'cd-inline-slider';
    const sp = document.createElement('span');
    sp.textContent = `${label} ${fmt(val)}`;
    const inp = document.createElement('input');
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
    inp.oninput = e => { const v = +e.target.value; sp.textContent = `${label} ${fmt(v)}`; onInput(v); };
    wrap.append(sp, inp);
    body.appendChild(wrap);
  };

  const sub = state.activeSub;

  // ---- BACK ----
  if (rail === 'back') {
    if (sub === 'design') {
      TEMPLATES.forEach(t => addOpt(t.name, t.tag, state.back.template === t.id, '', () => {
        state.back.template = t.id;
        scene3d?.refreshAllBacks(state);
        renderSubDrawer();
        if (state.viewMode === 'edit') renderEditCanvas();
        if (state.viewMode === 'grid') renderCardsGrid();
      }));
    } else if (sub === 'color') {
      addPalettes(state.back.palette, id => {
        state.back.palette = id;
        scene3d?.refreshAllBacks(state);
        renderSubDrawer();
        if (state.viewMode === 'edit') renderEditCanvas();
      });
      const lbl = document.createElement('label');
      lbl.className = 'cd-check';
      lbl.innerHTML = `<input type="checkbox" ${state.back.whiteBorder ? 'checked' : ''} /> Margin`;
      lbl.querySelector('input').onchange = e => { state.back.whiteBorder = e.target.checked; scene3d?.refreshAllBacks(state); if (state.viewMode === 'edit') renderEditCanvas(); };
      body.appendChild(lbl);
    } else if (sub === 'photo') {
      addBtn('＋ Upload Back Photo', 'violet', () => { state.editSide = 'back'; $('cardPhotoInput').click(); });
      addBtn('Open Photo Editor', 'blue', () => { state.editSide = 'back'; setViewMode('edit'); });
      addBtn('Clear All', 'coral', () => { state.backPhotos = { all: null, bySuit: {}, byCard: {} }; scene3d?.refreshAllBacks(state); renderEditCanvas(); showToast('Cleared back photos'); });
    } else if (sub === 'frame') {
      FRAME_SLOTS.forEach(f => addOpt(f.name, '', state.back.photoFrame === f.id, '', () => {
        state.back.photoFrame = f.id;
        scene3d?.refreshAllBacks(state);
        renderSubDrawer();
        if (state.viewMode === 'edit') renderEditCanvas();
      }));
    } else if (sub === 'text') {
      const inp = document.createElement('input');
      inp.className = 'cd-input'; inp.maxLength = 20; inp.placeholder = 'Back monogram (e.g. ROYAL 2027)'; inp.value = state.back.text;
      inp.oninput = e => { state.back.text = e.target.value; scene3d?.refreshAllBacks(state); if (state.viewMode === 'edit') renderEditCanvas(); };
      body.appendChild(inp);
    }
  }

  // ---- FRONT ----
  else if (rail === 'front') {
    if (sub === 'style') {
      FRONT_STYLES.forEach(s => addOpt(s.name, '', state.front.style === s.id, 'coral', () => {
        state.front.style = s.id;
        scene3d?.refreshAllFronts(state);
        renderSubDrawer();
        if (state.viewMode === 'edit') renderEditCanvas();
      }));
    } else if (sub === 'photo') {
      addBtn('＋ Front Center Photo', 'coral', () => { state.editSide = 'front'; $('cardPhotoInput').click(); });
      addBtn('Adjust in Editor', 'blue', () => { state.editSide = 'front'; setViewMode('edit'); });
      addBtn('Remove', 'amber', () => { delete state.frontPhotos.byCard[activeCard().id]; scene3d?.refreshSingleCard(activeCard().id, state); renderEditCanvas(); showToast('Removed photo'); });
    } else if (sub === 'icon') {
      ICON_POSITIONS.forEach(p => addOpt(p.name, '', state.front.iconPos === p.id, 'coral', () => {
        state.front.iconPos = p.id;
        scene3d?.refreshAllFronts(state);
        renderSubDrawer();
        if (state.viewMode === 'edit') renderEditCanvas();
      }));
      FRAME_SLOTS.filter(f => f.id !== 'bleed').forEach(f => addOpt(f.name, 'Slot', state.front.photoFrame === f.id, '', () => {
        state.front.photoFrame = f.id;
        scene3d?.refreshAllFronts(state);
        renderSubDrawer();
        if (state.viewMode === 'edit') renderEditCanvas();
      }));
    } else if (sub === 'finish') {
      FINISH_TYPES.forEach(f => addOpt(f.name, 'Cardstock', state.finish === f.id, 'teal', () => {
        state.finish = f.id;
        scene3d?.refreshAllFronts(state); scene3d?.refreshAllBacks(state); scene3d?.refreshBoxTextures(state);
        renderSubDrawer();
      }));
    } else if (sub === 'deck') {
      const lbl = document.createElement('label');
      lbl.className = 'cd-check';
      lbl.innerHTML = `<input type="checkbox" ${state.includeJokers ? 'checked' : ''} /> +2 Jokers (54 Cards)`;
      lbl.querySelector('input').onchange = e => {
        state.includeJokers = e.target.checked;
        cards = buildDeckCards(state.includeJokers);
        state.boxPanels.back.sub = `${cards.length} PLAYING CARDS`;
        scene3d?.rebuildDeck(cards, state);
        updateBadges();
        showToast(state.includeJokers ? '54-Card Deck' : '52-Card Deck');
      };
      body.appendChild(lbl);
      const cap = document.createElement('input');
      cap.className = 'cd-input'; cap.maxLength = 22; cap.placeholder = 'Bottom caption'; cap.value = state.front.caption;
      cap.oninput = e => { state.front.caption = e.target.value; scene3d?.refreshAllFronts(state); };
      body.appendChild(cap);
    }
  }

  // ---- PHOTO EDIT ----
  else if (rail === 'edit') {
    const pObj = getActivePhotoObj(state.editSide);
    if (sub === 'zoom') {
      if (!pObj) {
        addBtn(`＋ Upload ${state.editSide === 'back' ? 'Back' : 'Front'} Photo`, 'coral', () => $('cardPhotoInput').click());
      } else {
        addSlider('Zoom', 0.7, 2.6, 0.05, pObj.zoom ?? 1, v => `${Math.round(v * 100)}%`, v => {
          const e = ensureEditablePhotoObj(); if (!e) return; e.zoom = v; syncEditedCard();
        });
        addSlider('Rot', -180, 180, 1, pObj.rot ?? 0, v => `${v}°`, v => {
          const e = ensureEditablePhotoObj(); if (!e) return; e.rot = v; syncEditedCard();
        });
      }
    } else if (sub === 'frame') {
      const target = state.editSide === 'back' ? state.back : state.front;
      FRAME_SLOTS.forEach(f => addOpt(f.name, '', target.photoFrame === f.id, '', () => {
        target.photoFrame = f.id;
        syncEditedCard(true);
        renderSubDrawer();
      }));
    } else if (sub === 'apply') {
      addBtn(`Only ${activeCard().label}`, 'blue', () => showToast(`Saved on ${activeCard().label}`));
      addBtn('Apply This Suit', 'violet', applyActivePhotoToSuit);
      addBtn('Apply All 52 Cards', 'teal', applyActivePhotoToAll);
    }
  }

  // ---- BOX (6 INDEPENDENT RECTANGLES!) ----
  else if (rail === 'box') {
    const bp = state.boxPanels[state.activeBoxPanel];
    if (sub === 'panel') {
      BOX_PANELS.forEach(p => addOpt(p.label, state.boxPanels[p.id].photo ? '★ Photo' : '', state.activeBoxPanel === p.id, 'amber', () => {
        state.activeBoxPanel = p.id;
        setViewMode('3d');
        scene3d?.focusBoxPanel(p.id);
        updateModeUI('box');
        renderSubDrawer();
      }));
      addBtn('Match All 6', 'amber', () => {
        for (const k of Object.keys(state.boxPanels)) {
          if (k === state.activeBoxPanel) continue;
          state.boxPanels[k].template = bp.template;
          state.boxPanels[k].palette = bp.palette;
          state.boxPanels[k].frame = bp.frame;
        }
        scene3d?.refreshBoxTextures(state);
        showToast('Matched template & colour on all 6 sides!');
      });
    } else if (sub === 'design') {
      TEMPLATES.forEach(t => addOpt(t.name, t.tag, bp.template === t.id, 'amber', () => {
        bp.template = t.id; scene3d?.refreshBoxTextures(state); renderSubDrawer(); if (state.viewMode === 'net') renderNetPreview();
      }));
    } else if (sub === 'frame') {
      FRAME_SLOTS.forEach(f => addOpt(f.name, '', bp.frame === f.id, 'amber', () => {
        bp.frame = f.id; scene3d?.refreshBoxTextures(state); renderSubDrawer(); if (state.viewMode === 'net') renderNetPreview();
      }));
    } else if (sub === 'photo') {
      addBtn(`＋ ${state.activeBoxPanel.toUpperCase()} Photo`, 'amber', () => $('boxPhotoInput').click());
      if (bp.photo) {
        addSlider('Zoom', 0.8, 2.4, 0.05, bp.photo.zoom ?? 1, v => `${Math.round(v * 100)}%`, v => {
          bp.photo.zoom = v; scene3d?.refreshBoxTextures(state); if (state.viewMode === 'net') renderNetPreview();
        });
        addBtn('Clear', 'coral', () => { bp.photo = null; scene3d?.refreshBoxTextures(state); renderSubDrawer(); if (state.viewMode === 'net') renderNetPreview(); });
      }
      addBtn('Open/Close Lid', 'blue', () => { setViewMode('3d'); scene3d?.toggleBoxLid(); updateModeUI('box'); });
    } else if (sub === 'text') {
      const i1 = document.createElement('input');
      i1.className = 'cd-input'; i1.maxLength = 22; i1.placeholder = `${state.activeBoxPanel} title`; i1.value = bp.title;
      i1.oninput = e => { bp.title = e.target.value; scene3d?.refreshBoxTextures(state); if (state.viewMode === 'net') renderNetPreview(); };
      const i2 = document.createElement('input');
      i2.className = 'cd-input'; i2.maxLength = 24; i2.placeholder = 'Subtitle'; i2.value = bp.sub;
      i2.oninput = e => { bp.sub = e.target.value; scene3d?.refreshBoxTextures(state); if (state.viewMode === 'net') renderNetPreview(); };
      body.append(i1, i2);
    } else if (sub === 'color') {
      addPalettes(bp.palette, id => {
        bp.palette = id; scene3d?.refreshBoxTextures(state); renderSubDrawer(); if (state.viewMode === 'net') renderNetPreview();
      });
    }
  }

  // ---- MAGIC ----
  else if (rail === 'magic') {
    if (sub === 'modes') {
      [['fan', 'Fan Arc'], ['stack', 'Stack'], ['spread', '52 Ribbon'], ['shuffle', 'Riffle Shuffle'], ['box', 'Box Pack']].forEach(([m, lbl]) => {
        addOpt(lbl, '', scene3d?.getMode() === m, 'teal', () => {
          setViewMode('3d');
          scene3d?.setMode(m, { autoPlay: true });
          updateModeUI(m);
          renderSubDrawer();
        });
      });
    } else {
      addBtn('Domino Wave Flip ↻', 'coral', () => { setViewMode('3d'); updateModeUI('spread'); scene3d?.triggerWaveFlip(); });
      addBtn('Pack 52 Top-Entry', 'amber', () => { setViewMode('3d'); scene3d?.setMode('box', { autoPlay: true }); updateModeUI('box'); });
      addBtn('Open / Close Lid', 'blue', () => { setViewMode('3d'); scene3d?.toggleBoxLid(); updateModeUI('box'); });
    }
  }
}

// ---------- DIRECT 2D PHOTO SLOT EDITOR (DRAG PAN + MAGNETIC CENTER SNAP!) ----------
function syncEditedCard(all = false) {
  if (all) {
    state.editSide === 'back' ? scene3d?.refreshAllBacks(state) : scene3d?.refreshAllFronts(state);
  } else {
    scene3d?.refreshSingleCard(activeCard().id, state);
  }
  renderEditCanvas();
  if (state.viewMode === 'grid') renderCardsGrid();
}

function applyActivePhotoToSuit() {
  const c = activeCard();
  const p = getActivePhotoObj(state.editSide, c);
  if (!p) return showToast('Upload a photo first');
  if (state.editSide === 'back') {
    state.backPhotos.bySuit[c.suit] = { ...p };
    delete state.backPhotos.byCard[c.id];
    scene3d?.refreshAllBacks(state);
    showToast(`Applied to all ${c.suit} cards!`);
  } else {
    cards.filter(x => x.suit === c.suit).forEach(x => { state.frontPhotos.byCard[x.id] = { ...p }; });
    scene3d?.refreshAllFronts(state);
    showToast(`Applied front photo to ${c.suit}!`);
  }
  renderEditCanvas();
}

function applyActivePhotoToAll() {
  const p = getActivePhotoObj(state.editSide);
  if (!p) return showToast('Upload a photo first');
  if (state.editSide === 'back') {
    state.backPhotos = { all: { ...p }, bySuit: {}, byCard: {} };
    scene3d?.refreshAllBacks(state);
  } else {
    state.frontPhotos = { all: { ...p }, byCard: {} };
    scene3d?.refreshAllFronts(state);
  }
  showToast(`Applied to ALL ${cards.length} cards!`);
  renderEditCanvas();
}

function renderEditCanvas() {
  const c = activeCard();
  $('editCardBadge').textContent = c.label;
  $('btnEditFront').classList.toggle('active', state.editSide === 'front');
  $('btnEditBack').classList.toggle('active', state.editSide === 'back');
  const src = state.editSide === 'back' ? renderCardBack(c, state, 420, 588) : renderCardFront(c, state, 420, 588);
  const dst = $('editCardCanvas');
  const ctx = dst.getContext('2d');
  ctx.clearRect(0, 0, dst.width, dst.height);
  ctx.drawImage(src, 0, 0);
}

// Drag-to-pan with Magnetic Center Snap guidelines!
const editCv = $('editCardCanvas');
let editDrag = null;
editCv.addEventListener('pointerdown', e => {
  const p = getActivePhotoObj(state.editSide);
  if (!p) return;
  e.preventDefault();
  editCv.setPointerCapture(e.pointerId);
  const owned = ensureEditablePhotoObj();
  editDrag = { sx: e.clientX, sy: e.clientY, ox: owned.panX ?? 0, oy: owned.panY ?? 0, p: owned };
});
editCv.addEventListener('pointermove', e => {
  if (!editDrag) return;
  const r = editCv.getBoundingClientRect();
  let nx = Math.max(-1, Math.min(1, editDrag.ox + ((e.clientX - editDrag.sx) / r.width) * 1.9));
  let ny = Math.max(-1, Math.min(1, editDrag.oy + ((e.clientY - editDrag.sy) / r.height) * 1.9));
  const snapX = Math.abs(nx) < 0.045;
  const snapY = Math.abs(ny) < 0.045;
  if (snapX) nx = 0;
  if (snapY) ny = 0;
  $('snapV').classList.toggle('hidden', !snapX);
  $('snapH').classList.toggle('hidden', !snapY);
  editDrag.p.panX = nx;
  editDrag.p.panY = ny;
  renderEditCanvas();
});
const endEditDrag = () => {
  if (!editDrag) return;
  editDrag = null;
  $('snapH').classList.add('hidden');
  $('snapV').classList.add('hidden');
  scene3d?.refreshSingleCard(activeCard().id, state);
};
editCv.addEventListener('pointerup', endEditDrag);
editCv.addEventListener('pointercancel', endEditDrag);

// ---------- VIEWS & BADGES ----------
function updateBadges() {
  const c = activeCard();
  $('activeCardBadge').textContent = `${c.label} · ${state.selectedIndex + 1}/${cards.length}`;
  $('editCardBadge').textContent = c.label;
  $('deckCountSub').textContent = `${cards.length} Cards · Tuck Box`;
}

function updateModeUI(m) {
  $('btnWaveQuick').classList.toggle('hidden', m === 'box');
  $('btnLidQuick').classList.toggle('hidden', m !== 'box');
  const lbl = { stack: 'Stack', fan: 'Fan', spread: 'Ribbon', shuffle: 'Shuffle', box: 'Tuck Box' }[m] || m;
  $('statusPill').textContent = `${lbl} · ${cards.length}`;
}

function setViewMode(vm) {
  state.viewMode = vm;
  $('view3dWrap').classList.toggle('hidden', vm !== '3d');
  $('viewEditWrap').classList.toggle('hidden', vm !== 'edit');
  $('viewGridWrap').classList.toggle('hidden', vm !== 'grid');
  $('viewNetWrap').classList.toggle('hidden', vm !== 'net');
  $('btnView3d').classList.toggle('active', vm === '3d');
  $('btnViewEdit').classList.toggle('active', vm === 'edit');
  $('btnViewGrid').classList.toggle('active', vm === 'grid');
  $('btnViewNet').classList.toggle('active', vm === 'net');
  if (vm === 'edit') renderEditCanvas();
  if (vm === 'grid') renderCardsGrid();
  if (vm === 'net') renderNetPreview();
}

function selectRail(railId) {
  state.activeRail = railId;
  state.drawerOpen = true;
  document.querySelectorAll('[data-rail]').forEach(b => b.classList.toggle('active', b.dataset.rail === railId));
  if (railId === 'edit') setViewMode('edit');
  else if (railId === 'box') { setViewMode('3d'); scene3d?.focusBoxPanel(state.activeBoxPanel); updateModeUI('box'); }
  renderSubDrawer();
}

function renderCardsGrid() {
  const grid = $('cardsGrid');
  grid.innerHTML = '';
  const list = cards.map((c, idx) => ({ c, idx })).filter(({ c }) => state.suitFilter === 'all' || c.suit === state.suitFilter);
  for (const { c, idx } of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cd-thumb ${idx === state.selectedIndex ? 'active' : ''}`;
    const cv = state.gridSide === 'back' ? renderCardBack(c, state, 140, 196) : renderCardFront(c, state, 140, 196);
    const hasCustom = !!(state.backPhotos.byCard[c.id] || state.frontPhotos.byCard[c.id]);
    const lbl = document.createElement('span'); lbl.textContent = c.label;
    btn.append(cv, lbl);
    if (hasCustom) {
      const tag = document.createElement('em'); tag.className = 'cd-thumb-badge'; tag.textContent = '★'; btn.append(tag);
    }
    btn.onclick = () => {
      state.selectedIndex = idx;
      state.editSide = state.gridSide;
      scene3d?.setSelectedIndex(idx, state.gridSide === 'back');
      updateBadges();
      setViewMode('edit');
      selectRail('edit');
    };
    grid.appendChild(btn);
  }
}

function renderNetPreview() {
  const net = renderBoxDieLineNet(state, 100);
  const dst = $('netPreviewCanvas');
  dst.width = net.width; dst.height = net.height;
  dst.getContext('2d').drawImage(net, 0, 0);
}

// ---------- EXPORT FINALE & MODAL ----------
function updateExportPreview() {
  const ex = state.export;
  document.querySelectorAll('[data-expside]').forEach(b => b.classList.toggle('active', b.dataset.expside === ex.side));
  $('expSheetSelect').classList.toggle('hidden', ex.side === 'box');
  $('expSheetNav').classList.toggle('hidden', ex.side === 'box');
  const dst = $('expPreviewCanvas');
  if (ex.side === 'box') {
    const net = renderBoxDieLineNet(state, 110);
    dst.width = net.width; dst.height = net.height;
    dst.getContext('2d').drawImage(net, 0, 0);
    $('expStats').textContent = `6-Side Poker Tuck Box Die-Line · ${cards.length}-Card Depth`;
    return;
  }
  const spec = PRINT_SHEETS[ex.sheetId];
  const pages = Math.ceil(cards.length / (spec.cols * spec.rows));
  ex.pageIdx = Math.min(ex.pageIdx, pages - 1);
  const cv = renderDeckSheet(cards, ex.sheetId, ex.pageIdx, ex.side, 64, (c, s, w, h) => s === 'back' ? renderCardBack(c, state, w, h) : renderCardFront(c, state, w, h), { cropMarks: ex.cropMarks });
  dst.width = cv.width; dst.height = cv.height;
  dst.getContext('2d').drawImage(cv, 0, 0);
  $('expStats').textContent = `${ex.side === 'back' ? 'Back (Duplex Mirrored)' : 'Front'} · Sheet ${ex.pageIdx + 1}/${pages}`;
  $('expPageLbl').textContent = `${ex.pageIdx + 1} / ${pages}`;
  $('expPrev').disabled = ex.pageIdx <= 0;
  $('expNext').disabled = ex.pageIdx >= pages - 1;
}

function openExportDialogNow() {
  $('finaleBanner').classList.add('hidden');
  clearTimeout(finaleTimer);
  updateExportPreview();
  if (!$('exportDialog').open) $('exportDialog').showModal();
}

function runExportFinale() {
  setViewMode('3d');
  $('finaleBanner').classList.remove('hidden');
  $('finaleText').textContent = `Folding Box & Dropping ${cards.length} Cards…`;
  scene3d?.setMode('box', {
    autoPlay: true,
    onComplete: () => {
      $('finaleText').textContent = `Packed ${cards.length} / ${cards.length} ✓`;
      finaleTimer = setTimeout(openExportDialogNow, 500);
    },
  });
  updateModeUI('box');
}

// ---------- EVENTS ----------
$('btnView3d').onclick = () => setViewMode('3d');
$('btnViewEdit').onclick = () => { setViewMode('edit'); selectRail('edit'); };
$('btnViewGrid').onclick = () => setViewMode('grid');
$('btnViewNet').onclick = () => setViewMode('net');

document.querySelectorAll('[data-rail]').forEach(b => b.onclick = () => selectRail(b.dataset.rail));
$('btnSubClose').onclick = () => { state.drawerOpen = false; renderSubDrawer(); };
$('btnSubReset').onclick = () => {
  if (state.activeRail === 'back') { state.backPhotos = { all: null, bySuit: {}, byCard: {} }; state.back.text = ''; scene3d?.refreshAllBacks(state); }
  else if (state.activeRail === 'front') { state.frontPhotos = { all: null, byCard: {} }; state.front.caption = ''; scene3d?.refreshAllFronts(state); }
  else if (state.activeRail === 'box') { state.boxPanels[state.activeBoxPanel].photo = null; scene3d?.refreshBoxTextures(state); }
  renderSubDrawer();
  if (state.viewMode === 'edit') renderEditCanvas();
  showToast('Reset section');
};

const stepCard = d => {
  state.selectedIndex = (state.selectedIndex + d + cards.length) % cards.length;
  scene3d?.setSelectedIndex(state.selectedIndex);
  updateBadges();
  if (state.viewMode === 'edit') renderEditCanvas();
};
$('btnPrevCard').onclick = () => stepCard(-1);
$('btnNextCard').onclick = () => stepCard(1);
$('btnEditPrev').onclick = () => stepCard(-1);
$('btnEditNext').onclick = () => stepCard(1);
$('btnFlipCard').onclick = () => scene3d?.flipSelectedCard();
$('btnEditFront').onclick = () => { state.editSide = 'front'; renderEditCanvas(); renderSubDrawer(); };
$('btnEditBack').onclick = () => { state.editSide = 'back'; renderEditCanvas(); renderSubDrawer(); };
$('btnEditDone').onclick = () => setViewMode('3d');

$('btnEditUpload').onclick = () => $('cardPhotoInput').click();
$('btnEditCenter').onclick = () => { const p = ensureEditablePhotoObj(); if (!p) return; p.panX = 0; p.panY = 0; p.rot = 0; syncEditedCard(); showToast('Centered!'); };
$('btnEditFit').onclick = () => { const p = ensureEditablePhotoObj(); if (!p) return; p.fit = p.fit === 'contain' ? 'cover' : 'contain'; syncEditedCard(); showToast(p.fit === 'contain' ? 'Fit inside' : 'Fill slot'); };
$('btnEditClear').onclick = () => {
  const c = activeCard();
  if (state.editSide === 'back') delete state.backPhotos.byCard[c.id];
  else delete state.frontPhotos.byCard[c.id];
  syncEditedCard();
  showToast('Cleared card photo');
};
$('btnApplyCard').onclick = () => showToast(`Kept on ${activeCard().label}`);
$('btnApplySuit').onclick = applyActivePhotoToSuit;
$('btnApplyAll').onclick = applyActivePhotoToAll;

$('cardPhotoInput').onchange = e => {
  const f = e.target.files?.[0]; e.target.value = '';
  if (!f) return;
  readImageFile(f, img => {
    const obj = { img, zoom: 1.0, panX: 0, panY: 0, rot: 0, fit: 'cover' };
    if (state.editSide === 'back') state.backPhotos.byCard[activeCard().id] = obj;
    else state.frontPhotos.byCard[activeCard().id] = obj;
    scene3d?.refreshSingleCard(activeCard().id, state);
    setViewMode('edit');
    selectRail('edit');
    showToast('Drag to pan · Tap Apply to All 52 if needed!');
  });
};
$('boxPhotoInput').onchange = e => {
  const f = e.target.files?.[0]; e.target.value = '';
  if (!f) return;
  readImageFile(f, img => {
    state.boxPanels[state.activeBoxPanel].photo = { img, zoom: 1.0, panX: 0, panY: 0, rot: 0, fit: 'cover' };
    scene3d?.refreshBoxTextures(state);
    setViewMode('3d');
    scene3d?.focusBoxPanel(state.activeBoxPanel);
    renderSubDrawer();
    showToast(`${state.activeBoxPanel} photo updated!`);
  });
};

$('btnWaveQuick').onclick = () => { updateModeUI('spread'); scene3d?.triggerWaveFlip(); showToast('Domino Wave Flip!'); };
$('btnLidQuick').onclick = () => scene3d?.toggleBoxLid();

$('btnGridFront').onclick = () => { state.gridSide = 'front'; $('btnGridFront').classList.add('active'); $('btnGridBack').classList.remove('active'); renderCardsGrid(); };
$('btnGridBack').onclick = () => { state.gridSide = 'back'; $('btnGridBack').classList.add('active'); $('btnGridFront').classList.remove('active'); renderCardsGrid(); };
$('suitFilterBar').querySelectorAll('[data-sfilter]').forEach(b => b.onclick = () => {
  state.suitFilter = b.dataset.sfilter;
  $('suitFilterBar').querySelectorAll('[data-sfilter]').forEach(x => x.classList.toggle('active', x === b));
  renderCardsGrid();
});

$('btnOpenExport').onclick = runExportFinale;
$('btnSkipFinale').onclick = openExportDialogNow;
$('btnCloseExport').onclick = () => $('exportDialog').close();
$('btnReplayPack').onclick = () => { $('exportDialog').close(); runExportFinale(); };
document.querySelectorAll('[data-expside]').forEach(b => b.onclick = () => { state.export.side = b.dataset.expside; state.export.pageIdx = 0; updateExportPreview(); });
$('expSheetSelect').onchange = e => { state.export.sheetId = e.target.value; state.export.pageIdx = 0; updateExportPreview(); };
$('chkCropMarks').onchange = e => { state.export.cropMarks = e.target.checked; updateExportPreview(); };
$('expPrev').onclick = () => { state.export.pageIdx = Math.max(0, state.export.pageIdx - 1); updateExportPreview(); };
$('expNext').onclick = () => { state.export.pageIdx++; updateExportPreview(); };

$('btnDlSheetPng').onclick = async () => {
  if (state.export.side === 'box') return $('btnDlBoxNetPng').click();
  showToast('Rendering 300 PPI PNG…');
  const cv = renderDeckSheet(cards, state.export.sheetId, state.export.pageIdx, state.export.side, 300, (c, s, w, h) => s === 'back' ? renderCardBack(c, state, w, h) : renderCardFront(c, state, w, h), { cropMarks: state.export.cropMarks });
  downloadBlob(await pngWithDpi(await new Promise(r => cv.toBlob(r, 'image/png')), 300), `CGC-Deck-${state.export.side}-${state.export.pageIdx + 1}-300dpi.png`);
};
$('btnDlBoxNetPng').onclick = async () => {
  showToast('Rendering Box Die-Line…');
  const cv = renderBoxDieLineNet(state, 300);
  downloadBlob(await pngWithDpi(await new Promise(r => cv.toBlob(r, 'image/png')), 300), `CGC-TuckBox-DieLine-300dpi.png`);
};
$('btnDlAllZip').onclick = async () => {
  showToast('Building full ZIP…');
  const spec = PRINT_SHEETS[state.export.sheetId];
  const pages = Math.ceil(cards.length / (spec.cols * spec.rows));
  const files = [];
  for (let i = 0; i < pages; i++) {
    const fCv = renderDeckSheet(cards, state.export.sheetId, i, 'front', 200, (c, s, w, h) => renderCardFront(c, state, w, h), { cropMarks: state.export.cropMarks });
    files.push({ name: `fronts-sheet-${i + 1}.png`, data: await pngWithDpi(await new Promise(r => fCv.toBlob(r, 'image/png')), 200) });
    const bCv = renderDeckSheet(cards, state.export.sheetId, i, 'back', 200, (c, s, w, h) => renderCardBack(c, state, w, h), { cropMarks: state.export.cropMarks });
    files.push({ name: `backs-sheet-${i + 1}-duplex.png`, data: await pngWithDpi(await new Promise(r => bCv.toBlob(r, 'image/png')), 200) });
  }
  const boxCv = renderBoxDieLineNet(state, 200);
  files.push({ name: 'tuck-box-dieline.png', data: await pngWithDpi(await new Promise(r => boxCv.toBlob(r, 'image/png')), 200) });
  await zipAndDownload(files, `CGC-Card-Deck-${cards.length}.zip`);
};

$('btnSnapPng').onclick = () => {
  const cv = $('sceneCanvas');
  const out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height;
  const ctx = out.getContext('2d');
  const g = ctx.createRadialGradient(out.width / 2, out.height * 0.4, 30, out.width / 2, out.height / 2, Math.max(out.width, out.height) * 0.65);
  g.addColorStop(0, '#fffdfb'); g.addColorStop(1, '#e3dad0');
  ctx.fillStyle = g; ctx.fillRect(0, 0, out.width, out.height); ctx.drawImage(cv, 0, 0);
  out.toBlob(b => b && downloadBlob(b, `CGC-CardDeck-${scene3d?.getMode() || 'fan'}.png`), 'image/png');
};
let recorder = null;
$('btnRecLoop').onclick = () => {
  if (recorder?.state === 'recording') return recorder.stop();
  const cv = $('sceneCanvas');
  if (!cv.captureStream || !window.MediaRecorder) return showToast('Recording unsupported');
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
  const chunks = [];
  recorder = new MediaRecorder(cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: 4_000_000 });
  recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
  recorder.onstop = () => { downloadBlob(new Blob(chunks, { type: mime }), 'CGC-CardDeck.webm'); $('btnRecLoop').textContent = '● Video'; $('btnRecLoop').classList.remove('rec'); };
  recorder.start(); $('btnRecLoop').textContent = '■ Stop'; $('btnRecLoop').classList.add('rec');
  setTimeout(() => recorder?.state === 'recording' && recorder.stop(), 4000);
};

// ---------- INIT ----------
scene3d = createDeckScene($('sceneCanvas'), {
  onCardSelect: idx => { state.selectedIndex = idx; updateBadges(); showToast(`Selected ${cards[idx].label}`); },
  onPackCount: (packed, total) => {
    if (scene3d?.getMode() === 'box') {
      $('statusPill').textContent = packed < total ? `Packing ${packed}/${total}` : `Packed ${total}/${total} ✓`;
      if (!$('finaleBanner').classList.contains('hidden')) {
        $('finaleText').textContent = packed < total ? `Top-Entry Filling ${packed} / ${total}…` : `Packed ${total} / ${total} ✓`;
      }
    }
  },
});
scene3d.rebuildDeck(cards, state);
updateBadges();
updateModeUI('fan');
renderSubDrawer();
