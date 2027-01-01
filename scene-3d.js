/* Three.js r128 3D Playing Card Deck + Articulated Folding Tuck Box Engine
 * Supports:
 *  - 52 or 54 rounded 3D playing cards (front, back, white cardstock edge, click-to-select)
 *  - Hinged folding Poker Tuck Box (back, left, right, front, bottom, dust flaps, top lid + tuck tab)
 *  - Funky animations:
 *      'stack'   — Neat inspectable deck (selected card pops up)
 *      'fan'     — Magician hand fan arc
 *      'spread'  — Wide 52-card ribbon table spread + domino Wave Flip!
 *      'shuffle' — Continuous 3D riffle split, interleave & cascade shuffle
 *      'box'     — Folding box + 52 cards sliding inside one-by-one + lid closing!
 */
import { FINISH_TYPES, COLOR_PALETTES } from './deck-data.js?v=1';
import { renderCardFront, renderCardBack, renderBoxPanel } from './card-renderer.js?v=2';

const T = window.THREE;

const CARD_W = 1.0;
const CARD_H = 1.4;
const CARD_T = 0.012;

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

function buildCardCornerAlpha() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 358;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, cv.width, cv.height);
  const r = 14;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.arcTo(cv.width, 0, cv.width, cv.height, r);
  ctx.arcTo(cv.width, cv.height, 0, cv.height, r);
  ctx.arcTo(0, cv.height, 0, 0, r);
  ctx.arcTo(0, 0, cv.width, 0, r);
  ctx.closePath();
  ctx.fill();
  return new T.CanvasTexture(cv);
}

function buildStudioEnv(renderer) {
  if (!T.PMREMGenerator) return null;
  const pmrem = new T.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const es = new T.Scene();
  es.background = new T.Color(0xf6f2ea);
  const panel = (w, h, col, pos) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    es.add(m);
  };
  panel(12, 12, 0xffffff, [0, 8, 2]);
  panel(10, 8, 0xf1f5ff, [-8, 3, 5]);
  panel(8, 8, 0xfff5e6, [8, 2, 5]);
  panel(14, 4, 0xffffff, [0, 4, -8]);
  const rt = pmrem.fromScene(es, 0.04);
  pmrem.dispose();
  es.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  return rt.texture;
}

function makeShadowTex() {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 118);
  g.addColorStop(0, 'rgba(34,29,42,0.28)');
  g.addColorStop(0.55, 'rgba(34,29,42,0.10)');
  g.addColorStop(1, 'rgba(34,29,42,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new T.CanvasTexture(cv);
}

