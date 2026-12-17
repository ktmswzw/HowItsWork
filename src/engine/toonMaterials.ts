import * as THREE from 'three';

let cachedToonGradient: THREE.DataTexture | null = null;
let cachedBirchTexture: THREE.CanvasTexture | null = null;
let cachedGlowTexture: THREE.CanvasTexture | null = null;
let cachedContactShadowTexture: THREE.CanvasTexture | null = null;
let cachedFloorFadeAlpha: THREE.CanvasTexture | null = null;

/**
 * Vintage Engineering Manual Cel-Shaded Technical Illustration Palette
 * Inspired by hand-inked isometric electrical reference illustrations on warm parchment paper.
 */
export const PALETTE = {
  ink: 0x1c1a17,
  paperLight: 0xf7f1e3,
  paperDark: 0x161922,
  birchLight: 0xd4a36a,
  birchEdge: 0xb68148,
  woodPlinth: 0xc9965c,
  wallPlaster: 0xf0e7d5,
  wallCut: 0x3b352d,
  floorWood: 0xd9b17b,
  steelBox: 0xd2d8e0,
  absWarmWhite: 0xf2ebdb,
  ivoryBox: 0xf2ebdb,
  absPanel: 0xe5dcc8,
  absDark: 0x353942,
  ceramic: 0xfbf7ee,
  brass: 0xd9a84c,
  brassBright: 0xebc167,
  copper: 0xc87236,
  aluminum: 0xcfd6de,
  steel: 0x8e98a6,
  darkSteel: 0x434b56,
  charcoal: 0x262a33,
  live: 0xd17428,
  liveGlow: 0xffe066,
  neutral: 0x2b6cb0,
  neutralGlow: 0x93c5fd,
  earth: 0x23865c,
  earthStripe: 0xe8c73d,
  control: 0xde8926,
  dcPos: 0xd6453a,
  dcNeg: 0x343a44,
  wireOff: 0x9aa0a8,
  faultRed: 0xd93838,
  coolBlue: 0x3b96d6,
  warmAmber: 0xe69c2c,
  solarBlue: 0x244c7c,
  soilBrown: 0x8a6948,
  waterBlue: 0x4ca6e0,
  rubber: 0x2c3038,
};

export type IllustrationMatOpts = Partial<THREE.MeshToonMaterialParameters> & {
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  reflectivity?: number;
  roughnessMap?: THREE.Texture | null;
};

/**
 * Crisp 3-band cel-shading gradient map (shadow / midtone / lit paper highlight).
 */
export function getToonGradientMap(): THREE.DataTexture {
  if (cachedToonGradient) return cachedToonGradient;
  const bands = new Uint8Array([156, 214, 255]);
  const tex = new THREE.DataTexture(bands, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedToonGradient = tex;
  return tex;
}

/**
 * Warm oak wood-grain texture for individual component plinths & architectural floors.
 */
export function getBirchTexture(): THREE.CanvasTexture {
  if (cachedBirchTexture) return cachedBirchTexture;
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cf9e65';
  ctx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 3) {
    const wave = Math.sin(y * 0.04) * 0.5 + Math.sin(y * 0.12) * 0.3;
    const alpha = 0.04 + Math.abs(wave) * 0.05;
    ctx.fillStyle = wave > 0 ? `rgba(120, 74, 34, ${alpha})` : `rgba(255, 236, 200, ${alpha})`;
    ctx.fillRect(0, y, w, 3);
  }

  ctx.strokeStyle = 'rgba(110, 68, 30, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const y0 = (i / 14) * h;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let x = 0; x <= w; x += 32) {
      const dy = Math.sin(x * 0.012 + i * 1.4) * 6;
      ctx.lineTo(x, y0 + dy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedBirchTexture = tex;
  return tex;
}

/**
 * Warm sepia contact shadow decal resting directly on the parchment drafting sheet.
 */
export function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTexture) return cachedContactShadowTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, 'rgba(42, 33, 22, 0.28)');
  grad.addColorStop(0.62, 'rgba(42, 33, 22, 0.12)');
  grad.addColorStop(1, 'rgba(42, 33, 22, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  cachedContactShadowTexture = tex;
  return tex;
}

export function createContactShadow(width: number, depth: number, y = 0.004): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width * 1.22, depth * 1.22);
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.userData.noOutline = true;
  mesh.raycast = () => {};
  return mesh;
}

/**
 * Soft circular radial alpha fade for the infinite isometric drafting grid floor.
 */
export function getFloorFadeAlphaTexture(): THREE.CanvasTexture {
  if (cachedFloorFadeAlpha) return cachedFloorFadeAlpha;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.15, size / 2, size / 2, size * 0.49);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#eeeeee');
  grad.addColorStop(0.84, '#555555');
  grad.addColorStop(1, '#000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  cachedFloorFadeAlpha = tex;
  return tex;
}

