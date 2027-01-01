/* Card Deck Studio V2 — Physics-Based Three.js r128 Engine
 * Fixes & Upgrades:
 *  - True 2-STAGE TOP-ENTRY Box Pack: cards align strictly over the open mouth,
 *    then drop vertically straight DOWN inside with gravity + settle bounce (ZERO wall clipping!).
 *  - Spring-damper velocity physics + Quaternion slerp for silky natural card momentum.
 *  - Subtle paper-flex vertex bend during Riffle Shuffle bridge & Ribbon Wave Flip.
 *  - Shaded cardstock edge (#d8cfc2) for crisp 52-layer separation & linen specular sheen.
 *  - focusBoxPanel(panelId) auto-rotates 3D box directly to whichever rectangle you edit!
 */
import { FINISH_TYPES, BOX_PANELS } from './deck-data.js?v=3';
import { renderCardFront, renderCardBack, renderBoxPanel, getResolvedBackPhoto } from './card-renderer.js?v=3';

const T = window.THREE;

const CARD_W = 1.0;
const CARD_H = 1.4;
const CARD_T = 0.013;

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function easeInQuad(t) { return t * t; }

function buildCardCornerAlpha() {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 358;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  const r = 14;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.arcTo(cv.width, 0, cv.width, cv.height, r);
  ctx.arcTo(cv.width, cv.height, 0, cv.height, r);
  ctx.arcTo(0, cv.height, 0, 0, r);
  ctx.arcTo(0, 0, cv.width, 0, r);
  ctx.closePath(); ctx.fill();
  return new T.CanvasTexture(cv);
}

function buildStudioEnv(renderer) {
  if (!T.PMREMGenerator) return null;
  const pmrem = new T.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const es = new T.Scene();
  es.background = new T.Color(0xf5f0e7);
  const panel = (w, h, col, pos) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col }));
    m.position.set(...pos); m.lookAt(0, 0, 0); es.add(m);
  };
  panel(12, 12, 0xffffff, [0, 8, 2]);
  panel(10, 8, 0xf2f6ff, [-8, 3, 5]);
  panel(8, 8, 0xfff3e0, [8, 2, 5]);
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
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  return new T.CanvasTexture(cv);
}