export function createDeckScene(canvas, callbacks = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if (T.sRGBEncoding) renderer.outputEncoding = T.sRGBEncoding;
  if (T.ACESFilmicToneMapping) {
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  const env = buildStudioEnv(renderer);
  if (env) scene.environment = env;

  const camera = new T.PerspectiveCamera(34, 1, 0.1, 100);
  let camYaw = 0.0, camPitch = 0.06, camDist = 6.9;
  let targetYaw = camYaw, targetPitch = camPitch, targetDist = camDist;
  let camTargetY = 0.15;

  scene.add(new T.HemisphereLight(0xffffff, 0xbab1a6, 0.72));
  const key = new T.DirectionalLight(0xfff9f0, 1.45);
  key.position.set(3.5, 6.2, 5.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -6; key.shadow.camera.right = 6;
  key.shadow.camera.top = 5; key.shadow.camera.bottom = -5;
  scene.add(key);

  const rim = new T.DirectionalLight(0xeef3ff, 0.65);
  rim.position.set(-4.5, 3.0, -4.5);
  scene.add(rim);

  const shadowMat = new T.MeshBasicMaterial({ map: makeShadowTex(), transparent: true, opacity: 0.78, depthWrite: false });
  const shadowPlane = new T.Mesh(new T.PlaneGeometry(5.8, 3.4), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.25;
  scene.add(shadowPlane);

  const world = new T.Group();
  scene.add(world);

  // Shared thin card geometry + corner alpha mask
  const cardGeo = new T.BoxGeometry(CARD_W, CARD_H, CARD_T);
  const cornerAlpha = buildCardCornerAlpha();
  const edgeMat = new T.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.85, metalness: 0.0 });

  // Card meshes & per-card animation states
  const cardsGroup = new T.Group();
  world.add(cardsGroup);
  let cardItems = []; // { mesh, frontMat, backMat, card, curPos, curRot, targetPos, targetRot, flipped }
  let currentState = null;
  let selectedIdx = 0;

  // Animation state
  let mode = 'fan'; // 'stack' | 'fan' | 'spread' | 'shuffle' | 'box'
  let waveActive = false;
  let waveTime = 0;
  let waveTargetFlip = true;
  let shuffleTime = 0;
  let packTime = 0;
  let packPlaying = false;
  let packTarget = 1; // 0 = open/flat, 1 = packed & closed
  let packProgress = 0;
  let boxOpenAmount = 0.0; // 0 = closed, 1 = lid open
  let packDoneCb = null;
  let lastPackedCount = -1;

  // Articulated 3D Folding Tuck Box
  const BOX_W = 1.07;
  const BOX_H = 1.48;
  const BOX_D = 0.70;
  const boxGroup = new T.Group();
  world.add(boxGroup);

  const boxMats = {
    front:  new T.MeshStandardMaterial({ roughness: 0.58, metalness: 0.06, side: T.DoubleSide }),
    back:   new T.MeshStandardMaterial({ roughness: 0.58, metalness: 0.06, side: T.DoubleSide }),
    left:   new T.MeshStandardMaterial({ roughness: 0.58, metalness: 0.06, side: T.DoubleSide }),
    right:  new T.MeshStandardMaterial({ roughness: 0.58, metalness: 0.06, side: T.DoubleSide }),
    top:    new T.MeshStandardMaterial({ roughness: 0.58, metalness: 0.06, side: T.DoubleSide }),
    bottom: new T.MeshStandardMaterial({ roughness: 0.58, metalness: 0.06, side: T.DoubleSide }),
    inner:  new T.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.9, side: T.DoubleSide }),
  };

  function makePanel(w, h, mat, ox = 0, oy = 0, oz = 0) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(ox, oy, oz);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Hinge hierarchy anchored on Back Panel (lies at z = -BOX_D/2 when assembled)
  const backWall = new T.Group();
  boxGroup.add(backWall);
  const backArt = makePanel(BOX_W, BOX_H, boxMats.back, 0, 0, 0);
  backArt.rotation.y = Math.PI; // face outward toward -Z!
  backWall.add(backArt);

  const leftHinge = new T.Group();
  leftHinge.position.set(-BOX_W / 2, 0, 0);
  backWall.add(leftHinge);
  const leftWall = makePanel(BOX_D, BOX_H, boxMats.left, -BOX_D / 2, 0, 0);
  leftWall.rotation.y = Math.PI;
  leftHinge.add(leftWall);

  const rightHinge = new T.Group();
  rightHinge.position.set(BOX_W / 2, 0, 0);
  backWall.add(rightHinge);
  const rightWall = makePanel(BOX_D, BOX_H, boxMats.right, BOX_D / 2, 0, 0);
  rightWall.rotation.y = Math.PI;
  rightHinge.add(rightWall);

  // Front Panel hinged on Right Wall outer edge
  const frontHinge = new T.Group();
  frontHinge.position.set(BOX_D, 0, 0);
  rightHinge.add(frontHinge);
  const frontWall = makePanel(BOX_W, BOX_H, boxMats.front, BOX_W / 2, 0, 0);
  frontWall.rotation.y = Math.PI;
  frontHinge.add(frontWall);

  // Bottom Flap hinged on Back Panel bottom edge
  const bottomHinge = new T.Group();
  bottomHinge.position.set(0, -BOX_H / 2, 0);
  backWall.add(bottomHinge);
  const bottomWall = makePanel(BOX_W, BOX_D, boxMats.bottom, 0, -BOX_D / 2, 0);
  bottomWall.rotation.x = Math.PI;
  bottomHinge.add(bottomWall);

  // Top Dust Flaps on Left & Right Walls (offset slightly below top edge so they sit cleanly UNDER the lid)
  const leftDustHinge = new T.Group();
  leftDustHinge.position.set(-BOX_D / 2, BOX_H / 2 - 0.025, 0);
  leftHinge.add(leftDustHinge);
  leftDustHinge.add(makePanel(BOX_D * 0.90, BOX_D * 0.56, boxMats.inner, 0, BOX_D * 0.28, 0));

  const rightDustHinge = new T.Group();
  rightDustHinge.position.set(BOX_D / 2, BOX_H / 2 - 0.025, 0);
  rightHinge.add(rightDustHinge);
  rightDustHinge.add(makePanel(BOX_D * 0.90, BOX_D * 0.56, boxMats.inner, 0, BOX_D * 0.28, 0));

  // Top Lid + Tuck Tab hinged on Back Panel top edge (raised +0.008 above dust flaps)
  const topHinge = new T.Group();
  topHinge.position.set(0, BOX_H / 2 + 0.008, 0);
  backWall.add(topHinge);
  const topLid = makePanel(BOX_W, BOX_D, boxMats.top, 0, BOX_D / 2, 0);
  topLid.rotation.x = Math.PI;
  topHinge.add(topLid);

  const tuckHinge = new T.Group();
  // Slightly short of BOX_D so when topHinge rotates +90°, the crease sits inside frontWall and tab drops straight DOWN inside!
  tuckHinge.position.set(0, BOX_D - 0.035, 0);
  topHinge.add(tuckHinge);
  const tuckTab = makePanel(BOX_W * 0.88, 0.24, boxMats.inner, 0, 0.12, 0);
  tuckTab.rotation.x = Math.PI;
  tuckHinge.add(tuckTab);

  // Orient Box nicely inside boxGroup
  boxGroup.position.set(0, 0, 0);
  boxGroup.visible = false;

  // Apply hinged fold angles (fold: 0=flat net, 1=assembled 3D box; lidOpen: 0=shut, 1=open)
  function applyBoxFold(fold, lidOpen) {
    const f = clamp01(fold);
    const l = clamp01(lidOpen);
    leftHinge.rotation.y = Math.PI / 2 * f;
    rightHinge.rotation.y = -Math.PI / 2 * f;
    frontHinge.rotation.y = -Math.PI / 2 * f;
    bottomHinge.rotation.x = -Math.PI / 2 * f;
    const dustAng = (1 - l * 0.88) * (Math.PI / 2 * f);
    leftDustHinge.rotation.x = dustAng;
    rightDustHinge.rotation.x = dustAng;
    topHinge.rotation.x = (Math.PI / 2 * f) - l * 1.68;
    tuckHinge.rotation.x = (Math.PI / 2 * f) * (1 - l * 0.85);
    backWall.position.set(0, 0, -BOX_D / 2 * f);
  }
  applyBoxFold(1, 0);

  function getFinish() {
    const fId = currentState?.finish || 'linen';
    return FINISH_TYPES.find(f => f.id === fId) || FINISH_TYPES[0];
  }

  function updateTextureOnMat(mat, cv) {
    const tex = new T.CanvasTexture(cv);
    if (T.sRGBEncoding) tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4;
    if (mat.map) mat.map.dispose();
    mat.map = tex;
    const fin = getFinish();
    mat.roughness = fin.roughness;
    mat.metalness = fin.metalness;
    mat.envMapIntensity = fin.env;
    mat.needsUpdate = true;
  }

  function refreshBoxTextures(state) {
    currentState = state;
    updateTextureOnMat(boxMats.front, renderBoxPanel('front', state, 320, 448));
    updateTextureOnMat(boxMats.back, renderBoxPanel('back', state, 320, 448));
    updateTextureOnMat(boxMats.left, renderBoxPanel('left', state, 140, 448));
    updateTextureOnMat(boxMats.right, renderBoxPanel('right', state, 140, 448));
    updateTextureOnMat(boxMats.top, renderBoxPanel('top', state, 320, 140));
    updateTextureOnMat(boxMats.bottom, renderBoxPanel('bottom', state, 320, 140));
    const pal = COLOR_PALETTES.find(p => p.id === state.box.palette) || COLOR_PALETTES[0];
    boxMats.inner.color.set('#f4eee4');
    void pal;
  }

  let sharedBackTex = null;

  function makeTexFromCv(cv) {
    const tex = new T.CanvasTexture(cv);
    if (T.sRGBEncoding) tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  function rebuildDeck(cards, state) {
    currentState = state;
    for (const ci of cardItems) {
      cardsGroup.remove(ci.mesh);
      ci.frontMat.map?.dispose();
      if (ci.backMat.map && ci.backMat.map !== sharedBackTex) ci.backMat.map.dispose();
      ci.frontMat.dispose();
      ci.backMat.dispose();
    }
    if (sharedBackTex) { sharedBackTex.dispose(); sharedBackTex = null; }
    cardItems = [];

    const fin = getFinish();
    sharedBackTex = makeTexFromCv(renderCardBack(cards[0], state, 256, 358));

    cards.forEach((card, i) => {
      const fTex = makeTexFromCv(renderCardFront(card, state, 256, 358));
      const hasUniqueBack = state.backPhotos.byCard[card.id] || state.backPhotos.bySuit[card.suit];
      const bTex = hasUniqueBack ? makeTexFromCv(renderCardBack(card, state, 256, 358)) : sharedBackTex;

      const frontMat = new T.MeshStandardMaterial({
        map: fTex, alphaMap: cornerAlpha, alphaTest: 0.45,
        roughness: fin.roughness, metalness: fin.metalness, envMapIntensity: fin.env,
      });
      const backMat = new T.MeshStandardMaterial({
        map: bTex, alphaMap: cornerAlpha, alphaTest: 0.45,
        roughness: fin.roughness, metalness: fin.metalness, envMapIntensity: fin.env,
      });

      const mats = [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat];
      const mesh = new T.Mesh(cardGeo, mats);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { cardIndex: i, cardId: card.id };
      cardsGroup.add(mesh);

      cardItems.push({
        mesh, frontMat, backMat, card,
        flipped: false,
        waveExtra: 0,
      });
    });

    selectedIdx = Math.min(selectedIdx, Math.max(0, cardItems.length - 1));
    refreshBoxTextures(state);
  }

  function refreshAllBacks(state) {
    currentState = state;
    if (!cardItems.length) return;
    const fin = getFinish();
    const oldShared = sharedBackTex;
    sharedBackTex = makeTexFromCv(renderCardBack(cardItems[0].card, state, 256, 358));
    for (const ci of cardItems) {
      const hasUnique = state.backPhotos.byCard[ci.card.id] || state.backPhotos.bySuit[ci.card.suit];
      if (ci.backMat.map && ci.backMat.map !== oldShared) ci.backMat.map.dispose();
      ci.backMat.map = hasUnique ? makeTexFromCv(renderCardBack(ci.card, state, 256, 358)) : sharedBackTex;
      ci.backMat.roughness = fin.roughness;
      ci.backMat.metalness = fin.metalness;
      ci.backMat.envMapIntensity = fin.env;
      ci.backMat.needsUpdate = true;
    }
    oldShared?.dispose();
  }

  function refreshAllFronts(state) {
    currentState = state;
    for (const ci of cardItems) {
      updateTextureOnMat(ci.frontMat, renderCardFront(ci.card, state, 256, 358));
    }
  }

  function refreshSingleCard(cardId, state) {
    currentState = state;
    const ci = cardItems.find(x => x.card.id === cardId);
    if (!ci) return;
    updateTextureOnMat(ci.frontMat, renderCardFront(ci.card, state, 256, 358));
    if (ci.backMat.map && ci.backMat.map !== sharedBackTex) ci.backMat.map.dispose();
    ci.backMat.map = makeTexFromCv(renderCardBack(ci.card, state, 256, 358));
    ci.backMat.needsUpdate = true;
  }

  function setMode(nextMode, opts = {}) {
    mode = nextMode;
    waveActive = false;
    if (nextMode === 'stack') {
      boxGroup.visible = false;
      shadowPlane.visible = true;
      targetYaw = 0.28; targetPitch = 0.14; targetDist = 4.4; camTargetY = 0;
    } else if (nextMode === 'fan') {
      boxGroup.visible = false;
      shadowPlane.visible = true;
      targetYaw = 0.0; targetPitch = 0.06; targetDist = 6.9; camTargetY = 0.15;
    } else if (nextMode === 'spread') {
      boxGroup.visible = false;
      shadowPlane.visible = true;
      targetYaw = 0.0; targetPitch = 0.62; targetDist = 8.9; camTargetY = -0.15;
    } else if (nextMode === 'shuffle') {
      boxGroup.visible = false;
      shadowPlane.visible = true;
      shuffleTime = 0;
      targetYaw = 0.34; targetPitch = 0.28; targetDist = 5.6; camTargetY = 0.05;
    } else if (nextMode === 'box') {
      boxGroup.visible = true;
      shadowPlane.visible = true;
      packTime = 0;
      packPlaying = opts.autoPlay !== false;
      packTarget = opts.packTarget ?? 1;
      packProgress = opts.startFrom ?? 0;
      lastPackedCount = -1;
      packDoneCb = opts.onComplete || null;
      targetYaw = -0.45; targetPitch = 0.24; targetDist = 4.9; camTargetY = 0.08;
    }
  }

  function triggerWaveFlip() {
    if (mode !== 'spread') setMode('spread');
    waveActive = true;
    waveTime = 0;
    waveTargetFlip = !waveTargetFlip;
  }

  function flipSelectedCard() {
    const ci = cardItems[selectedIdx];
    if (!ci) return;
    ci.flipped = !ci.flipped;
  }

  function setSelectedIndex(idx, showBack = null) {
    selectedIdx = Math.max(0, Math.min(cardItems.length - 1, idx));
    if (showBack !== null && cardItems[selectedIdx]) {
      cardItems[selectedIdx].flipped = showBack;
    }
  }

  function replayBoxPack(onComplete = null) {
    setMode('box', { autoPlay: true, packTarget: 1, startFrom: 0, onComplete });
  }

  function toggleBoxLid() {
    if (mode !== 'box') {
      setMode('box', { autoPlay: false, packTarget: 1, startFrom: 1 });
      boxOpenAmount = 1.0;
    } else {
      packPlaying = false;
      packProgress = 1.0;
      boxOpenAmount = boxOpenAmount > 0.5 ? 0.0 : 1.0;
    }
  }

  // Orbit Camera Controls + Raycast Click-to-Select Card
  const raycaster = new T.Raycaster();
  const pointer = new T.Vector2();
  let drag = null;
  let moved = 0;
  const ptrs = new Map();
  let pinch0 = 0, dist0 = camDist;

  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
      dist0 = targetDist;
      drag = null;
    } else {
      drag = { x: e.clientX, y: e.clientY };
      moved = 0;
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2 && pinch0 > 0) {
      const [a, b] = [...ptrs.values()];
      targetDist = Math.max(2.6, Math.min(11.0, dist0 * (pinch0 / Math.hypot(a.x - b.x, a.y - b.y))));
    } else if (drag) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      moved += Math.hypot(dx, dy);
      targetYaw -= dx * 0.0085;
      targetPitch = Math.max(-0.55, Math.min(1.25, targetPitch + dy * 0.0065));
      drag.x = e.clientX; drag.y = e.clientY;
    }
  });
  const endPtr = e => {
    if (moved < 6 && e.type === 'pointerup' && ptrs.size === 1) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(cardItems.map(c => c.mesh), false);
      if (hits.length) {
        const idx = hits[0].object.userData.cardIndex;
        if (typeof idx === 'number') {
          if (idx === selectedIdx) flipSelectedCard();
          else selectedIdx = idx;
          callbacks.onCardSelect?.(idx, cardItems[idx]?.flipped || false);
        }
      }
    }
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch0 = 0;
    if (!ptrs.size) drag = null;
  };
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    targetDist = Math.max(2.6, Math.min(11.0, targetDist + e.deltaY * 0.003));
  }, { passive: false });

  function fitViewport() {
    const w = Math.max(10, canvas.clientWidth);
    const h = Math.max(10, canvas.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(fitViewport).observe(canvas);
  fitViewport();

  let last = performance.now();
  let clock = 0;
  let rafId = 0;

  function step(now) {
    rafId = requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;

    // Smooth camera orbit easing
    const ce = 1 - Math.exp(-dt * 8);
    camYaw += (targetYaw - camYaw) * ce;
    camPitch += (targetPitch - camPitch) * ce;
    camDist += (targetDist - camDist) * ce;
    camera.position.set(
      Math.sin(camYaw) * Math.cos(camPitch) * camDist,
      camTargetY + Math.sin(camPitch) * camDist,
      Math.cos(camYaw) * Math.cos(camPitch) * camDist
    );
    camera.lookAt(0, camTargetY, 0);

    const N = cardItems.length;
    const lerp = 1 - Math.exp(-dt * 11);

    if (mode === 'spread' && waveActive) {
      waveTime += dt;
      if (waveTime > 2.6) waveActive = false;
    }
    if (mode === 'shuffle') {
      shuffleTime += dt;
    }

    let boxFold = 1;
    let lidOpen = boxOpenAmount;
    if (mode === 'box') {
      if (packPlaying) {
        packTime += dt;
        const dur = 3.2; // crisp 3.2s box fold + 52-card fill + lid close!
        packProgress = clamp01(packTime / dur);
        if (packProgress >= 1) {
          packPlaying = false;
          boxOpenAmount = 0;
          const cb = packDoneCb;
          packDoneCb = null;
          cb?.();
        }
      }
      if (packPlaying) {
        // 0..0.24 fold up box, 0.24..0.82 cards fly into box, 0.82..1.00 lid & tuck shut!
        boxFold = easeInOutCubic(clamp01(packProgress / 0.24));
        lidOpen = packProgress < 0.82 ? 1.0 : (1 - easeInOutCubic(clamp01((packProgress - 0.82) / 0.18)));
      }
      applyBoxFold(boxFold, lidOpen);
      boxGroup.rotation.y = Math.sin(clock * 0.65) * 0.08;
    }

    let packedCount = 0;

    for (let i = 0; i < N; i++) {
      const ci = cardItems[i];
      const frac = N > 1 ? i / (N - 1) : 0.5;
      let tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0;

      if (mode === 'stack') {
        const isSel = i === selectedIdx;
        tz = (N - 1 - i) * 0.011 - (N * 0.0055);
        ty = Math.sin(clock * 1.4) * 0.03;
        if (isSel) {
          tx = 1.25;
          ty = 0.06 + Math.sin(clock * 2.0) * 0.03;
          tz = 0.42;
          ry = ci.flipped ? Math.PI : -0.14;
        } else {
          ry = ci.flipped ? Math.PI : 0;
        }
      } else if (mode === 'fan') {
        const spreadAng = Math.min(1.42, N * 0.027);
        const a = (frac - 0.5) * spreadAng;
        const r = 1.92;
        const isSel = i === selectedIdx;
        tx = Math.sin(a) * r;
        ty = Math.cos(a) * r - r + 0.34 + (isSel ? 0.38 : 0) + Math.sin(clock * 1.2 + i * 0.1) * 0.012;
        tz = (i - N / 2) * 0.009 + (isSel ? 0.32 : 0);
        rz = -a * 0.88;
        ry = ci.flipped ? Math.PI : 0;
      } else if (mode === 'spread') {
        const span = 4.8;
        tx = (frac - 0.5) * span;
        tz = (i % 2) * 0.004;
        ty = -0.28;
        // Domino Wave Flip!
        const delay = frac * 1.35;
        const wt = waveActive ? clamp01((waveTime - delay) / 0.42) : (waveTargetFlip ? 0 : 1);
        const hop = waveActive ? Math.sin(wt * Math.PI) * 0.46 : 0;
        ty += hop + (i === selectedIdx ? 0.30 : 0);
        ci.mesh.rotation.order = 'YXZ';
        const flipAngle = (waveTargetFlip ? (waveActive ? easeInOutCubic(wt) : 1) : (waveActive ? 1 - easeInOutCubic(wt) : 0)) * Math.PI;
        rx = -Math.PI / 2 + 0.08;
        ry = flipAngle + (ci.flipped ? Math.PI : 0);
        rz = Math.sin(wt * Math.PI) * 0.25 * (waveActive ? 1 : 0);
      } else if (mode === 'shuffle') {
        // Cyclic 3.6s Riffle Split -> Interleave Bridge -> Waterfall Stack
        const cyc = (shuffleTime % 3.6) / 3.6;
        const half = i < N / 2 ? -1 : 1;
        const localI = i < N / 2 ? i : i - N / 2;
        if (cyc < 0.28) {
          // Split left/right
          const t = easeInOutCubic(cyc / 0.28);
          tx = half * 0.85 * t;
          tz = (localI - N / 4) * 0.014;
          rz = half * -0.14 * t;
          ty = Math.sin(t * Math.PI) * 0.16;
        } else if (cyc < 0.62) {
          // Riffle interleave arc!
          const t = clamp01((cyc - 0.28) / 0.34);
          const stagger = localI / (N / 2);
          const ct = easeOutCubic(clamp01((t - stagger * 0.55) / 0.45));
          tx = half * 0.85 * (1 - ct);
          ty = Math.sin(ct * Math.PI) * 0.65;
          tz = (i - N / 2) * 0.011;
          rz = half * -0.14 * (1 - ct);
          rx = Math.sin(ct * Math.PI) * 0.22;
        } else if (cyc < 0.82) {
          // Spring waterfall drop back into stack
          const t = easeInOutCubic((cyc - 0.62) / 0.20);
          tx = 0;
          tz = (N - 1 - i) * 0.011 - (N * 0.0055);
          ty = Math.sin((frac + t) * Math.PI) * 0.25 * (1 - t);
          ry = Math.sin(t * Math.PI) * 0.12;
        } else {
          tx = 0;
          ty = 0;
          tz = (N - 1 - i) * 0.011 - (N * 0.0055);
        }
      } else if (mode === 'box') {
        const insideZ = (i / Math.max(1, N - 1) - 0.5) * (BOX_D * 0.82);
        const startT = 0.22 + frac * 0.52;
        const flyT = packPlaying ? clamp01((packProgress - startT) / 0.12) : 1;
        const et = easeInOutCubic(flyT);
        if (flyT >= 0.96) packedCount++;

        // Before flying into box, cards wait neatly spread/floating in front-right above the box!
        const waitX = 1.6 + (frac - 0.5) * 0.6;
        const waitY = 1.1 + (frac * 0.55);
        const waitZ = 0.5 + (i - N / 2) * 0.006;

        tx = waitX * (1 - et);
        ty = waitY * (1 - et) + (flyT > 0 && flyT < 1 ? Math.sin(flyT * Math.PI) * 0.55 : 0);
        tz = waitZ * (1 - et) + insideZ * et;
        rx = (1 - et) * 0.28;
        ry = (1 - et) * (Math.PI * 0.22) + et * Math.PI;
        rz = (1 - et) * -0.18;
      }

      if (mode !== 'spread') ci.mesh.rotation.order = 'XYZ';
      ci.mesh.position.x += (tx - ci.mesh.position.x) * lerp;
      ci.mesh.position.y += (ty - ci.mesh.position.y) * lerp;
      ci.mesh.position.z += (tz - ci.mesh.position.z) * lerp;
      ci.mesh.rotation.x += (rx - ci.mesh.rotation.x) * lerp;
      ci.mesh.rotation.y += (ry - ci.mesh.rotation.y) * lerp;
      ci.mesh.rotation.z += (rz - ci.mesh.rotation.z) * lerp;
    }

    if (mode === 'box' && packedCount !== lastPackedCount) {
      lastPackedCount = packedCount;
      callbacks.onPackCount?.(packedCount, N);
    }

    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(step);

  return {
    rebuildDeck,
    refreshAllBacks,
    refreshAllFronts,
    refreshSingleCard,
    refreshBoxTextures,
    setMode,
    triggerWaveFlip,
    flipSelectedCard,
    setSelectedIndex,
    replayBoxPack,
    toggleBoxLid,
    getMode: () => mode,
    dispose: () => cancelAnimationFrame(rafId),
  };
}