function stripStandardProps(options: IllustrationMatOpts): Partial<THREE.MeshToonMaterialParameters> {
  const {
    roughness: _r,
    metalness: _m,
    clearcoat: _c,
    clearcoatRoughness: _cr,
    reflectivity: _ref,
    roughnessMap: _rm,
    ...rest
  } = options;
  return rest;
}

/**
 * Cel-shaded technical illustration material factories.
 */
export function createToonMaterial(
  color: THREE.ColorRepresentation = PALETTE.absWarmWhite,
  options: IllustrationMatOpts = {},
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradientMap(),
    ...stripStandardProps(options),
  });
}

export function createMatteABS(
  color: THREE.ColorRepresentation = PALETTE.absWarmWhite,
  options: IllustrationMatOpts = {},
): THREE.MeshToonMaterial {
  return createToonMaterial(color, options);
}

export function createWoodMaterial(
  color: THREE.ColorRepresentation = 0xffffff,
  options: IllustrationMatOpts = {},
): THREE.MeshToonMaterial {
  return createToonMaterial(color, {
    map: getBirchTexture(),
    ...options,
  });
}

export function createMetalMaterial(
  kind: 'brass' | 'copper' | 'aluminum' | 'steel' | 'darkSteel',
  options: IllustrationMatOpts = {},
): THREE.MeshToonMaterial {
  const colors = {
    brass: PALETTE.brass,
    copper: PALETTE.copper,
    aluminum: PALETTE.aluminum,
    steel: PALETTE.steel,
    darkSteel: PALETTE.darkSteel,
  };
  return createToonMaterial(options.color ?? colors[kind], options);
}

export function createRubberMaterial(
  color: THREE.ColorRepresentation = PALETTE.rubber,
  options: IllustrationMatOpts = {},
): THREE.MeshToonMaterial {
  return createToonMaterial(color, options);
}

export function createGlassMaterial(
  options: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xfffdf5,
    transparent: true,
    opacity: 0.28,
    roughness: 0.14,
    metalness: 0.0,
    depthWrite: false,
    ...options,
  });
}

/**
 * Uniform normal-extruded BackSide Ink Outline ShaderMaterial.
 * Unlike naive scale(), pushing along vertex normals gives razor-uniform hand-inked
 * silhouettes on cylinders, bulbs, tubes, toroids, and spheres without distortion.
 */
