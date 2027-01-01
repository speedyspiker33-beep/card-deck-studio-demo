/* Card Deck Studio — Toy Block Controller
 * Connects deck state, per-card/suit/all photo uploads, 3D magician animations,
 * folding tuck box finale, All-Cards browser, Box Die-Line net, and 300 PPI Export.
 */
import {
  buildDeckCards,
  BACK_TEMPLATES,
  FRONT_STYLES,
  BOX_TEMPLATES,
  COLOR_PALETTES,
  FINISH_TYPES,
  PHOTO_FRAMES,
} from './deck-data.js?v=1';
import {
  renderCardFront,
  renderCardBack,
  renderBoxDieLineNet,
} from './card-renderer.js?v=2';
import {
  PRINT_SHEETS,
  renderDeckSheet,
  pngWithDpi,
  downloadBlob,
  zipAndDownload,
} from './export-engine.js?v=1';
import { createDeckScene } from './scene-3d.js?v=2';

const $ = id => document.getElementById(id);

const state = {
  includeJokers: false,
  finish: 'linen',
  viewMode: '3d', // '3d' | 'grid' | 'net'
  gridSide: 'front',
  suitFilter: 'all',
  selectedIndex: 0,
  backScope: 'all',  // 'all' | 'suit' | 'card'
  frontScope: 'card', // 'card' | 'all'
  back: {
    template: 'mandala',
    palette: 'navy',
    whiteBorder: true,
    photoFrame: 'rounded',
    photoZoom: 1.0,
    panX: 0,
    panY: 0,
    text: 'ROYAL 2027',
  },
  front: {
    style: 'royal',
    photoFrame: 'rounded',
    photoZoom: 1.0,
    caption: '',
  },
  box: {
    template: 'mandala',
    palette: 'navy',
    title: 'ROYAL DECK',
    subtitle: 'CUSTOM EDITION',
    footer: '52 PLAYING CARDS',
    spine: 'CITY GIFT STUDIO',
  },
  backPhotos: {
    all: null,
    bySuit: {},
    byCard: {},
  },
  frontPhotos: {
    all: null,
    byCard: {},
  },
  boxPhoto: null,
  export: {
    side: 'front', // 'front' | 'back' | 'box'
    sheetId: 's12x18',
    pageIdx: 0,
    cropMarks: true,
  },
};

let cards = buildDeckCards(state.includeJokers);
let scene3d = null;
let finaleTimer = null;

function activeCard() {
  return cards[state.selectedIndex] || cards[0];
}

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function renderCardForExport(card, side, w, h) {
  return side === 'back' ? renderCardBack(card, state, w, h) : renderCardFront(card, state, w, h);
}

