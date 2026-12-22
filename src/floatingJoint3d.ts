import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface SmokePuff {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
  vz: number;
  swirlPhase: number;
  swirlFreq: number;
  swirlAmp: number;
  rotSpeed: number;
  baseScale: number;
  growScale: number;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Procedural unbleached raw-hemp rolling paper texture with organic fibers,
 * subtle diagonal rolling seam, and faint green botanical translucency near the lit end.
 */
function createHempPaperTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base unbleached parchment tone (slightly toasted near top, warm hemp ivory mid)
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#cdb892');
  grad.addColorStop(0.08, '#e3d3b1');
  grad.addColorStop(0.5, '#efe3c8');
  grad.addColorStop(0.92, '#e6d6b4');
  grad.addColorStop(1.0, '#d7c39c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Subtle green herb shadow showing gently through thin paper
  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 160; i++) {
    const x = rand() * w;
    const y = 30 + rand() * (h - 70);
    const rx = 6 + rand() * 18;
    const ry = 4 + rand() * 14;
    ctx.fillStyle = `rgba(38, 102, 50, ${0.03 + rand() * 0.06})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine horizontal watermark ribs + hemp paper grain
  ctx.strokeStyle = 'rgba(130, 108, 74, 0.08)';
  ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();

    bCtx.strokeStyle = 'rgba(155, 155, 155, 0.25)';
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(w, y);
    bCtx.stroke();
  }

  // Subtle hand-rolled paper crinkle creases
  for (let i = 0; i < 42; i++) {
    const x0 = rand() * w;
    const y0 = rand() * h;
    const len = 25 + rand() * 75;
    const ang = (rand() - 0.5) * 1.4;
    ctx.strokeStyle =
      rand() > 0.5 ? 'rgba(255, 250, 236, 0.22)' : 'rgba(122, 98, 62, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
    ctx.stroke();

    bCtx.strokeStyle = rand() > 0.5 ? 'rgba(195,195,195,0.45)' : 'rgba(72,72,72,0.45)';
    bCtx.beginPath();
    bCtx.moveTo(x0, y0);
    bCtx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
    bCtx.stroke();
  }

  // Diagonal rolling-paper overlap seam
  ctx.strokeStyle = 'rgba(118, 92, 56, 0.34)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(w * 0.22, 0);
  ctx.lineTo(w * 0.38, h);
  ctx.stroke();

  // Scorched warm singe ring right at the top ash junction
  const singe = ctx.createLinearGradient(0, 0, 0, 48);
  singe.addColorStop(0.0, 'rgba(34, 18, 8, 0.85)');
  singe.addColorStop(0.45, 'rgba(92, 52, 20, 0.42)');
  singe.addColorStop(1.0, 'rgba(92, 52, 20, 0.0)');
  ctx.fillStyle = singe;
  ctx.fillRect(0, 0, w, 48);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/**
 * Procedural rolled kraft-cardboard filter/crutch texture.
 */
function createCrutchTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#a97d45');
  grad.addColorStop(0.15, '#c5995d');
  grad.addColorStop(0.85, '#b6894d');
  grad.addColorStop(1.0, '#8e6532');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Kraft cardboard fibers
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(72,44,16,0.16)' : 'rgba(255,232,188,0.12)';
    ctx.fillRect(x, y, 3 + Math.random() * 6, 1.2);
  }

  // Collar band seam
  ctx.fillStyle = 'rgba(56, 32, 10, 0.35)';
  ctx.fillRect(0, 0, w, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Procedural flaky charred-ash texture with subtle glowing orange ember veins.
 */
function createAshTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const e = document.createElement('canvas');
  e.width = size;
  e.height = size;
  const eCtx = e.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0.0, '#2a2422');
  grad.addColorStop(0.45, '#59554f');
  grad.addColorStop(0.85, '#7c7770');
  grad.addColorStop(1.0, '#3a3530');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // Hot ember glow band near the top & organic flaky ash speckles
  const eGrad = eCtx.createLinearGradient(0, 0, 0, size * 0.72);
  eGrad.addColorStop(0.0, 'rgba(255, 145, 30, 1.0)');
  eGrad.addColorStop(0.4, 'rgba(255, 58, 0, 0.85)');
  eGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  eCtx.fillStyle = eGrad;
  eCtx.fillRect(0, 0, size, size * 0.72);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 4.5;
    ctx.fillStyle =
      Math.random() > 0.45 ? 'rgba(30,28,26,0.55)' : 'rgba(175,170,162,0.45)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    if (y < size * 0.6 && Math.random() > 0.65) {
      eCtx.fillStyle = 'rgba(255, 190, 60, 0.75)';
      eCtx.beginPath();
      eCtx.arc(x, y, r * 0.8, 0, Math.PI * 2);
      eCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const emissiveMap = new THREE.CanvasTexture(e);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAniso;

  return { map, emissiveMap };
}

/**
 * Multi-lobe billowing realistic smoke puff sprite texture (soft organic wisps, never hard circles).
 */
function createSmokePuffTexture(): THREE.CanvasTexture {
  const size = 192;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  const lobes = [
    { x: 0.5, y: 0.5, r: 0.42, a: 0.28 },
    { x: 0.36, y: 0.44, r: 0.3, a: 0.22 },
    { x: 0.65, y: 0.48, r: 0.28, a: 0.22 },
    { x: 0.48, y: 0.34, r: 0.26, a: 0.2 },
    { x: 0.55, y: 0.62, r: 0.28, a: 0.18 },
    { x: 0.42, y: 0.58, r: 0.24, a: 0.16 },
  ];

  for (const lobe of lobes) {
    const cx = lobe.x * size;
    const cy = lobe.y * size;
    const rad = lobe.r * size;
    const g = ctx.createRadialGradient(cx, cy, rad * 0.08, cx, cy, rad);
    g.addColorStop(0.0, `rgba(236, 246, 240, ${lobe.a})`);
    g.addColorStop(0.45, `rgba(216, 232, 224, ${lobe.a * 0.6})`);
    g.addColorStop(0.78, `rgba(186, 212, 198, ${lobe.a * 0.22})`);
    g.addColorStop(1.0, 'rgba(180, 210, 194, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Warm radial bloom halo for the glowing lit ember tip.
 */
function createEmberHaloTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(255, 238, 165, 1.0)');
  g.addColorStop(0.24, 'rgba(255, 128, 32, 0.88)');
  g.addColorStop(0.55, 'rgba(255, 52, 0, 0.35)');
  g.addColorStop(1.0, 'rgba(255, 32, 0, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function initFloatingJoint3D(): void {
  const wrap = document.getElementById('floatingJointWrap') as HTMLElement | null;
  const btn = document.getElementById('floatingJointBtn') as HTMLButtonElement | null;
  const canvas = document.getElementById('joint3d') as HTMLCanvasElement | null;
  const homeSlot = document.getElementById('heroJointSlot') as HTMLElement | null;
  if (!wrap || !btn || !canvas || !homeSlot) return;
  const activeWrap = wrap;
  const activeSlot = homeSlot;

  const isSoftwareGl = detectSoftwareGl();

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

  // Extra vertical canvas room above the joint so billowing smoke rises high without clipping
  const canvasW = 210;
  const canvasH = 340;
  renderer.setSize(canvasW, canvasH, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, canvasW / canvasH, 0.1, 40);
  camera.position.set(0, 0.72, 6.4);
  camera.lookAt(0, 0.58, 0);

  // Studio environment for realistic depth & tactile shading
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // Warm/cool studio lighting
  scene.add(new THREE.HemisphereLight(0xf6fff7, 0x162b1c, 1.05));

  const keyLight = new THREE.DirectionalLight(0xfff4df, 2.5);
  keyLight.position.set(3.2, 4.5, 4.8);
  scene.add(keyLight);

  const emeraldRim = new THREE.PointLight(0x51f7ae, 14, 10);
  emeraldRim.position.set(-2.6, 0.5, 2.2);
  scene.add(emeraldRim);

  // ========================================================
  // 3D CONICAL HAND-ROLLED JOINT GROUP (Rotated ~87° = 3° off vertical)
  // ========================================================
  const jointRig = new THREE.Group();
  // Position the joint in the lower half of the tall canvas so smoke billows up cleanly above it
  jointRig.position.set(0, -0.42, 0);

  // 87° from horizontal = 3° slight diagonal slant off vertical!
  const baseSlantZ = -THREE.MathUtils.degToRad(3.2);
  jointRig.rotation.z = baseSlantZ;
  scene.add(jointRig);

  const jointBodyGroup = new THREE.Group();
  jointRig.add(jointBodyGroup);

  // 1. Rolled Kraft Filter / Crutch (Narrow bottom)
  const crutchGeo = new THREE.CylinderGeometry(0.115, 0.094, 0.46, 24);
  const crutchMat = new THREE.MeshStandardMaterial({
    map: createCrutchTexture(maxAniso),
    roughness: 0.85,
    metalness: 0.02,
  });
  const crutchMesh = new THREE.Mesh(crutchGeo, crutchMat);
  crutchMesh.position.y = -0.88;
  jointBodyGroup.add(crutchMesh);

  // Small dark recessed crutch mouth opening at the bottom end
  const crutchEndGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.03, 18);
  const crutchEndMat = new THREE.MeshStandardMaterial({ color: 0x3b2610, roughness: 0.95 });
  const crutchEnd = new THREE.Mesh(crutchEndGeo, crutchEndMat);
  crutchEnd.position.y = -1.11;
  jointBodyGroup.add(crutchEnd);

  // 2. Flaring Unbleached Hemp Rolling Paper Cone (Middle-to-Top)
  const coneGeo = new THREE.CylinderGeometry(0.228, 0.115, 1.56, 36, 18, false);
  // Subtle organic hand-rolled surface undulation so it looks authentically hand-rolled
  const cPos = coneGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    const ang = Math.atan2(z, x);
    const ripple = 1 + 0.018 * Math.sin(y * 7.5 + ang * 2.0) + 0.011 * Math.cos(y * 13.0 - ang * 3.0);
    cPos.setX(i, x * ripple);
    cPos.setZ(i, z * ripple);
  }
  coneGeo.computeVertexNormals();

  const hempTex = createHempPaperTexture(maxAniso);
  const coneMat = new THREE.MeshStandardMaterial({
    map: hempTex.map,
    bumpMap: hempTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.78,
    metalness: 0.01,
  });
  const coneMesh = new THREE.Mesh(coneGeo, coneMat);
  coneMesh.position.y = 0.13;
  jointBodyGroup.add(coneMesh);

  // 3. Irregular Charred Ash Crown (Top of cone)
  const ashTex = createAshTexture(maxAniso);
  const ashGeo = new THREE.CylinderGeometry(0.195, 0.228, 0.22, 28, 8);
  const aPos = ashGeo.attributes.position;
  for (let i = 0; i < aPos.count; i++) {
    const x = aPos.getX(i);
    const y = aPos.getY(i);
    const z = aPos.getZ(i);
    const ang = Math.atan2(z, x);
    const jag = 1 + 0.048 * Math.sin(ang * 5.0 + y * 9.0) + 0.03 * Math.cos(ang * 9.0);
    aPos.setX(i, x * jag);
    aPos.setZ(i, z * jag);
  }
  ashGeo.computeVertexNormals();

  const ashMat = new THREE.MeshStandardMaterial({
    map: ashTex.map,
    emissive: new THREE.Color(0xff5212),
    emissiveMap: ashTex.emissiveMap,
    emissiveIntensity: 1.8,
    roughness: 0.94,
    metalness: 0.02,
  });
  const ashMesh = new THREE.Mesh(ashGeo, ashMat);
  ashMesh.position.y = 1.01;
  jointBodyGroup.add(ashMesh);

  // 4. Live Glowing Burning Ember Cherry Tip
  const emberGeo = new THREE.SphereGeometry(0.185, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff5a18,
    emissive: new THREE.Color(0xff4200),
    emissiveIntensity: 3.4,
    roughness: 0.6,
  });
  const emberMesh = new THREE.Mesh(emberGeo, emberMat);
  emberMesh.position.y = 1.06;
  emberMesh.scale.set(1.02, 0.68, 1.02);
  jointBodyGroup.add(emberMesh);

  // Additive soft warm ember glow halo sprite
  const emberHaloMat = new THREE.SpriteMaterial({
    map: createEmberHaloTexture(),
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const emberHalo = new THREE.Sprite(emberHaloMat);
  emberHalo.position.set(0, 1.15, 0.08);
  emberHalo.scale.set(0.75, 0.75, 1);
  jointBodyGroup.add(emberHalo);

  // Local flickering ember light casting real warm glow onto the ash & hemp paper
  const emberLight = new THREE.PointLight(0xff5b1a, 7.5, 4.2);
  emberLight.position.set(0, 1.28, 0.25);
  jointBodyGroup.add(emberLight);

  // ========================================================
  // VOLUMETRIC BILLOWING REALISTIC SMOKE PLUME (48 PUFFS)
  // ========================================================
  const smokeTex = createSmokePuffTexture();
  const smokeGroup = new THREE.Group();
  scene.add(smokeGroup);

  const puffs: SmokePuff[] = [];
  const puffCount = 48;
  const _tipWorldPos = new THREE.Vector3();

  function resetPuff(p: SmokePuff, initialProgress = 0, extraBoost = 0) {
    // Emit right from the glowing lit ember tip in world space
    emberMesh.getWorldPosition(_tipWorldPos);
    p.age = initialProgress * p.maxAge;
    p.maxAge = 2.4 + Math.random() * 1.9;
    p.vx = (Math.random() - 0.5) * 0.22;
    p.vy = 0.72 + Math.random() * 0.42 + extraBoost * 0.35;
    p.vz = (Math.random() - 0.5) * 0.16;
    p.swirlPhase = Math.random() * Math.PI * 2;
    p.swirlFreq = 1.6 + Math.random() * 1.6;
    p.swirlAmp = 0.16 + Math.random() * 0.26;
    p.rotSpeed = (Math.random() - 0.5) * 0.85;
    p.baseScale = 0.22 + Math.random() * 0.12;
    p.growScale = 1.28 + Math.random() * 0.75 + extraBoost * 0.35;

    p.sprite.position.set(
      _tipWorldPos.x + (Math.random() - 0.5) * 0.08,
      _tipWorldPos.y + 0.06,
      _tipWorldPos.z + (Math.random() - 0.5) * 0.06
    );
    p.mat.rotation = Math.random() * Math.PI * 2;
  }

  for (let i = 0; i < puffCount; i++) {
    const mat = new THREE.SpriteMaterial({
      map: smokeTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      color: new THREE.Color(0xe6f2ec),
    });
    const sprite = new THREE.Sprite(mat);
    smokeGroup.add(sprite);

    const puff: SmokePuff = {
      sprite,
      mat,
      age: 0,
      maxAge: 3.0,
      vx: 0,
      vy: 0.9,
      vz: 0,
      swirlPhase: 0,
      swirlFreq: 2,
      swirlAmp: 0.2,
      rotSpeed: 0.3,
      baseScale: 0.24,
      growScale: 1.5,
    };
    resetPuff(puff, i / puffCount, 0);
    // Pre-advance initial smoke so a full realistic smoking plume is immediately visible on load
    const preT = puff.age;
    puff.sprite.position.y += puff.vy * preT;
    puff.sprite.position.x +=
      puff.vx * preT + Math.sin(preT * puff.swirlFreq + puff.swirlPhase) * puff.swirlAmp * preT * 0.55;
    puffs.push(puff);
  }

  // ========================================================
  // INTERACTIVE SECRET BUTTON BEHAVIOR + SCROLL COMPANION
  // ========================================================
  let isHovered = false;
  let isPressed = false;
  let hoverBlend = 0;
  let pressBlend = 0;
  let lastScrollY = window.scrollY;
  let scrollVelocity = 0;

  let curX = 0;
  let curY = 0;
  let curScale = 1;
  let initializedPos = false;

  btn.addEventListener('pointerenter', () => {
    isHovered = true;
  });
  btn.addEventListener('pointerleave', () => {
    isHovered = false;
    isPressed = false;
  });
  btn.addEventListener('pointerdown', () => {
    isPressed = true;
  });
  window.addEventListener(
    'pointerup',
    () => {
      isPressed = false;
    },
    { passive: true }
  );

  // Clicking the secret 3D smoking joint triggers the "הזמן מקום" reservation/Knesset petition modal!
  btn.addEventListener('click', () => {
    const openModalFn = (window as unknown as { openKnessetModal?: (contextNote?: string) => void })
      .openKnessetModal;
    if (typeof openModalFn === 'function') {
      openModalFn('מצאת את הג׳וינט הסודי · הזמנת מקום VIP');
    } else {
      document.getElementById('openReserveBtn')?.click();
    }
  });

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let frameId = 0;
  let lastNow = performance.now();
  const startNow = lastNow;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function updateDomPosition(dt: number, elapsed: number) {
    const sy = window.scrollY;
    const rawVel = (sy - lastScrollY) / Math.max(dt, 0.016);
    lastScrollY = sy;
    scrollVelocity = THREE.MathUtils.damp(scrollVelocity, THREE.MathUtils.clamp(rawVel, -2400, 2400), 6, dt);

    const rect = activeSlot.getBoundingClientRect();
    const homeX = rect.left + rect.width * 0.5;
    // Center the 3D joint body cleanly between "טעים" and "ומתוק" with smoke billowing above
    const homeY = rect.top + rect.height * 0.5 - 78;

    // Smoothly transition from Hero center between "טעים" and "ומתוק" to left-side scroll companion
    const t = THREE.MathUtils.clamp(sy / 340, 0, 1);
    const s = t * t * (3 - 2 * t);

    const isMobile = window.innerWidth < 680;
    const dockX = isMobile ? 46 : 74;
    // Rides gently along the viewport height as the user scrolls from top to bottom of the entire page
    const docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pageProgress = THREE.MathUtils.clamp(sy / docMax, 0, 1);
    const dockY =
      window.innerHeight * (0.38 + pageProgress * 0.34) +
      Math.sin(elapsed * 1.1) * (reducedMotion ? 0 : 8);

    const targetX = THREE.MathUtils.lerp(homeX, dockX, s);
    const targetY = THREE.MathUtils.lerp(homeY, dockY, s);

    const targetScale =
      THREE.MathUtils.lerp(isMobile ? 0.78 : 1.08, isMobile ? 0.68 : 0.92, s) *
      (1 + hoverBlend * 0.1 - pressBlend * 0.08);

    if (!initializedPos) {
      curX = targetX;
      curY = targetY;
      curScale = targetScale;
      initializedPos = true;
    } else {
      // Snappy tracking in Hero so it stays locked between "טעים" and "ומתוק", velvety glide while scrolling
      const posLambda = s < 0.05 ? 24 : 9.5;
      curX = THREE.MathUtils.damp(curX, targetX, posLambda, dt);
      curY = THREE.MathUtils.damp(curY, targetY, posLambda, dt);
      curScale = THREE.MathUtils.damp(curScale, targetScale, 12, dt);
    }

    activeWrap.style.transform = `translate3d(${(curX - canvasW * 0.5).toFixed(1)}px, ${(curY - canvasH * 0.5).toFixed(1)}px, 0) scale(${curScale.toFixed(3)})`;
    activeWrap.classList.toggle('is-scrolling', s > 0.25);
  }

  function tick() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    const elapsed = (now - startNow) / 1000;

    hoverBlend = THREE.MathUtils.damp(hoverBlend, isHovered ? 1 : 0, 10, dt);
    pressBlend = THREE.MathUtils.damp(pressBlend, isPressed ? 1 : 0, 18, dt);

    updateDomPosition(dt, elapsed);

    const motionScale = reducedMotion ? 0.15 : 1;
    const scrollBoost = Math.min(1.6, Math.abs(scrollVelocity) / 900);

    // 3D joint stays at ~87° (3.2° slight diagonal lean) with subtle alive breathing & scroll sway
    const scrollTilt = THREE.MathUtils.clamp(-scrollVelocity * 0.00014, -0.18, 0.18);
    jointRig.rotation.z =
      baseSlantZ +
      scrollTilt +
      Math.sin(elapsed * 1.05) * 0.032 * motionScale +
      hoverBlend * 0.06;
    jointRig.rotation.x = Math.sin(elapsed * 0.85) * 0.08 * motionScale + hoverBlend * 0.12;
    jointRig.position.y = -0.42 + Math.sin(elapsed * 1.4) * 0.045 * motionScale;

    // Gentle 3D axial spin so you see the hand-rolled cone shading and paper seam in real 3D
    jointBodyGroup.rotation.y += (0.52 + hoverBlend * 0.65) * dt * motionScale;

    // Realistic "inhale / drag" glowing ember pulse (brightens strongly on hover or scroll!)
    const dragPulse = 0.5 + 0.5 * Math.sin(elapsed * 2.8) * Math.cos(elapsed * 1.3);
    const emberHeat = 1.0 + dragPulse * 0.55 + hoverBlend * 1.15 + scrollBoost * 0.45;
    emberMat.emissiveIntensity = 2.6 * emberHeat;
    ashMat.emissiveIntensity = 1.45 * emberHeat;
    emberLight.intensity = 6.2 * emberHeat;
    const haloScale = 0.68 + 0.24 * emberHeat;
    emberHalo.scale.set(haloScale, haloScale, 1);
    emberHaloMat.opacity = Math.min(1, 0.72 + 0.18 * emberHeat);

    // Advance lush volumetric smoking plume
    const smokeRateBoost = hoverBlend * 0.55 + scrollBoost * 0.75;
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      p.age += dt * (1 + smokeRateBoost * 0.38);

      if (p.age >= p.maxAge) {
        resetPuff(p, 0, smokeRateBoost);
      }

      const life = p.age / p.maxAge;
      const sway = Math.sin(elapsed * p.swirlFreq + p.swirlPhase + life * 3.5) * p.swirlAmp;

      // Smoke curls up, drifts softly sideways, and trails slightly against scroll motion
      p.sprite.position.x += (p.vx + sway * 0.65) * dt;
      p.sprite.position.y += (p.vy + scrollBoost * 0.45) * dt;
      p.sprite.position.z += p.vz * dt;
      p.mat.rotation += p.rotSpeed * dt;

      // Smooth fade-in right above ember, lush billowing middle, wispy fade-out at top
      const fadeIn = Math.min(1, life / 0.14);
      const fadeOut = Math.pow(1 - life, 1.35);
      const density = 0.44 + hoverBlend * 0.14 + scrollBoost * 0.12;
      p.mat.opacity = fadeIn * fadeOut * density;

      const sc = p.baseScale + p.growScale * Math.pow(life, 0.72);
      p.sprite.scale.set(sc, sc * 1.08, 1);
    }

    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
    renderer.dispose();
  });
}
