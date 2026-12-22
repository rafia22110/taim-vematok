import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface OrbitingLeaf {
  group: THREE.Group;
  radius: number;
  baseAngle: number;
  baseY: number;
  speed: number;
  bobSpeed: number;
  bobAmp: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  phase: number;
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
 * Procedurally paints a baked brioche donut texture with warm golden crust,
 * a lighter equatorial fry-ring, and organic porous crumb grain.
 */
function createDoughTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base baked golden-caramel gradient with lighter proof ring along the equator
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0.0, '#c67d34');
  grad.addColorStop(0.24, '#d99345');
  grad.addColorStop(0.46, '#e8b66c');
  grad.addColorStop(0.5, '#f0c784');
  grad.addColorStop(0.54, '#e8b66c');
  grad.addColorStop(0.76, '#d48b3e');
  grad.addColorStop(1.0, '#b9702a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle baked mottling and golden-brown toasted freckles
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 3.2;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark
      ? `rgba(115, 58, 16, ${0.04 + rand() * 0.09})`
      : `rgba(255, 224, 170, ${0.03 + rand() * 0.08})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const gVal = dark ? Math.floor(90 + rand() * 35) : Math.floor(135 + rand() * 50);
    bCtx.fillStyle = `rgba(${gVal},${gVal},${gVal},0.35)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/**
 * Procedural veined chlorophyll texture for realistic 3D cannabis leaves.
 */
function createLeafTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#134723');
  grad.addColorStop(0.35, '#1f6e37');
  grad.addColorStop(0.75, '#2f8f4b');
  grad.addColorStop(1.0, '#4bb365');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Central midrib vein
  ctx.strokeStyle = 'rgba(182, 238, 152, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h);
  ctx.lineTo(w * 0.5, 0);
  ctx.stroke();

  // Diagonal lateral veins
  ctx.strokeStyle = 'rgba(170, 232, 140, 0.28)';
  ctx.lineWidth = 1.6;
  for (let y = h - 24; y > 24; y -= 22) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5, y);
    ctx.quadraticCurveTo(w * 0.28, y - 10, w * 0.05, y - 34);
    ctx.moveTo(w * 0.5, y);
    ctx.quadraticCurveTo(w * 0.72, y - 10, w * 0.95, y - 34);
    ctx.stroke();
  }

  // Subtle trichome frost shimmer
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = `rgba(240, 255, 220, ${0.06 + Math.random() * 0.14})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Builds a single serrated botanical leaflet using ExtrudeGeometry with gentle organic camber.
 */
function createSerratedLeafletGeometry(length: number, maxWidth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);

  const teeth = 7;
  // Right edge going upward with crisp botanical serrations
  for (let i = 1; i <= teeth; i++) {
    const t0 = (i - 0.55) / (teeth + 0.6);
    const t1 = i / (teeth + 0.6);
    const env0 = Math.sin(Math.pow(t0, 0.78) * Math.PI);
    const env1 = Math.sin(Math.pow(t1, 0.78) * Math.PI);
    const wPeak = maxWidth * env0 * 1.12;
    const wNotch = maxWidth * env1 * 0.76;
    shape.lineTo(wPeak, length * (t0 + 0.025));
    shape.lineTo(wNotch, length * t1);
  }

  // Sharp tapered apex
  shape.lineTo(0, length);

  // Left edge going downward symmetrically
  for (let i = teeth; i >= 1; i--) {
    const t0 = (i - 0.55) / (teeth + 0.6);
    const t1 = i / (teeth + 0.6);
    const env0 = Math.sin(Math.pow(t0, 0.78) * Math.PI);
    const env1 = Math.sin(Math.pow(t1, 0.78) * Math.PI);
    const wPeak = maxWidth * env0 * 1.12;
    const wNotch = maxWidth * env1 * 0.76;
    shape.lineTo(-wNotch, length * t1);
    shape.lineTo(-wPeak, length * (t0 + 0.025));
  }

  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.004,
    bevelThickness: 0.004,
  });

  // Apply gentle arch/droop along Y and subtle V-fold along X so the leaflet feels alive
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = Math.max(0, y / Math.max(length, 0.001));
    const archZ = -Math.pow(ny, 1.85) * length * 0.14 + Math.abs(x) * 0.14;
    pos.setZ(i, z + archZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Assembles a realistic 7-blade palmate cannabis leaf + petiole stem as a THREE.Group.
 */
function buildCannabisLeafGroup(
  leafletGeos: THREE.BufferGeometry[],
  leafMat: THREE.MeshPhysicalMaterial,
  stemMat: THREE.MeshStandardMaterial,
  scale = 1
): THREE.Group {
  const leafGroup = new THREE.Group();

  // Angles (radians from center) for 7-leaflet palmate fan
  const specs = [
    { angle: 0, geoIdx: 0, tiltX: -0.05 },
    { angle: 0.44, geoIdx: 1, tiltX: -0.02 },
    { angle: -0.44, geoIdx: 1, tiltX: -0.02 },
    { angle: 0.92, geoIdx: 2, tiltX: 0.03 },
    { angle: -0.92, geoIdx: 2, tiltX: 0.03 },
    { angle: 1.48, geoIdx: 3, tiltX: 0.07 },
    { angle: -1.48, geoIdx: 3, tiltX: 0.07 },
  ];

  for (const s of specs) {
    const mesh = new THREE.Mesh(leafletGeos[s.geoIdx], leafMat);
    mesh.rotation.z = -s.angle;
    mesh.rotation.x = s.tiltX;
    leafGroup.add(mesh);
  }

  // Tapered botanical stem (petiole)
  const stemGeo = new THREE.CylinderGeometry(0.011, 0.018, 0.34, 6);
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.position.set(0, -0.16, 0.006);
  stem.rotation.x = 0.08;
  leafGroup.add(stem);

  leafGroup.scale.setScalar(scale);
  return leafGroup;
}

/**
 * Soft glowing radial sprite for floating golden pollen / ambient cosmic-botanical dust.
 */
function createParticleSprite(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(255, 244, 198, 1.0)');
  g.addColorStop(0.35, 'rgba(232, 194, 88, 0.65)');
  g.addColorStop(0.75, 'rgba(66, 178, 102, 0.16)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function initHeroScene(): void {
  const cv = document.getElementById('three') as HTMLCanvasElement | null;
  const hero = document.getElementById('hero') as HTMLElement | null;
  if (!cv || !hero) return;

  const isSoftwareGl = detectSoftwareGl();

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: cv,
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 60);
  camera.position.set(0, 0.1, 8.2);

  // Studio PBR Environment for realistic specular reflections on glaze, gold pearls & leaves
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // Three-point warm/cool luxury studio lighting rig
  const hemi = new THREE.HemisphereLight(0xe4ffe8, 0x0b1f12, 0.95);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1d4, 2.8);
  keyLight.position.set(4.5, 6.2, 6.5);
  scene.add(keyLight);

  const warmFill = new THREE.PointLight(0xffb47a, 24, 18);
  warmFill.position.set(5.2, -2.4, 4.2);
  scene.add(warmFill);

  const emeraldRim = new THREE.PointLight(0x36b562, 55, 22);
  emeraldRim.position.set(-5.6, -1.8, 3.4);
  scene.add(emeraldRim);

  const goldTopRim = new THREE.PointLight(0xe8c258, 32, 18);
  goldTopRim.position.set(-2.5, 5.0, -2.5);
  scene.add(goldTopRim);

  // ========================================================
  // HERO DONUT GROUP (Multi-part PBR procedural model)
  // ========================================================
  const R = 1.72;
  const tr = 0.78;
  const donutGroup = new THREE.Group();

  // 1. Baked Golden Brioche Dough
  const doughTextures = createDoughTextures(maxAniso);
  const doughGeo = new THREE.TorusGeometry(R, tr, 64, 160);
  const doughMat = new THREE.MeshStandardMaterial({
    map: doughTextures.map,
    bumpMap: doughTextures.bumpMap,
    bumpScale: 0.032,
    roughness: 0.74,
    metalness: 0.02,
  });
  const doughMesh = new THREE.Mesh(doughGeo, doughMat);
  donutGroup.add(doughMesh);

  // 2. Wet Glossy Strawberry-Rose Drip Glaze (Clearcoat PBR + organic drip edge)
  const glazeGeo = new THREE.TorusGeometry(R, tr * 1.048, 64, 160);
  const glazeMat = new THREE.MeshPhysicalMaterial({
    color: 0xff6da8,
    roughness: 0.14,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.95,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xffb6d8),
    side: THREE.DoubleSide,
  });
  glazeMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace(
        'void main() {',
        `void main() {
          float a = atan(vP.y, vP.x);
          float drip = 0.10 + 0.15 * sin(a * 7.0) + 0.09 * sin(a * 13.0 + 1.2) + 0.04 * cos(a * 19.0 - 0.6);
          if (vP.z < drip) discard;`
      );
  };
  const glazeMesh = new THREE.Mesh(glazeGeo, glazeMat);
  donutGroup.add(glazeMesh);

  // 3. Delicate Champagne-Gold Drizzle Ribbons across the glaze
  const drizzleMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4d26a,
    metalness: 0.72,
    roughness: 0.22,
    clearcoat: 0.85,
  });
  const drizzlePoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 140; i++) {
    const t = i / 140;
    const u = t * Math.PI * 2;
    const wave = Math.sin(t * Math.PI * 22) * 0.38;
    const v = 0.5 * Math.PI + wave;
    const rr = tr * 1.062;
    drizzlePoints.push(
      new THREE.Vector3(
        (R + rr * Math.cos(v)) * Math.cos(u),
        (R + rr * Math.cos(v)) * Math.sin(u),
        rr * Math.sin(v)
      )
    );
  }
  const drizzleCurve = new THREE.CatmullRomCurve3(drizzlePoints, true);
  const drizzleGeo = new THREE.TubeGeometry(drizzleCurve, 220, 0.018, 8, true);
  donutGroup.add(new THREE.Mesh(drizzleGeo, drizzleMat));

  // 4. Instanced Colorful Sprinkles (180 pieces, 1 draw call)
  const sprinkleCount = 180;
  const sprinkleGeo = new THREE.CapsuleGeometry(0.023, 0.105, 5, 10);
  const sprinkleMat = new THREE.MeshStandardMaterial({
    roughness: 0.28,
    metalness: 0.06,
  });
  const sprinkleInst = new THREE.InstancedMesh(sprinkleGeo, sprinkleMat, sprinkleCount);
  const palette = [
    new THREE.Color(0xfffdf8),
    new THREE.Color(0xffd447),
    new THREE.Color(0x74e8be),
    new THREE.Color(0xff78a8),
    new THREE.Color(0x88c4ff),
    new THREE.Color(0xe8c258),
  ];

  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const normalVec = new THREE.Vector3();
  const centerRing = new THREE.Vector3();
  const tangentQuat = new THREE.Quaternion();
  const spinQuat = new THREE.Quaternion();

  let placed = 0;
  let sSeed = 4201;
  const sRand = () => {
    sSeed = (sSeed * 16807) % 2147483647;
    return (sSeed - 1) / 2147483646;
  };

  while (placed < sprinkleCount) {
    const u = sRand() * Math.PI * 2;
    const v = (0.18 + sRand() * 0.64) * Math.PI;
    const rr = tr * 1.065;
    const x = (R + rr * Math.cos(v)) * Math.cos(u);
    const y = (R + rr * Math.cos(v)) * Math.sin(u);
    const z = rr * Math.sin(v);
    if (z < 0.28) continue;

    centerRing.set(R * Math.cos(u), R * Math.sin(u), 0);
    normalVec.set(x - centerRing.x, y - centerRing.y, z - centerRing.z).normalize();

    dummy.position.set(x, y, z);
    tangentQuat.setFromUnitVectors(upVec, normalVec);
    // Lay capsule flat along glaze surface + random tangential orientation
    spinQuat.setFromAxisAngle(normalVec, sRand() * Math.PI * 2);
    dummy.quaternion.copy(spinQuat).multiply(tangentQuat);
    dummy.rotateX(Math.PI * 0.5);
    dummy.scale.setScalar(0.88 + sRand() * 0.28);
    dummy.updateMatrix();

    sprinkleInst.setMatrixAt(placed, dummy.matrix);
    sprinkleInst.setColorAt(placed, palette[placed % palette.length]);
    placed++;
  }
  sprinkleInst.instanceMatrix.needsUpdate = true;
  if (sprinkleInst.instanceColor) sprinkleInst.instanceColor.needsUpdate = true;
  sprinkleInst.computeBoundingSphere();
  donutGroup.add(sprinkleInst);

  // 5. Instanced Edible 24K Gold Pearls (45 pearls)
  const pearlCount = 45;
  const pearlGeo = new THREE.SphereGeometry(0.036, 12, 12);
  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4cf65,
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 1.0,
  });
  const pearlInst = new THREE.InstancedMesh(pearlGeo, pearlMat, pearlCount);
  for (let i = 0; i < pearlCount; i++) {
    const u = (i / pearlCount) * Math.PI * 2 + sRand() * 0.14;
    const v = (0.28 + sRand() * 0.44) * Math.PI;
    const rr = tr * 1.068;
    dummy.position.set(
      (R + rr * Math.cos(v)) * Math.cos(u),
      (R + rr * Math.cos(v)) * Math.sin(u),
      rr * Math.sin(v)
    );
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0.75 + sRand() * 0.5);
    dummy.updateMatrix();
    pearlInst.setMatrixAt(i, dummy.matrix);
  }
  pearlInst.instanceMatrix.needsUpdate = true;
  pearlInst.computeBoundingSphere();
  donutGroup.add(pearlInst);

  // ========================================================
  // REALISTIC 3D SERRATED CANNABIS LEAVES (Shared Geometries)
  // ========================================================
  const leafTex = createLeafTexture(maxAniso);
  const leafMat = new THREE.MeshPhysicalMaterial({
    map: leafTex,
    color: 0x2e8c49,
    roughness: 0.38,
    metalness: 0.04,
    clearcoat: 0.35,
    clearcoatRoughness: 0.42,
    sheen: 0.4,
    sheenColor: new THREE.Color(0x9ff0a8),
    side: THREE.DoubleSide,
  });
  const deepLeafMat = leafMat.clone();
  deepLeafMat.color = new THREE.Color(0x1f6b36);

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x225a30,
    roughness: 0.65,
    metalness: 0.02,
  });

  const leafletGeos = [
    createSerratedLeafletGeometry(0.92, 0.145), // Center main blade
    createSerratedLeafletGeometry(0.76, 0.125), // Inner pair
    createSerratedLeafletGeometry(0.56, 0.098), // Outer pair
    createSerratedLeafletGeometry(0.32, 0.068), // Base pair
  ];

  // 6. Delicate Miniature Cannabis Leaves Garnished on the Donut Crown
  for (let i = 0; i < 8; i++) {
    const miniLeaf = buildCannabisLeafGroup(leafletGeos, deepLeafMat, stemMat, 0.34);
    const u = (i / 8) * Math.PI * 2 + 0.18;
    const v = (0.34 + (i % 2) * 0.18) * Math.PI;
    const rr = tr * 1.078;
    const x = (R + rr * Math.cos(v)) * Math.cos(u);
    const y = (R + rr * Math.cos(v)) * Math.sin(u);
    const z = rr * Math.sin(v);
    miniLeaf.position.set(x, y, z);
    miniLeaf.lookAt(x * 1.9, y * 1.9, z * 2.4);
    miniLeaf.rotateZ((i % 2 === 0 ? 1 : -1) * 0.45);
    donutGroup.add(miniLeaf);
  }

  donutGroup.rotation.x = -0.92;
  scene.add(donutGroup);

  // ========================================================
  // ORBITING & ROTATING 3D CANNABIS LEAVES AROUND THE HERO
  // ========================================================
  const orbitingLeaves: OrbitingLeaf[] = [];
  const leafOrbitGroup = new THREE.Group();
  scene.add(leafOrbitGroup);

  const totalOrbitLeaves = 18;
  for (let i = 0; i < totalOrbitLeaves; i++) {
    const isForeground = i % 3 === 0;
    const mat = i % 2 === 0 ? leafMat : deepLeafMat;
    const leafScale = isForeground ? 0.56 + (i % 4) * 0.09 : 0.42 + (i % 5) * 0.08;
    const group = buildCannabisLeafGroup(leafletGeos, mat, stemMat, leafScale);

    const radius = isForeground ? 3.25 + (i % 3) * 0.55 : 4.2 + (i % 4) * 0.65;
    const baseAngle = (i / totalOrbitLeaves) * Math.PI * 2;
    const baseY = ((i % 7) - 3) * 0.72;

    group.rotation.set(sRand() * Math.PI, sRand() * Math.PI, sRand() * Math.PI);
    leafOrbitGroup.add(group);

    orbitingLeaves.push({
      group,
      radius,
      baseAngle,
      baseY,
      speed: (i % 2 === 0 ? 1 : -1) * (0.14 + (i % 5) * 0.032),
      bobSpeed: 0.7 + (i % 4) * 0.25,
      bobAmp: 0.22 + (i % 3) * 0.14,
      spinX: (sRand() - 0.5) * 0.55,
      spinY: 0.35 + sRand() * 0.55,
      spinZ: (sRand() - 0.5) * 0.45,
      phase: sRand() * Math.PI * 2,
    });
  }

  // ========================================================
  // FLOATING GOLDEN TRICHOME / COSMIC POLLEN PARTICLES
  // ========================================================
  const particleCount = 140;
  const pPositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const theta = sRand() * Math.PI * 2;
    const dist = 2.1 + sRand() * 5.2;
    pPositions[i * 3] = Math.cos(theta) * dist;
    pPositions[i * 3 + 1] = (sRand() - 0.5) * 6.2;
    pPositions[i * 3 + 2] = (sRand() - 0.5) * 6.0;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const particleMat = new THREE.PointsMaterial({
    size: 0.13,
    map: createParticleSprite(),
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // ========================================================
  // RESIZE, POINTER PARALLAX & SMOOTH ANIMATION LOOP
  // ========================================================
  function resize() {
    if (!hero) return;
    const w = hero.clientWidth || window.innerWidth;
    const h = hero.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Slightly pull camera back on narrow mobile viewports so the full donut & leaves breathe
    camera.position.z = w < 640 ? 9.8 : 8.2;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  let targetMx = 0;
  let targetMy = 0;
  let smoothMx = 0;
  let smoothMy = 0;
  let scrollProgress = 0;

  window.addEventListener(
    'pointermove',
    (e) => {
      targetMx = e.clientX / window.innerWidth - 0.5;
      targetMy = e.clientY / window.innerHeight - 0.5;
    },
    { passive: true }
  );

  window.addEventListener(
    'scroll',
    () => {
      const h = hero.clientHeight || window.innerHeight;
      scrollProgress = Math.min(1.5, window.scrollY / h);
    },
    { passive: true }
  );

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

  function tick() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    const elapsed = (now - startNow) / 1000;

    // Pause rendering when hero is scrolled completely off screen
    if (scrollProgress > 1.35) {
      frameId = window.setTimeout(tick, 180);
      return;
    }

    smoothMx = THREE.MathUtils.damp(smoothMx, targetMx, 4.5, dt);
    smoothMy = THREE.MathUtils.damp(smoothMy, targetMy, 4.5, dt);

    const motionScale = reducedMotion ? 0.15 : 1;

    // Hero donut majestic slow turn + tactile tilt
    donutGroup.rotation.z = elapsed * 0.34 * motionScale;
    donutGroup.rotation.x =
      -0.92 +
      smoothMy * 0.55 +
      scrollProgress * 0.45 +
      Math.sin(elapsed * 0.65) * 0.11 * motionScale;
    donutGroup.rotation.y = smoothMx * 0.75 + Math.cos(elapsed * 0.42) * 0.12 * motionScale;
    donutGroup.position.y = Math.sin(elapsed * 1.15) * 0.13 * motionScale - scrollProgress * 0.65;
    donutGroup.position.x = -smoothMx * 0.32;

    // Orbiting & tumbling 3D serrated cannabis leaves
    for (let i = 0; i < orbitingLeaves.length; i++) {
      const l = orbitingLeaves[i];
      const ang = l.baseAngle + elapsed * l.speed * motionScale;
      const rx = Math.cos(ang) * l.radius;
      const rz = Math.sin(ang) * l.radius * 0.72 - 0.45;
      const ry = l.baseY + Math.sin(elapsed * l.bobSpeed + l.phase) * l.bobAmp * motionScale;

      l.group.position.set(rx + smoothMx * 0.75, ry - smoothMy * 0.45, rz);
      l.group.rotation.x += l.spinX * dt * motionScale;
      l.group.rotation.y += l.spinY * dt * motionScale;
      l.group.rotation.z += l.spinZ * dt * motionScale;
    }

    // Gentle floating pollen / stardust drift
    particles.rotation.y = elapsed * 0.045 * motionScale + smoothMx * 0.22;
    particles.rotation.x = smoothMy * 0.16;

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