// ---------- UI BUILDERS ----------
function buildOptionGrids() {
  // Back templates
  $('backTplGrid').innerHTML = BACK_TEMPLATES.map(t =>
    `<button class="cd-chip ${t.id === state.back.template ? 'active' : ''}" data-btpl="${t.id}" type="button" style="--cc:var(--violet);--cs:var(--violet-s)">${t.name}<small>${t.tag}</small></button>`
  ).join('');
  $('backTplGrid').querySelectorAll('[data-btpl]').forEach(b => b.onclick = () => {
    state.back.template = b.dataset.btpl;
    scene3d?.refreshAllBacks(state);
    buildOptionGrids();
    if (state.viewMode === 'grid') renderCardsGrid();
  });

  // Back palettes
  $('backPalRow').innerHTML = COLOR_PALETTES.map(p =>
    `<button class="cd-pal-btn ${p.id === state.back.palette ? 'active' : ''}" data-bpal="${p.id}" type="button" title="${p.name}" style="background:${p.primary};--foil:${p.foil}" aria-label="${p.name}"></button>`
  ).join('');
  $('backPalRow').querySelectorAll('[data-bpal]').forEach(b => b.onclick = () => {
    state.back.palette = b.dataset.bpal;
    scene3d?.refreshAllBacks(state);
    buildOptionGrids();
    if (state.viewMode === 'grid') renderCardsGrid();
  });

  // Back photo frames
  $('backFrameGrid').innerHTML = PHOTO_FRAMES.map(f =>
    `<button class="cd-chip ${f.id === state.back.photoFrame ? 'active' : ''}" data-bframe="${f.id}" type="button" style="--cc:var(--violet);--cs:var(--violet-s)">${f.name}</button>`
  ).join('');
  $('backFrameGrid').querySelectorAll('[data-bframe]').forEach(b => b.onclick = () => {
    state.back.photoFrame = b.dataset.bframe;
    scene3d?.refreshAllBacks(state);
    buildOptionGrids();
    if (state.viewMode === 'grid') renderCardsGrid();
  });

  // Front styles
  $('frontStyleGrid').innerHTML = FRONT_STYLES.map(s =>
    `<button class="cd-chip ${s.id === state.front.style ? 'active' : ''}" data-fstyle="${s.id}" type="button" style="--cc:var(--coral);--cs:var(--coral-s)">${s.name}</button>`
  ).join('');
  $('frontStyleGrid').querySelectorAll('[data-fstyle]').forEach(b => b.onclick = () => {
    state.front.style = b.dataset.fstyle;
    scene3d?.refreshAllFronts(state);
    buildOptionGrids();
    if (state.viewMode === 'grid') renderCardsGrid();
  });

  // Front photo frames
  $('frontFrameGrid').innerHTML = PHOTO_FRAMES.filter(f => f.id !== 'bleed').map(f =>
    `<button class="cd-chip ${f.id === state.front.photoFrame ? 'active' : ''}" data-fframe="${f.id}" type="button" style="--cc:var(--coral);--cs:var(--coral-s)">${f.name}</button>`
  ).join('');
  $('frontFrameGrid').querySelectorAll('[data-fframe]').forEach(b => b.onclick = () => {
    state.front.photoFrame = b.dataset.fframe;
    scene3d?.refreshAllFronts(state);
    buildOptionGrids();
    if (state.viewMode === 'grid') renderCardsGrid();
  });

  // Cardstock Finish
  $('finishGrid').innerHTML = FINISH_TYPES.map(f =>
    `<button class="cd-chip ${f.id === state.finish ? 'active' : ''}" data-fin="${f.id}" type="button" style="--cc:var(--teal);--cs:var(--teal-s)">${f.name.split(' ')[0]}</button>`
  ).join('');
  $('finishGrid').querySelectorAll('[data-fin]').forEach(b => b.onclick = () => {
    state.finish = b.dataset.fin;
    scene3d?.refreshAllFronts(state);
    scene3d?.refreshAllBacks(state);
    scene3d?.refreshBoxTextures(state);
    buildOptionGrids();
    if (state.viewMode === 'grid') renderCardsGrid();
  });

  // Box templates
  $('boxTplGrid').innerHTML = BOX_TEMPLATES.map(t =>
    `<button class="cd-chip ${t.id === state.box.template ? 'active' : ''}" data-boxtpl="${t.id}" type="button" style="--cc:var(--amber);--cs:var(--amber-s)">${t.name}</button>`
  ).join('');
  $('boxTplGrid').querySelectorAll('[data-boxtpl]').forEach(b => b.onclick = () => {
    state.box.template = b.dataset.boxtpl;
    scene3d?.refreshBoxTextures(state);
    buildOptionGrids();
    if (state.viewMode === 'net') renderNetPreview();
  });

  // Box palettes
  $('boxPalRow').innerHTML = COLOR_PALETTES.map(p =>
    `<button class="cd-pal-btn ${p.id === state.box.palette ? 'active' : ''}" data-boxpal="${p.id}" type="button" title="${p.name}" style="background:${p.primary};--foil:${p.foil}" aria-label="${p.name}"></button>`
  ).join('');
  $('boxPalRow').querySelectorAll('[data-boxpal]').forEach(b => b.onclick = () => {
    state.box.palette = b.dataset.boxpal;
    scene3d?.refreshBoxTextures(state);
    buildOptionGrids();
    if (state.viewMode === 'net') renderNetPreview();
  });
}

function updateCardBadge() {
  const c = activeCard();
  if (!c) return;
  $('activeCardBadge').textContent = `${c.label} · ${state.selectedIndex + 1}/${cards.length}`;
  $('deckCountSub').textContent = `${cards.length} Playing Cards · Tuck Box`;
  $('btnJumpJoker').classList.toggle('hidden', !state.includeJokers);
}