export function createDeckScene(canvas, callbacks = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if (T.sRGBEncoding) renderer.outputEncoding = T.sRGBEncoding;
  if (T.ACESFilmicToneMapping) {
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  const env = buildStudioEnv(renderer);
  if (env) scene.environment = env;

  const camera = new T.PerspectiveCamera(34, 1, 0.1, 100);
  let camYaw = 0.0, camPitch = 0.06, camDist = 6.8;
  let targetYaw = camYaw, targetPitch = camPitch, targetDist = camDist;
  let camTargetY = 0.14;

  scene.add(new T.HemisphereLight(0xffffff, 0xbab1a6, 0.72));
  const key = new T.DirectionalLight(0xfff9f0, 1.48);
  key.position.set(3.5, 6.2, 5.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -6; key.shadow.camera.right = 6;
  key.shadow.camera.top = 5; key.shadow.camera.bottom = -5;
  scene.add(key);

  const rim = new T.DirectionalLight(0xeef4ff, 0.75);
  rim.position.set(-4.5, 3.2, -4.5);
  scene.add(rim);

  const shadowMat = new T.MeshBasicMaterial({ map: makeShadowTex(), transparent: true, opacity: 0.74, depthWrite: false });
  const shadowPlane = new T.Mesh(new T.PlaneGeometry(5.8, 3.4), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.18;
  scene.add(shadowPlane);

  const world = new T.Group();
  scene.add(world);

  // Shaded cardstock edges make all 52 stacked/fanned layers distinctly crisp!
  const cornerAlpha = buildCardCornerAlpha();
  const edgeMat = new T.MeshStandardMaterial({ color: 0xd9d0c3, roughness: 0.88, metalness: 0.0 });
  const cardsGroup = new T.Group();
  world.add(cardsGroup);

  // Reusable base flat card geometry (cloned per card so vertex flex curves independently!)
  const baseCardGeo = new T.BoxGeometry(CARD_W, CARD_H, CARD_T, 1, 6, 1);
  const basePosArr = new Float32Array(baseCardGeo.attributes.position.array);

  let cardItems = [];
  let currentState = null;
  let sharedBackTex = null;
  let selectedIdx = 0;

  // Animation state
  let mode = 'fan'; // 'stack' | 'fan' | 'spread' | 'shuffle' | 'box'
  let waveActive = false;
  let waveTime = 0;
  let waveTargetFlip = true;
  let shuffleTime = 0;
  let packTime = 0;
  let packPlaying = false;
  let packProgress = 0;
  let boxOpenAmount = 0.0;
  let packDoneCb = null;
  let lastPackedCount = -1;

  // Reusable math temporaries
  const qTarget = new T.Quaternion();
  const eTarget = new T.Euler();

  // Articulated 3D Folding Tuck Box
  const BOX_W = 1.07;
  const BOX_H = 1.48;
  const BOX_D = 0.72;
  const boxGroup = new T.Group();
  world.add(boxGroup);

  const boxMats = {
    front:  new T.MeshStandardMaterial({ roughness: 0.56, metalness: 0.06, side: T.DoubleSide }),
    back:   new T.MeshStandardMaterial({ roughness: 0.56, metalness: 0.06, side: T.DoubleSide }),
    left:   new T.MeshStandardMaterial({ roughness: 0.56, metalness: 0.06, side: T.DoubleSide }),
    right:  new T.MeshStandardMaterial({ roughness: 0.56, metalness: 0.06, side: T.DoubleSide }),
    top:    new T.MeshStandardMaterial({ roughness: 0.56, metalness: 0.06, side: T.DoubleSide }),
    bottom: new T.MeshStandardMaterial({ roughness: 0.56, metalness: 0.06, side: T.DoubleSide }),
    inner:  new T.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.9, side: T.DoubleSide }),
  };

  function makePanel(w, h, mat, ox = 0, oy = 0, oz = 0) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(ox, oy, oz);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  const backWall = new T.Group();
  boxGroup.add(backWall);
  const backArt = makePanel(BOX_W, BOX_H, boxMats.back, 0, 0, 0);
  backArt.rotation.y = Math.PI;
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

  const frontHinge = new T.Group();
  frontHinge.position.set(BOX_D, 0, 0);
  rightHinge.add(frontHinge);
  const frontWall = makePanel(BOX_W, BOX_H, boxMats.front, BOX_W / 2, 0, 0);
  frontWall.rotation.y = Math.PI;
  frontHinge.add(frontWall);

  const bottomHinge = new T.Group();
  bottomHinge.position.set(0, -BOX_H / 2, 0);
  backWall.add(bottomHinge);
  const bottomWall = makePanel(BOX_W, BOX_D, boxMats.bottom, 0, -BOX_D / 2, 0);
  bottomWall.rotation.x = Math.PI;
  bottomHinge.add(bottomWall);

  // Offset dust flaps cleanly below lid (zero z-fighting)
  const leftDustHinge = new T.Group();
  leftDustHinge.position.set(-BOX_D / 2, BOX_H / 2 - 0.025, 0);
  leftHinge.add(leftDustHinge);
  leftDustHinge.add(makePanel(BOX_D * 0.90, BOX_D * 0.56, boxMats.inner, 0, BOX_D * 0.28, 0));

  const rightDustHinge = new T.Group();
  rightDustHinge.position.set(BOX_D / 2, BOX_H / 2 - 0.025, 0);
  rightHinge.add(rightDustHinge);
  rightDustHinge.add(makePanel(BOX_D * 0.90, BOX_D * 0.56, boxMats.inner, 0, BOX_D * 0.28, 0));

  // Top lid + inward-tucked tab
  const topHinge = new T.Group();
  topHinge.position.set(0, BOX_H / 2 + 0.008, 0);
  backWall.add(topHinge);
  const topLid = makePanel(BOX_W, BOX_D, boxMats.top, 0, BOX_D / 2, 0);
  topLid.rotation.x = Math.PI;
  topHinge.add(topLid);

  const tuckHinge = new T.Group();
  tuckHinge.position.set(0, BOX_D - 0.036, 0);
  topHinge.add(tuckHinge);
  const tuckTab = makePanel(BOX_W * 0.88, 0.24, boxMats.inner, 0, 0.12, 0);
  tuckTab.rotation.x = Math.PI;
  tuckHinge.add(tuckTab);

  boxGroup.visible = false;

  function applyBoxFold(fold, dustClose, lidClose) {
    const f = clamp01(fold);
    const dc = clamp01(dustClose);
    const lc = clamp01(lidClose);
    leftHinge.rotation.y = Math.PI / 2 * f;
    rightHinge.rotation.y = -Math.PI / 2 * f;
    frontHinge.rotation.y = -Math.PI / 2 * f;
    bottomHinge.rotation.x = -Math.PI / 2 * f;
    // Dust flaps fold inward BEFORE the top lid closes!
    const dustAng = dc * (Math.PI / 2 * f);
    leftDustHinge.rotation.x = dustAng;
    rightDustHinge.rotation.x = dustAng;
    // Open lid tilts back cleanly (-1.85 rad) so top entry mouth is wide open!
    topHinge.rotation.x = -1.78 * (1 - lc) + (Math.PI / 2 * f) * lc;
    tuckHinge.rotation.x = (Math.PI / 2 * f) * (0.2 + 0.8 * lc);
    backWall.position.set(0, 0, -BOX_D / 2 * f);
  }
  applyBoxFold(1, 1, 1);

  function getFinish() {
    return FINISH_TYPES.find(f => f.id === (currentState?.finish || 'linen')) || FINISH_TYPES[0];
  }

  function makeTexFromCv(cv) {
    const tex = new T.CanvasTexture(cv);
    if (T.sRGBEncoding) tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  function updateTextureOnMat(mat, cv) {
    const tex = makeTexFromCv(cv);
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
  }

  function rebuildDeck(cards, state) {
    currentState = state;
    for (const ci of cardItems) {
      cardsGroup.remove(ci.mesh);
      ci.geo.dispose();
      ci.frontMat.map?.dispose();
      if (ci.backMat.map && ci.backMat.map !== sharedBackTex) ci.backMat.map.dispose();
      ci.frontMat.dispose(); ci.backMat.dispose();
    }
    if (sharedBackTex) { sharedBackTex.dispose(); sharedBackTex = null; }
    cardItems = [];

    const fin = getFinish();
    sharedBackTex = makeTexFromCv(renderCardBack(cards[0], state, 256, 358));

    cards.forEach((card, i) => {
      const geo = baseCardGeo.clone();
      const fTex = makeTexFromCv(renderCardFront(card, state, 256, 358));
      const hasUniqueBack = !!getResolvedBackPhoto(card, state) && (state.backPhotos.byCard[card.id] || state.backPhotos.bySuit[card.suit]);
      const bTex = hasUniqueBack ? makeTexFromCv(renderCardBack(card, state, 256, 358)) : sharedBackTex;

      const frontMat = new T.MeshStandardMaterial({ map: fTex, alphaMap: cornerAlpha, alphaTest: 0.45, roughness: fin.roughness, metalness: fin.metalness, envMapIntensity: fin.env });
      const backMat = new T.MeshStandardMaterial({ map: bTex, alphaMap: cornerAlpha, alphaTest: 0.45, roughness: fin.roughness, metalness: fin.metalness, envMapIntensity: fin.env });

      const mesh = new T.Mesh(geo, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat]);
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.userData = { cardIndex: i, cardId: card.id };
      cardsGroup.add(mesh);

      cardItems.push({
        mesh, geo, frontMat, backMat, card,
        flipped: false,
        vx: 0, vy: 0, vz: 0, // spring-damper velocity!
        curBend: 0,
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
      const hasUnique = !!(state.backPhotos.byCard[ci.card.id] || state.backPhotos.bySuit[ci.card.suit]);
      if (ci.backMat.map && ci.backMat.map !== oldShared) ci.backMat.map.dispose();
      ci.backMat.map = hasUnique ? makeTexFromCv(renderCardBack(ci.card, state, 256, 358)) : sharedBackTex;
      ci.backMat.roughness = fin.roughness; ci.backMat.metalness = fin.metalness; ci.backMat.envMapIntensity = fin.env;
      ci.backMat.needsUpdate = true;
    }
    oldShared?.dispose();
  }

  function refreshAllFronts(state) {
    currentState = state;
    for (const ci of cardItems) updateTextureOnMat(ci.frontMat, renderCardFront(ci.card, state, 256, 358));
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

  function applyFlex(ci, bendAmount) {
    // Only touch vertices when flexing significantly (super lightweight!)
    if (Math.abs(bendAmount - ci.curBend) < 0.002) return;
    ci.curBend = bendAmount;
    const arr = ci.geo.attributes.position.array;
    for (let k = 0; k < arr.length; k += 3) {
      const by = basePosArr[k + 1];
      const yNorm = by / (CARD_H / 2); // -1..+1
      arr[k + 2] = basePosArr[k + 2] + bendAmount * (1 - yNorm * yNorm);
    }
    ci.geo.attributes.position.needsUpdate = true;
  }

  function aspectDist(base) {
    const a = camera.aspect || 1;
    return a < 1 ? base * Math.min(2.05, 1.08 / Math.max(0.50, a)) : base;
  }

  function setMode(nextMode, opts = {}) {
    mode = nextMode;
    waveActive = false;
    if (nextMode === 'stack') {
      boxGroup.visible = false;
      targetYaw = 0.24; targetPitch = 0.14; targetDist = aspectDist(4.4); camTargetY = 0;
    } else if (nextMode === 'fan') {
      boxGroup.visible = false;
      targetYaw = 0.0; targetPitch = 0.06; targetDist = aspectDist(6.8); camTargetY = 0.14;
    } else if (nextMode === 'spread') {
      boxGroup.visible = false;
      targetYaw = 0.0; targetPitch = 0.62; targetDist = aspectDist(8.9); camTargetY = -0.12;
    } else if (nextMode === 'shuffle') {
      boxGroup.visible = false;
      shuffleTime = 0;
      targetYaw = 0.36; targetPitch = 0.26; targetDist = aspectDist(5.4); camTargetY = 0.12;
    } else if (nextMode === 'box') {
      boxGroup.visible = true;
      boxGroup.rotation.set(0, 0, 0);
      packTime = 0;
      packPlaying = opts.autoPlay !== false;
      packProgress = opts.startFrom ?? 0;
      lastPackedCount = -1;
      packDoneCb = opts.onComplete || null;
      if (opts.autoPlay !== false) {
        // Frame full Tuck Box + hovering top-entry stack cleanly in viewport!
        targetYaw = 0.38; targetPitch = 0.34; targetDist = aspectDist(7.4); camTargetY = 0.85;
      } else {
        targetYaw = -0.42; targetPitch = 0.22; targetDist = aspectDist(4.8); camTargetY = 0.05;
      }
    }
  }

  function focusBoxPanel(panelId) {
    if (mode !== 'box') {
      setMode('box', { autoPlay: false, startFrom: 1 });
      boxOpenAmount = 0;
    }
    const p = BOX_PANELS.find(x => x.id === panelId) || BOX_PANELS[0];
    targetYaw = p.yaw;
    targetPitch = p.pitch;
    targetDist = aspectDist(4.5);
    camTargetY = 0.0;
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
    if (showBack !== null && cardItems[selectedIdx]) cardItems[selectedIdx].flipped = showBack;
  }

  function toggleBoxLid() {
    if (mode !== 'box') {
      setMode('box', { autoPlay: false, startFrom: 1 });
      boxOpenAmount = 1.0;
    } else {
      packPlaying = false;
      packProgress = 1.0;
      boxOpenAmount = boxOpenAmount > 0.5 ? 0.0 : 1.0;
    }
    targetYaw = -0.35; targetPitch = 0.36; targetDist = 4.8;
  }

  // Orbit Camera Controls + Raycast Click-to-Select Card
  const raycaster = new T.Raycaster();
  const pointer = new T.Vector2();
  let drag = null, moved = 0;
  const ptrs = new Map();
  let pinch0 = 0, dist0 = camDist;

  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
      dist0 = targetDist; drag = null;
    } else {
      drag = { x: e.clientX, y: e.clientY }; moved = 0;
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2 && pinch0 > 0) {
      const [a, b] = [...ptrs.values()];
      targetDist = Math.max(2.6, Math.min(11.5, dist0 * (pinch0 / Math.hypot(a.x - b.x, a.y - b.y))));
    } else if (drag) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      moved += Math.hypot(dx, dy);
      targetYaw -= dx * 0.0085;
      targetPitch = Math.max(-1.25, Math.min(1.30, targetPitch + dy * 0.0065));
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
    targetDist = Math.max(2.6, Math.min(11.5, targetDist + e.deltaY * 0.003));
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
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    clock += dt;

    const ce = 1 - Math.exp(-dt * 8.5);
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
    if (mode === 'spread' && waveActive) {
      waveTime += dt;
      if (waveTime > 2.7) waveActive = false;
    }
    if (mode === 'shuffle') shuffleTime += dt;

    let boxFold = 1, dustClose = 1 - boxOpenAmount, lidClose = 1 - boxOpenAmount;
    if (mode === 'box') {
      if (packPlaying) {
        packTime += dt;
        const dur = 4.6; // smooth realistic fold -> top-entry gravity drops -> dust flaps -> lid close!
        packProgress = clamp01(packTime / dur);
        if (packProgress >= 1) {
          packPlaying = false;
          boxOpenAmount = 0;
          targetYaw = -0.38; targetPitch = 0.24; targetDist = 4.6; camTargetY = 0.05;
          const cb = packDoneCb; packDoneCb = null; cb?.();
        }
      }
      if (packPlaying) {
        // 0.00..0.18 fold box up (mouth wide open)
        // 0.18..0.80 52 cards drop straight DOWN through TOP opening!
        // 0.80..0.90 inner dust flaps fold shut
        // 0.90..1.00 top lid + tuck tab snap cleanly shut!
        boxFold = easeInOutCubic(clamp01(packProgress / 0.18));
        dustClose = easeInOutCubic(clamp01((packProgress - 0.80) / 0.10));
        lidClose = easeInOutCubic(clamp01((packProgress - 0.90) / 0.10));
      }
      applyBoxFold(boxFold, dustClose, lidClose);
      // Box stays strictly aligned (ZERO wobble drift!) while cards drop inside
      boxGroup.rotation.y = (!packPlaying && packProgress >= 1 && boxOpenAmount === 0) ? Math.sin(clock * 0.7) * 0.06 : 0;
    }

    const qSlerp = 1 - Math.exp(-dt * 12);
    // Spring constants (tactile laminated cardstock feel!)
    const stiff = mode === 'box' ? 190 : 120;
    const damp = mode === 'box' ? 22 : 15;
    let packedCount = 0;

    for (let i = 0; i < N; i++) {
      const ci = cardItems[i];
      const frac = N > 1 ? i / (N - 1) : 0.5;
      let tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0, bend = 0;
      let order = 'XYZ';

      if (mode === 'stack') {
        const isSel = i === selectedIdx;
        tz = (N - 1 - i) * 0.0115 - (N * 0.00575);
        ty = Math.sin(clock * 1.4) * 0.025;
        if (isSel) {
          tx = 1.24; ty = 0.06 + Math.sin(clock * 2.0) * 0.028; tz = 0.44;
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
        ty = Math.cos(a) * r - r + 0.34 + (isSel ? 0.38 : 0) + Math.sin(clock * 1.3 + i * 0.12) * 0.01;
        tz = (i - N / 2) * 0.009 + (isSel ? 0.32 : 0);
        rz = -a * 0.88;
        ry = ci.flipped ? Math.PI : 0;
      } else if (mode === 'spread') {
        const span = 4.8;
        tx = (frac - 0.5) * span;
        tz = (i % 2) * 0.004;
        ty = -0.26;
        const delay = frac * 1.35;
        const wt = waveActive ? clamp01((waveTime - delay) / 0.42) : (waveTargetFlip ? 0 : 1);
        const hop = waveActive ? Math.sin(wt * Math.PI) * 0.48 : 0;
        ty += hop + (i === selectedIdx ? 0.30 : 0);
        bend = waveActive ? Math.sin(wt * Math.PI) * 0.095 : 0;
        order = 'YXZ';
        const flipAngle = (waveTargetFlip ? (waveActive ? easeInOutCubic(wt) : 1) : (waveActive ? 1 - easeInOutCubic(wt) : 0)) * Math.PI;
        rx = -Math.PI / 2 + 0.08;
        ry = flipAngle + (ci.flipped ? Math.PI : 0);
        rz = Math.sin(wt * Math.PI) * 0.22 * (waveActive ? 1 : 0);
      } else if (mode === 'shuffle') {
        // Real Thumb-Riffle Split -> Bowing Flex Arch Bridge -> Waterfall Cascade!
        const cyc = (shuffleTime % 3.8) / 3.8;
        const half = i < N / 2 ? -1 : 1;
        const localI = i < N / 2 ? i : i - N / 2;
        const localFrac = localI / Math.max(1, N / 2 - 1);
        if (cyc < 0.24) {
          const t = easeInOutCubic(cyc / 0.24);
          tx = half * 0.90 * t;
          tz = (localI - N / 4) * 0.015;
          rz = half * -0.16 * t;
          ty = Math.sin(t * Math.PI) * 0.14;
          bend = -half * 0.06 * t;
        } else if (cyc < 0.62) {
          const t = clamp01((cyc - 0.24) / 0.38);
          const ct = easeOutCubic(clamp01((t - localFrac * 0.56) / 0.44));
          tx = half * 0.90 * (1 - ct);
          ty = Math.sin(ct * Math.PI) * 0.68;
          tz = (i - N / 2) * 0.011;
          rz = half * -0.16 * (1 - ct);
          rx = Math.sin(ct * Math.PI) * 0.24;
          bend = Math.sin(ct * Math.PI) * 0.13; // authentic Bicycle-card bow!
        } else if (cyc < 0.84) {
          const t = easeInOutCubic((cyc - 0.62) / 0.22);
          tx = 0;
          tz = (N - 1 - i) * 0.0115 - (N * 0.00575);
          ty = Math.sin((frac + t) * Math.PI) * 0.22 * (1 - t);
          bend = Math.sin(t * Math.PI) * 0.05 * (1 - t);
        } else {
          tx = 0; ty = 0;
          tz = (N - 1 - i) * 0.0115 - (N * 0.00575);
        }
      } else if (mode === 'box') {
        // TRUE 2-STAGE TOP-ENTRY VERTICAL INSERTION (ZERO SIDE-WALL CLIPPING!)
        const insideZ = (i / Math.max(1, N - 1) - 0.5) * (BOX_D * 0.78);
        const cardStart = 0.18 + frac * 0.52;
        const cardDur = 0.14;
        const u = packPlaying ? clamp01((packProgress - cardStart) / cardDur) : 1;

        if (u >= 0.95) packedCount++;

        const mouthY = BOX_H * 0.5 + CARD_H * 0.5 + 0.24; // strictly ABOVE open top mouth!
        const waitX = 0.0;
        const waitY = mouthY + 0.30 + (1 - frac) * 0.08;
        const waitZ = (i - N / 2) * 0.009;

        if (!packPlaying && packProgress >= 1) {
          tx = 0; ty = 0; tz = insideZ; rx = 0; ry = Math.PI; rz = 0;
        } else if (u <= 0) {
          // Waiting cleanly stacked above the open mouth — never clipping any wall!
          tx = waitX; ty = waitY; tz = waitZ; rx = 0; ry = Math.PI; rz = 0;
        } else if (u < 0.38) {
          // Stage 1: Align strictly into card's exact slot column directly above the top opening
          const s = easeOutCubic(u / 0.38);
          tx = 0;
          ty = waitY + (mouthY - waitY) * s;
          tz = waitZ + (insideZ - waitZ) * s;
          rx = 0; ry = Math.PI; rz = 0;
        } else {
          // Stage 2: Gravity vertical slide straight DOWN inside box walls (x=0, z=insideZ locked!)
          const d = clamp01((u - 0.38) / 0.62);
          const fall = easeInQuad(Math.min(1, d / 0.85));
          const settle = d > 0.85 ? Math.sin(((d - 0.85) / 0.15) * Math.PI) * 0.045 : 0;
          tx = 0;
          tz = insideZ;
          ty = mouthY * (1 - fall) + settle;
          rx = 0; ry = Math.PI; rz = 0;
        }
      }

      // Spring-damper integration (silky acceleration & micro-settle!)
      const ax = (tx - ci.mesh.position.x) * stiff - ci.vx * damp;
      const ay = (ty - ci.mesh.position.y) * stiff - ci.vy * damp;
      const az = (tz - ci.mesh.position.z) * stiff - ci.vz * damp;
      ci.vx += ax * dt; ci.vy += ay * dt; ci.vz += az * dt;
      ci.mesh.position.x += ci.vx * dt;
      ci.mesh.position.y += ci.vy * dt;
      ci.mesh.position.z += ci.vz * dt;

      // Quaternion slerp prevents gimbal wobble between modes!
      eTarget.set(rx, ry, rz, order);
      qTarget.setFromEuler(eTarget);
      ci.mesh.quaternion.slerp(qTarget, qSlerp);

      // Subtle live cardstock flex bend!
      applyFlex(ci, bend);
    }

    if (mode === 'box' && packedCount !== lastPackedCount) {
      lastPackedCount = packedCount;
      callbacks.onPackCount?.(packedCount, N);
    }

    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(step);

  return {
    rebuildDeck, refreshAllBacks, refreshAllFronts, refreshSingleCard, refreshBoxTextures,
    setMode, focusBoxPanel, triggerWaveFlip, flipSelectedCard, setSelectedIndex, toggleBoxLid,
    getMode: () => mode,
    dispose: () => cancelAnimationFrame(rafId),
  };
}