export function createInkOutlineMaterial(width = 0.022, color: number = PALETTE.ink): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uWidth: { value: width },
      uColor: { value: new THREE.Color(color) },
    },
    vertexShader: `
      uniform float uWidth;
      void main() {
        vec3 extruded = position + normalize(normal) * uWidth;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: true,
  });
}

export function createInkLineMaterial(
  color: number = PALETTE.ink,
  opacity = 0.92,
): THREE.LineBasicMaterial {
  return new THREE.LineBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
  });
}

/**
 * Crisp dark ink structural crease lines for boxes, walls, housings, and architectural cutaways.
 */
export function addInkEdges(
  mesh: THREE.Mesh,
  thresholdAngle = 24,
  color: number = PALETTE.ink,
  opacity = 0.92,
): THREE.LineSegments {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(edges, createInkLineMaterial(color, Math.max(opacity, 0.85)));
  line.userData.isInkOutline = true;
  line.raycast = () => {};
  mesh.add(line);
  mesh.userData.hasInk = true;
  return line;
}

/**
 * Crisp uniform normal-extruded dark ink silhouette hull for curved/organic/cylindrical meshes.
 */
export function addOutlineHull(
  mesh: THREE.Mesh,
  scaleOrWidth = 1.05,
  color: number = PALETTE.ink,
): THREE.Mesh {
  // Support legacy scale inputs (e.g. 1.05 -> 0.022 world-unit outline) and explicit widths (< 0.2)
  const width = scaleOrWidth < 0.2 ? scaleOrWidth : THREE.MathUtils.clamp((scaleOrWidth - 1) * 0.38, 0.016, 0.032);
  const hull = new THREE.Mesh(mesh.geometry, createInkOutlineMaterial(width, color));
  hull.userData.isInkOutline = true;
  hull.userData.noOutline = true;
  hull.raycast = () => {};
  mesh.add(hull);
  mesh.userData.hasInk = true;
  return hull;
}

/**
 * Automatically guarantees consistent hand-inked technical illustration outlines across
 * EVERY opaque mesh in all 37 lessons upon scene mount.
 */
export function applyIllustrationInking(root: THREE.Object3D): void {
  const targets: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.userData.isInkOutline || mesh.userData.noOutline || mesh.userData.hasInk) return;
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    if (!mat) return;
    // Skip transparent overlays (glass shells, shadows, cones, glow rings) and flat decals
    if (mat.transparent && (mat as THREE.MeshBasicMaterial).opacity < 0.85) return;
    const geoType = mesh.geometry?.type ?? '';
    if (geoType === 'PlaneGeometry' || geoType === 'CircleGeometry') return;
    targets.push(mesh);
  });

  for (const mesh of targets) {
    const geoType = mesh.geometry?.type ?? '';
    if (geoType === 'BoxGeometry' || geoType === 'ExtrudeGeometry') {
      addInkEdges(mesh, 24, PALETTE.ink, 0.9);
    } else if (
      geoType === 'CylinderGeometry' ||
      geoType === 'SphereGeometry' ||
      geoType === 'TorusGeometry' ||
      geoType === 'ConeGeometry' ||
      geoType === 'LatheGeometry'
    ) {
      // Skip microscopic parts (< 0.07 radius) so screw threads & thin rods stay crisp
      mesh.geometry.computeBoundingSphere();
      const r = mesh.geometry.boundingSphere?.radius ?? 0;
      if (r > 0.085) {
        addOutlineHull(mesh, r > 0.45 ? 0.024 : 0.017, PALETTE.ink);
      }
    }
  }
}

/**
 * Warm radial filament halo sprite.
 */
export function getGlowTexture(): THREE.CanvasTexture {
  if (cachedGlowTexture) return cachedGlowTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 245, 190, 0.92)');
  grad.addColorStop(0.28, 'rgba(255, 218, 108, 0.52)');
  grad.addColorStop(0.58, 'rgba(255, 190, 74, 0.16)');
  grad.addColorStop(1, 'rgba(255, 175, 45, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedGlowTexture = tex;
  return tex;
}

export function createGlowSprite(color = 0xffe484, scale = 1.8): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  sprite.userData.noOutline = true;
  sprite.raycast = () => {};
  return sprite;
}

/**
 * Warm parchment engineering drafting grid paper texture (matching howitswired.org sheet).
 */
export function createFloorGridTexture(theme: 'light' | 'dark'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bg = theme === 'light' ? '#f7f1e3' : '#161922';
  const minor = theme === 'light' ? 'rgba(154, 138, 112, 0.22)' : 'rgba(148, 163, 184, 0.11)';
  const major = theme === 'light' ? 'rgba(134, 116, 88, 0.34)' : 'rgba(148, 163, 184, 0.19)';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Minor grid subdivisions (4x4 per tile)
  ctx.strokeStyle = minor;
  ctx.lineWidth = 1.5;
  for (let i = 64; i < size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i + 0.5, 0);
    ctx.lineTo(i + 0.5, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i + 0.5);
    ctx.lineTo(size, i + 0.5);
    ctx.stroke();
  }

  // Major tile border
  ctx.strokeStyle = major;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * High-DPI CanvasTexture helper for crisp inked markings, meters, and nameplates.
 */
export function createPlateTexture(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  width = 512,
  height = 256,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Tiny inked screw head detail.
 */
export function createScrewHead(radius = 0.045): THREE.Group {
  const g = new THREE.Group();
  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.022, 10),
    createMetalMaterial('steel'),
  );
  head.position.y = 0.011;
  head.userData.noOutline = true;
  g.add(head);

  const slotMat = new THREE.MeshBasicMaterial({ color: PALETTE.ink });
  const slot1 = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.25, 0.008, radius * 0.26), slotMat);
  slot1.position.y = 0.022;
  slot1.userData.noOutline = true;
  const slot2 = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.26, 0.008, radius * 1.25), slotMat);
  slot2.position.y = 0.022;
  slot2.userData.noOutline = true;
  g.add(slot1, slot2);
  return g;
}

/**
 * Tag a 3D subtree as clickable for raycaster picking & hover tooltip.
 */
export function markInteractive(
  obj: THREE.Object3D,
  actionId: string,
  cursorHint?: string,
  partId?: string,
): void {
  obj.traverse((child) => {
    if (child.userData.isInkOutline) return;
    child.userData.interactiveAction = actionId;
    if (cursorHint) child.userData.cursorHint = cursorHint;
    if (partId) child.userData.partId = partId;
  });
}

/**
 * Recursively disposes geometries and materials of a Three.js Object3D tree (preserving shared cached textures).
 */
export function disposeObject3D(root: THREE.Object3D): void {
  const sharedTextures = new Set<THREE.Texture | null>([
    cachedToonGradient,
    cachedBirchTexture,
    cachedGlowTexture,
    cachedContactShadowTexture,
    cachedFloorFadeAlpha,
  ]);

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = (mesh as { material?: THREE.Material | THREE.Material[] }).material;
    const disposeMat = (m: THREE.Material) => {
      const std = m as THREE.MeshToonMaterial;
      if (std.map && !sharedTextures.has(std.map)) std.map.dispose();
      m.dispose();
    };
    if (Array.isArray(mat)) {
      mat.forEach(disposeMat);
    } else if (mat) {
      disposeMat(mat);
    }
  });
}