function updateModeButtons(m) {
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
  $('btnWaveFlip').classList.toggle('hidden', m === 'box');
  $('btnLidToggle').classList.toggle('hidden', m !== 'box');
  const label = { stack: 'Stack', fan: 'Fan', spread: '52 Ribbon Spread', shuffle: 'Riffle Shuffle', box: 'Tuck Box' }[m] || m;
  $('statusPill').textContent = `${label} · ${cards.length} Cards`;
}

function setMode(m, opts) {
  scene3d?.setMode(m, opts);
  updateModeButtons(m);
}

function setViewMode(vm) {
  state.viewMode = vm;
  $('view3dWrap').classList.toggle('hidden', vm !== '3d');
  $('viewGridWrap').classList.toggle('hidden', vm !== 'grid');
  $('viewNetWrap').classList.toggle('hidden', vm !== 'net');
  $('btnView3d').classList.toggle('active', vm === '3d');
  $('btnViewGrid').classList.toggle('active', vm === 'grid');
  $('btnViewNet').classList.toggle('active', vm === 'net');
  if (vm === 'grid') renderCardsGrid();
  if (vm === 'net') renderNetPreview();
}

function renderCardsGrid() {
  const grid = $('cardsGrid');
  grid.innerHTML = '';
  const filtered = cards.map((c, idx) => ({ c, idx }))
    .filter(({ c }) => state.suitFilter === 'all' || c.suit === state.suitFilter);

  for (const { c, idx } of filtered) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cd-thumb ${idx === state.selectedIndex ? 'active' : ''}`;
    const cv = state.gridSide === 'back'
      ? renderCardBack(c, state, 140, 196)
      : renderCardFront(c, state, 140, 196);
    const lbl = document.createElement('span');
    lbl.textContent = c.label;
    btn.append(cv, lbl);
    btn.onclick = () => {
      state.selectedIndex = idx;
      scene3d?.setSelectedIndex(idx, state.gridSide === 'back');
      updateCardBadge();
      setViewMode('3d');
      setMode('stack');
      showToast(`Selected ${c.label} — ready to customize!`);
    };
    grid.appendChild(btn);
  }
}

function renderNetPreview() {
  const netCv = renderBoxDieLineNet(state, 100);
  const dst = $('netPreviewCanvas');
  dst.width = netCv.width;
  dst.height = netCv.height;
  dst.getContext('2d').drawImage(netCv, 0, 0);
}

// ---------- EXPORT FINALE ANIMATION + MODAL ----------
function updateExportPreview() {
  const ex = state.export;
  document.querySelectorAll('[data-expside]').forEach(b => b.classList.toggle('active', b.dataset.expside === ex.side));
  $('expSheetRow').classList.toggle('hidden', ex.side === 'box');
  $('expSheetNav').classList.toggle('hidden', ex.side === 'box');

  const dst = $('expPreviewCanvas');
  if (ex.side === 'box') {
    const netCv = renderBoxDieLineNet(state, 110);
    dst.width = netCv.width;
    dst.height = netCv.height;
    dst.getContext('2d').drawImage(netCv, 0, 0);
    $('expStats').textContent = `Poker Tuck Box Flat Net · ${state.includeJokers ? '54' : '52'}-Card Depth · Cut + Crease Lines`;
    return;
  }

  const spec = PRINT_SHEETS[ex.sheetId];
  const totalPages = Math.ceil(cards.length / (spec.cols * spec.rows));
  ex.pageIdx = Math.min(ex.pageIdx, totalPages - 1);

  const sheetCv = renderDeckSheet(cards, ex.sheetId, ex.pageIdx, ex.side, 64, renderCardForExport, { cropMarks: ex.cropMarks });
  dst.width = sheetCv.width;
  dst.height = sheetCv.height;
  dst.getContext('2d').drawImage(sheetCv, 0, 0);

  $('expStats').textContent = `${ex.side === 'back' ? 'Back (Duplex Mirrored)' : 'Front'} Sheet ${ex.pageIdx + 1}/${totalPages} · ${spec.name} · ${cards.length} Cards`;
  $('expPageLbl').textContent = `Sheet ${ex.pageIdx + 1} / ${totalPages}`;
  $('expPrev').disabled = ex.pageIdx <= 0;
  $('expNext').disabled = ex.pageIdx >= totalPages - 1;
}

function openExportDialogNow() {
  $('finaleBanner').classList.add('hidden');
  clearTimeout(finaleTimer);
  updateExportPreview();
  if (!$('exportDialog').open) $('exportDialog').showModal();
}

function runExportWithBoxFinale() {
  setViewMode('3d');
  $('finaleBanner').classList.remove('hidden');
  $('finaleText').textContent = `Folding Box & Filling ${cards.length} Cards…`;
  setMode('box', {
    autoPlay: true,
    onComplete: () => {
      $('finaleText').textContent = `Packed ${cards.length} / ${cards.length} Cards!`;
      finaleTimer = setTimeout(openExportDialogNow, 450);
    },
  });
}

// ---------- PHOTO UPLOAD HELPER ----------
function readImageFile(file, cb) {
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => cb(im);
    im.src = r.result;
  };
  r.readAsDataURL(file);
}

// ---------- EVENT BINDINGS ----------
$('btnView3d').onclick = () => setViewMode('3d');
$('btnViewGrid').onclick = () => setViewMode('grid');
$('btnViewNet').onclick = () => setViewMode('net');

$('btnOpenExport').onclick = runExportWithBoxFinale;
$('btnSkipFinale').onclick = openExportDialogNow;
$('btnCloseExport').onclick = () => $('exportDialog').close();

$('btnPrevCard').onclick = () => {
  state.selectedIndex = (state.selectedIndex - 1 + cards.length) % cards.length;
  scene3d?.setSelectedIndex(state.selectedIndex);
  updateCardBadge();
};
$('btnNextCard').onclick = () => {
  state.selectedIndex = (state.selectedIndex + 1) % cards.length;
  scene3d?.setSelectedIndex(state.selectedIndex);
  updateCardBadge();
};
$('btnFlipCard').onclick = () => scene3d?.flipSelectedCard();

document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
  setMode(b.dataset.mode);
  if (b.dataset.mode === 'box') showToast(`Packing ${cards.length} cards into Tuck Box!`);
});
$('btnWaveFlip').onclick = () => {
  updateModeButtons('spread');
  scene3d?.triggerWaveFlip();
  showToast('Domino Wave Flip!');
};
$('btnLidToggle').onclick = () => scene3d?.toggleBoxLid();

// Tabs & Mobile Drawer
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
  document.querySelectorAll('[data-tab]').forEach(t => t.classList.toggle('active', t === b));
  document.querySelectorAll('.cd-pane').forEach(p => p.classList.toggle('active', p.id === 'pane-' + b.dataset.tab));
  $('inspector').classList.remove('collapsed');
});
$('drawerToggle').onclick = () => {
  const c = $('inspector').classList.toggle('collapsed');
  $('drawerToggle').textContent = c ? '⌃' : '⌄';
};

// Grid Controls
$('btnGridFront').onclick = () => { state.gridSide = 'front'; $('btnGridFront').classList.add('active'); $('btnGridBack').classList.remove('active'); renderCardsGrid(); };
$('btnGridBack').onclick = () => { state.gridSide = 'back'; $('btnGridBack').classList.add('active'); $('btnGridFront').classList.remove('active'); renderCardsGrid(); };
$('suitFilterBar').querySelectorAll('[data-sfilter]').forEach(b => b.onclick = () => {
  state.suitFilter = b.dataset.sfilter;
  $('suitFilterBar').querySelectorAll('[data-sfilter]').forEach(x => x.classList.toggle('active', x === b));
  renderCardsGrid();
});

// Back Controls
$('chkWhiteBorder').onchange = e => { state.back.whiteBorder = e.target.checked; scene3d?.refreshAllBacks(state); };
document.querySelectorAll('[data-bscope]').forEach(b => b.onclick = () => {
  state.backScope = b.dataset.bscope;
  document.querySelectorAll('[data-bscope]').forEach(x => x.classList.toggle('active', x === b));
});
$('btnUploadBackPhoto').onclick = () => $('backPhotoInput').click();
$('backPhotoInput').onchange = e => {
  const f = e.target.files?.[0]; e.target.value = '';
  if (!f) return;
  readImageFile(f, img => {
    const c = activeCard();
    if (state.backScope === 'all') {
      state.backPhotos.all = img;
      state.backPhotos.bySuit = {};
      state.backPhotos.byCard = {};
      scene3d?.refreshAllBacks(state);
      showToast(`Back photo applied to all ${cards.length} cards!`);
    } else if (state.backScope === 'suit') {
      state.backPhotos.bySuit[c.suit] = img;
      scene3d?.refreshAllBacks(state);
      showToast(`Back photo applied to ${c.suit} suit!`);
    } else {
      state.backPhotos.byCard[c.id] = img;
      scene3d?.refreshSingleCard(c.id, state);
      showToast(`Back photo applied to ${c.label} only!`);
    }
    scene3d?.setSelectedIndex(state.selectedIndex, true);
    if (state.viewMode === 'grid') renderCardsGrid();
  });
};
$('btnClearBackPhoto').onclick = () => {
  const c = activeCard();
  if (state.backScope === 'all') { state.backPhotos.all = null; state.backPhotos.bySuit = {}; state.backPhotos.byCard = {}; }
  else if (state.backScope === 'suit') delete state.backPhotos.bySuit[c.suit];
  else delete state.backPhotos.byCard[c.id];
  scene3d?.refreshAllBacks(state);
  if (state.viewMode === 'grid') renderCardsGrid();
  showToast('Back photo cleared');
};
$('slBackZoom').oninput = e => {
  state.back.photoZoom = +e.target.value;
  $('valBackZoom').textContent = Math.round(state.back.photoZoom * 100) + '%';
  scene3d?.refreshAllBacks(state);
};
$('inpBackText').oninput = e => {
  state.back.text = e.target.value;
  scene3d?.refreshAllBacks(state);
};

// Front Controls
document.querySelectorAll('[data-jump]').forEach(b => b.onclick = () => {
  const idx = cards.findIndex(c => c.id === b.dataset.jump);
  if (idx >= 0) {
    state.selectedIndex = idx;
    scene3d?.setSelectedIndex(idx, false);
    updateCardBadge();
    if (state.viewMode !== '3d') setViewMode('3d');
    if (scene3d?.getMode() === 'box') setMode('stack');
    showToast(`Inspecting ${cards[idx].label}`);
  }
});
$('chkJokers').onchange = e => {
  state.includeJokers = e.target.checked;
  cards = buildDeckCards(state.includeJokers);
  state.box.footer = `${cards.length} PLAYING CARDS`;
  $('inpBoxFooter').value = state.box.footer;
  scene3d?.rebuildDeck(cards, state);
  updateCardBadge();
  updateModeButtons(scene3d?.getMode() || 'fan');
  if (state.viewMode === 'grid') renderCardsGrid();
  showToast(state.includeJokers ? '54-Card Deck (with 2 Jokers)' : '52-Card Standard Deck');
};
document.querySelectorAll('[data-fscope]').forEach(b => b.onclick = () => {
  state.frontScope = b.dataset.fscope;
  document.querySelectorAll('[data-fscope]').forEach(x => x.classList.toggle('active', x === b));
});
$('btnUploadFrontPhoto').onclick = () => $('frontPhotoInput').click();
$('frontPhotoInput').onchange = e => {
  const f = e.target.files?.[0]; e.target.value = '';
  if (!f) return;
  readImageFile(f, img => {
    const c = activeCard();
    if (state.frontScope === 'all') {
      state.frontPhotos.all = img;
      scene3d?.refreshAllFronts(state);
      showToast(`Center photo applied to all ${cards.length} fronts!`);
    } else {
      state.frontPhotos.byCard[c.id] = img;
      scene3d?.refreshSingleCard(c.id, state);
      showToast(`Center photo added to ${c.label}!`);
    }
    scene3d?.setSelectedIndex(state.selectedIndex, false);
    if (state.viewMode === 'grid') renderCardsGrid();
  });
};
$('btnClearFrontPhoto').onclick = () => {
  const c = activeCard();
  if (state.frontScope === 'all') { state.frontPhotos.all = null; state.frontPhotos.byCard = {}; scene3d?.refreshAllFronts(state); }
  else { delete state.frontPhotos.byCard[c.id]; scene3d?.refreshSingleCard(c.id, state); }
  if (state.viewMode === 'grid') renderCardsGrid();
  showToast('Front photo removed');
};
$('slFrontZoom').oninput = e => {
  state.front.photoZoom = +e.target.value;
  $('valFrontZoom').textContent = Math.round(state.front.photoZoom * 100) + '%';
  scene3d?.refreshAllFronts(state);
};
$('inpFrontCaption').oninput = e => {
  state.front.caption = e.target.value;
  scene3d?.refreshAllFronts(state);
};

// Box Controls
const syncBoxText = () => { scene3d?.refreshBoxTextures(state); if (state.viewMode === 'net') renderNetPreview(); };
$('inpBoxTitle').oninput = e => { state.box.title = e.target.value; syncBoxText(); };
$('inpBoxSub').oninput = e => { state.box.subtitle = e.target.value; syncBoxText(); };
$('inpBoxFooter').oninput = e => { state.box.footer = e.target.value; syncBoxText(); };
$('inpBoxSpine').oninput = e => { state.box.spine = e.target.value; syncBoxText(); };
$('btnPackNow').onclick = () => { setViewMode('3d'); setMode('box', { autoPlay: true }); };
$('btnBoxLidSide').onclick = () => { setViewMode('3d'); scene3d?.toggleBoxLid(); updateModeButtons('box'); };
$('btnUploadBoxPhoto').onclick = () => $('boxPhotoInput').click();
$('boxPhotoInput').onchange = e => {
  const f = e.target.files?.[0]; e.target.value = '';
  if (!f) return;
  readImageFile(f, img => { state.boxPhoto = img; syncBoxText(); setViewMode('3d'); scene3d?.toggleBoxLid(); updateModeButtons('box'); showToast('Box photo updated!'); });
};
$('btnClearBoxPhoto').onclick = () => { state.boxPhoto = null; syncBoxText(); showToast('Box photo removed'); };

// Magic Tab Quick Triggers
document.querySelectorAll('[data-magic]').forEach(b => b.onclick = () => {
  setViewMode('3d');
  setMode(b.dataset.magic);
});
$('btnMagicWave').onclick = () => { setViewMode('3d'); updateModeButtons('spread'); scene3d?.triggerWaveFlip(); };
$('btnMagicPack').onclick = () => { setViewMode('3d'); setMode('box', { autoPlay: true }); };

// Export Modal Bindings
document.querySelectorAll('[data-expside]').forEach(b => b.onclick = () => { state.export.side = b.dataset.expside; state.export.pageIdx = 0; updateExportPreview(); });
$('expSheetSelect').onchange = e => { state.export.sheetId = e.target.value; state.export.pageIdx = 0; updateExportPreview(); };
$('chkCropMarks').onchange = e => { state.export.cropMarks = e.target.checked; updateExportPreview(); };
$('expPrev').onclick = () => { state.export.pageIdx = Math.max(0, state.export.pageIdx - 1); updateExportPreview(); };
$('expNext').onclick = () => { state.export.pageIdx++; updateExportPreview(); };
$('btnReplayPack').onclick = () => { $('exportDialog').close(); runExportWithBoxFinale(); };

$('btnDlSheetPng').onclick = async () => {
  if (state.export.side === 'box') return $('btnDlBoxNetPng').click();
  showToast('Rendering 300 PPI print sheet…');
  const cv = renderDeckSheet(cards, state.export.sheetId, state.export.pageIdx, state.export.side, 300, renderCardForExport, { cropMarks: state.export.cropMarks });
  const raw = await new Promise(r => cv.toBlob(r, 'image/png'));
  downloadBlob(await pngWithDpi(raw, 300), `CGC-Deck-${state.export.side}-sheet-${state.export.pageIdx + 1}-300dpi.png`);
  showToast('Saved 300 PPI Sheet PNG');
};
$('btnDlBoxNetPng').onclick = async () => {
  showToast('Rendering Box Die-Line 300 PPI…');
  const cv = renderBoxDieLineNet(state, 300);
  const raw = await new Promise(r => cv.toBlob(r, 'image/png'));
  downloadBlob(await pngWithDpi(raw, 300), `CGC-TuckBox-DieLine-300dpi.png`);
  showToast('Saved Box Die-Line PNG');
};
$('btnDlAllZip').onclick = async () => {
  showToast('Building full production ZIP…');
  const spec = PRINT_SHEETS[state.export.sheetId];
  const totalPages = Math.ceil(cards.length / (spec.cols * spec.rows));
  const files = [];
  const dpi = 200;
  for (let i = 0; i < totalPages; i++) {
    const fCv = renderDeckSheet(cards, state.export.sheetId, i, 'front', dpi, renderCardForExport, { cropMarks: state.export.cropMarks });
    files.push({ name: `fronts-sheet-${i + 1}.png`, data: await pngWithDpi(await new Promise(r => fCv.toBlob(r, 'image/png')), dpi) });
    const bCv = renderDeckSheet(cards, state.export.sheetId, i, 'back', dpi, renderCardForExport, { cropMarks: state.export.cropMarks });
    files.push({ name: `backs-sheet-${i + 1}-duplex.png`, data: await pngWithDpi(await new Promise(r => bCv.toBlob(r, 'image/png')), dpi) });
  }
  const boxCv = renderBoxDieLineNet(state, 200);
  files.push({ name: 'tuck-box-dieline.png', data: await pngWithDpi(await new Promise(r => boxCv.toBlob(r, 'image/png')), 200) });
  files.push({ name: 'README.txt', data: `City Gift Card Deck Studio\nDeck: ${cards.length} Poker Cards (2.5 x 3.5 in)\nSheet: ${spec.name}\nDPI: 200 PPI pHYs tagged\nNote: Back sheets are column-mirrored for duplex printing.\n` });
  await zipAndDownload(files, `CGC-Playing-Deck-${cards.length}-Cards.zip`);
  showToast('Complete Deck ZIP downloaded!');
};

// Snapshot PNG & 4s WebM Video Loop
$('btnSnapPng').onclick = () => {
  const cv = $('sceneCanvas');
  const out = document.createElement('canvas');
  out.width = cv.width; out.height = cv.height;
  const ctx = out.getContext('2d');
  const g = ctx.createRadialGradient(out.width / 2, out.height * 0.42, 40, out.width / 2, out.height / 2, Math.max(out.width, out.height) * 0.65);
  g.addColorStop(0, '#fffdfb'); g.addColorStop(1, '#e4dcd0');
  ctx.fillStyle = g; ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(cv, 0, 0);
  out.toBlob(b => b && downloadBlob(b, `CGC-CardDeck-${scene3d?.getMode() || 'fan'}.png`), 'image/png');
  showToast('Saved 3D deck snapshot');
};
let recorder = null;
$('btnRecLoop').onclick = () => {
  if (recorder?.state === 'recording') { recorder.stop(); return; }
  const cv = $('sceneCanvas');
  if (!cv.captureStream || !window.MediaRecorder) return showToast('Recording unsupported');
  const stream = cv.captureStream(30);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
  const chunks = [];
  recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
  recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
  recorder.onstop = () => {
    downloadBlob(new Blob(chunks, { type: mime }), `CGC-CardDeck-${scene3d?.getMode() || 'magic'}.webm`);
    $('btnRecLoop').textContent = '● Video';
    $('btnRecLoop').classList.remove('rec');
    showToast('Saved 4s deck animation video');
  };
  recorder.start();
  $('btnRecLoop').textContent = '■ Stop';
  $('btnRecLoop').classList.add('rec');
  setTimeout(() => recorder?.state === 'recording' && recorder.stop(), 4000);
};

// ---------- INIT ----------
$('inpBackText').value = state.back.text;
buildOptionGrids();
updateCardBadge();

scene3d = createDeckScene($('sceneCanvas'), {
  onCardSelect: idx => {
    state.selectedIndex = idx;
    updateCardBadge();
    showToast(`Selected ${cards[idx].label}`);
  },
  onPackCount: (packed, total) => {
    if (scene3d?.getMode() === 'box') {
      $('statusPill').textContent = packed < total ? `Packing ${packed} / ${total}…` : `Packed ${total} / ${total} ✓`;
      if (!$('finaleBanner').classList.contains('hidden')) {
        $('finaleText').textContent = packed < total ? `Folding Box & Filling ${packed} / ${total} Cards…` : `Packed ${total} / ${total} Cards!`;
      }
    }
  },
});
scene3d.rebuildDeck(cards, state);
setMode('fan');
