import * as THREE from 'three';
import {
  PALETTE,
  addInkEdges,
  createContactShadow,
  createGlassMaterial,
  createGlowSprite,
  createMatteABS,
  createMetalMaterial,
  createPlateTexture,
  createScrewHead,
  createWoodMaterial,
  markInteractive,
} from '../toonMaterials';

export { createWireTube, routeBetween, routeOrtho, type WireHandle, type WireKind } from './wiring';

/**
 * Prototype drafting-sheet mode: components sit directly on the infinite warm parchment
 * isometric grid without an enclosing wooden board slab. Kept as an empty anchor group
 * for seamless compatibility across all 37 scenes.
 */
export function createLabBoard(_width = 7.6, _depth = 4.9, _height = 0.28): THREE.Group {
  return new THREE.Group();
}

/**
 * Detailed knurled brass binding post with colored insulator collar and hex nut.
 */
export function createTerminalPost(
  washerColor: number = PALETTE.live,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135 * scale, 0.155 * scale, 0.075 * scale, 18),
    createMatteABS(washerColor, { roughness: 0.45 }),
  );
  collar.position.y = 0.038 * scale;
  collar.castShadow = true;
  g.add(collar);

  const hexNut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105 * scale, 0.105 * scale, 0.06 * scale, 6),
    createMetalMaterial('brass'),
  );
  hexNut.position.y = 0.1 * scale;
  g.add(hexNut);

  const stud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068 * scale, 0.068 * scale, 0.14 * scale, 14),
    createMetalMaterial('brass'),
  );
  stud.position.y = 0.17 * scale;
  stud.castShadow = true;
  g.add(stud);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118 * scale, 0.112 * scale, 0.07 * scale, 16),
    createMetalMaterial('brass', { color: PALETTE.brassBright }),
  );
  cap.position.y = 0.24 * scale;
  cap.castShadow = true;
  g.add(cap);

  return g;
}

export interface PowerBoxHandle {
  group: THREE.Group;
  terminals: {
    live: THREE.Vector3;
    neutral: THREE.Vector3;
    earth: THREE.Vector3;
  };
  setEnergized: (on: boolean, fault?: boolean, highlighted?: boolean) => void;
}

/**
 * Miniature industrial matte warm-white ABS lab power supply with housing seam,
 * corner screws, physical rocker indicator, ventilation slots, and knurled L/N/PE binding posts.
 */
export function createPowerSupplyBox(options?: {
  title?: string;
  subtitle?: string;
  position?: [number, number, number];
  showEarth?: boolean;
}): PowerBoxHandle {
  const title = options?.title ?? '230 V~';
  const subtitle = options?.subtitle ?? '50 Hz AC';
  const showEarth = options?.showEarth ?? true;
  const pos = options?.position ?? [-2.45, 0.34, -0.75];

  const group = new THREE.Group();
  group.position.set(...pos);

  const w = 1.92;
  const h = 1.12;
  const d = 1.52;

  group.add(createContactShadow(w, d, 0.004));

  // Lower dark recessed chassis base
  const lower = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.04, 0.14, d - 0.04),
    createMatteABS(PALETTE.absDark, { roughness: 0.7 }),
  );
  lower.position.y = 0.07;
  lower.castShadow = true;
  group.add(lower);

  const topTex = createPlateTexture((ctx, cw, ch) => {
    ctx.fillStyle = '#f2ebdb';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#1c1a17';
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, cw - 32, ch - 32);

    ctx.fillStyle = '#5c5347';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MAINS SUPPLY', cw / 2, ch * 0.34);

    ctx.fillStyle = '#1c1a17';
    ctx.font = '800 72px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, cw / 2, ch * 0.58);
    ctx.fillStyle = '#6f6557';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText(subtitle, cw / 2, ch * 0.82);
  });

  // Prototype front face: 5 bold horizontal dark louvre slots on left + circular yellow lightning medallion on right!
  const frontTex = createPlateTexture((ctx, cw, ch) => {
    ctx.fillStyle = '#ede5d3';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#1c1a17';
    ctx.lineWidth = 7;
    ctx.strokeRect(10, 10, cw - 20, ch - 20);

    // 5 bold cooling louvres on left side
    ctx.fillStyle = '#262a33';
    for (let i = 0; i < 5; i++) {
      const y = ch * (0.24 + i * 0.13);
      ctx.beginPath();
      ctx.roundRect(cw * 0.08, y, cw * 0.36, 15, 7);
      ctx.fill();
    }

    // Iconic yellow circular lightning medallion on right
    const cx = cw * 0.72;
    const cy = ch * 0.54;
    const r = ch * 0.31;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#f5c23b';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#1c1a17';
    ctx.stroke();

    ctx.fillStyle = '#1c1a17';
    ctx.beginPath();
    ctx.moveTo(cx + 6, cy - r * 0.62);
    ctx.lineTo(cx - r * 0.36, cy + r * 0.08);
    ctx.lineTo(cx - 2, cy + r * 0.08);
    ctx.lineTo(cx - 10, cy + r * 0.64);
    ctx.lineTo(cx + r * 0.38, cy - r * 0.08);
    ctx.lineTo(cx + 4, cy - r * 0.08);
    ctx.closePath();
    ctx.fill();
  });

  const bodyMat = createMatteABS(PALETTE.absWarmWhite);
  const mats = [
    bodyMat,
    bodyMat,
    createMatteABS(0xffffff, { map: topTex }),
    bodyMat,
    createMatteABS(0xffffff, { map: frontTex }),
    bodyMat,
  ];
  const upperH = h - 0.14;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, upperH, d), mats);
  body.position.y = 0.14 + upperH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  addInkEdges(body, 26, PALETTE.ink, 0.94);
  group.add(body);

  // Chunky red side rocker power switch on upper-right side (matching prototype frame_001!)
  const swHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.34, 0.24),
    createMatteABS(PALETTE.charcoal),
  );
  swHousing.position.set(w / 2 + 0.04, h * 0.78, -0.34);
  addInkEdges(swHousing, 24);
  group.add(swHousing);

  const redRocker = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.22, 0.14),
    createMatteABS(PALETTE.faultRed),
  );
  redRocker.position.set(w / 2 + 0.1, h * 0.8, -0.34);
  redRocker.rotation.z = -0.22;
  addInkEdges(redRocker, 24);
  group.add(redRocker);

  // Mid housing parting seam
  const seam = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.008, 0.014, d + 0.008),
    createMatteABS(0xc8c3b8),
  );
  seam.position.y = 0.44;
  group.add(seam);

  // 4 top corner Phillips screws
  for (const sx of [-w / 2 + 0.13, w / 2 - 0.13]) {
    for (const sz of [-d / 2 + 0.13, d / 2 - 0.13]) {
      const screw = createScrewHead(0.036);
      screw.position.set(sx, h, sz);
      group.add(screw);
    }
  }

  // Illuminated pilot LED with aluminum bezel
  const ledBezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.085, 0.03, 16),
    createMetalMaterial('aluminum'),
  );
  ledBezel.position.set(w / 2 - 0.26, h + 0.015, -d / 2 + 0.26);
  group.add(ledBezel);

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x187655,
    emissive: 0x22c55e,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), ledMat);
  led.position.set(w / 2 - 0.26, h + 0.032, -d / 2 + 0.26);
  group.add(led);

  // Side-mounted binding posts on recessed dark terminal strip
  const termPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.42, 1.1),
    createMatteABS(PALETTE.absDark),
  );
  termPlate.position.set(w / 2 + 0.01, h * 0.5, 0.04);
  group.add(termPlate);

  const makeSideTerminal = (zOffset: number, color: number) => {
    const t = createTerminalPost(color, 0.92);
    t.rotation.z = -Math.PI / 2;
    t.position.set(w / 2 + 0.03, h * 0.5, zOffset);
    group.add(t);
    return new THREE.Vector3(pos[0] + w / 2 + 0.25, pos[1] + h * 0.5, pos[2] + zOffset);
  };

  const livePos = makeSideTerminal(-0.34, PALETTE.live);
  const neutralPos = makeSideTerminal(0.04, PALETTE.neutral);
  const earthPos = showEarth
    ? makeSideTerminal(0.42, PALETTE.earth)
    : new THREE.Vector3(pos[0] + w / 2 + 0.25, pos[1] + h * 0.5, pos[2] + 0.42);

  return {
    group,
    terminals: { live: livePos, neutral: neutralPos, earth: earthPos },
    setEnergized(on: boolean, fault = false, highlighted = false) {
      if (fault) {
        ledMat.color.setHex(PALETTE.faultRed);
        ledMat.emissive.setHex(PALETTE.faultRed);
        ledMat.emissiveIntensity = 1.1;
      } else if (on) {
        ledMat.color.setHex(0x22c55e);
        ledMat.emissive.setHex(0x22c55e);
        ledMat.emissiveIntensity = 0.75;
      } else {
        ledMat.color.setHex(0x64748b);
        ledMat.emissive.setHex(0x000000);
        ledMat.emissiveIntensity = 0;
      }
      bodyMat.emissive.setHex(highlighted ? 0xc65d20 : 0x000000);
      bodyMat.emissiveIntensity = highlighted ? 0.12 : 0;
    },
  };
}

export interface WallSwitchHandle {
  group: THREE.Group;
  inPos: THREE.Vector3;
  outPos: THREE.Vector3;
  setClosed: (closed: boolean, highlighted?: boolean) => void;
}

/**
 * Tactile industrial benchtop switch with matte ABS housing, mounting screws,
 * brass terminal clips, and smooth mechanical actuator travel.
 */
export function createWallSwitch(options?: {
  position?: [number, number, number];
  actionId?: string;
  label?: string;
  partId?: string;
  rotationY?: number;
}): WallSwitchHandle {
  const pos = options?.position ?? [0, 0.34, -0.55];
  const group = new THREE.Group();
  group.position.set(...pos);
  if (options?.rotationY) group.rotation.y = options.rotationY;

  group.add(createContactShadow(1.48, 0.96, 0.004));

  const baseMat = createWoodMaterial(PALETTE.woodPlinth);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.22, 1.04), baseMat);
  base.position.y = 0.11;
  base.castShadow = true;
  base.receiveShadow = true;
  addInkEdges(base, 24, PALETTE.ink, 0.94);
  group.add(base);

  // Standing white architectural wall-switch plate behind the brass contacts (matching prototype frame_005!)
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.68, 0.14),
    createMatteABS(PALETTE.ceramic),
  );
  plate.position.set(0, 0.54, -0.34);
  plate.castShadow = true;
  addInkEdges(plate, 24, PALETTE.ink, 0.94);
  group.add(plate);

  const rockerBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.34, 0.08),
    createMatteABS(PALETTE.absPanel),
  );
  rockerBezel.position.set(0, 0.54, -0.25);
  addInkEdges(rockerBezel, 24);
  group.add(rockerBezel);

  // Subtle recessed dark track slot
  const track = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.03, 0.34),
    createMatteABS(0xa67440),
  );
  track.position.set(0, 0.225, 0.04);
  group.add(track);

  // Corner mounting screws
  for (const sx of [-0.6, 0.6]) {
    for (const sz of [-0.34, 0.34]) {
      const s = createScrewHead(0.03);
      s.position.set(sx, 0.2, sz);
      group.add(s);
    }
  }

  const leftTerm = createTerminalPost(PALETTE.live, 0.84);
  leftTerm.position.set(-0.46, 0.2, 0);
  group.add(leftTerm);

  const rightTerm = createTerminalPost(PALETTE.live, 0.84);
  rightTerm.position.set(0.46, 0.2, 0);
  group.add(rightTerm);

  // Brass spring jaw contacts
  const jaw1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.2, 0.04),
    createMetalMaterial('brass'),
  );
  jaw1.position.set(0.46, 0.38, -0.075);
  const jaw2 = jaw1.clone();
  jaw2.position.z = 0.075;
  group.add(jaw1, jaw2);

  // Pivoting copper knife blade + sculpted insulated orange grip handle
  const pivot = new THREE.Group();
  pivot.position.set(-0.46, 0.38, 0);
  group.add(pivot);

  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.085, 0.045),
    createMetalMaterial('copper'),
  );
  blade.position.x = 0.48;
  blade.castShadow = true;
  pivot.add(blade);

  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.082, 0.3, 16),
    createMatteABS(PALETTE.live, { roughness: 0.45 }),
  );
  handle.rotation.z = Math.PI / 2;
  handle.position.x = 0.78;
  handle.castShadow = true;
  pivot.add(handle);

  const handleTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 14, 12),
    createMatteABS(PALETTE.live, { roughness: 0.45 }),
  );
  handleTip.position.x = 0.93;
  pivot.add(handleTip);

  if (options?.actionId) {
    markInteractive(group, options.actionId, options.label ?? '点击切换开关', options.partId);
  }

  let currentAngle = 0.74;
  pivot.rotation.z = currentAngle;

  const inWorld = new THREE.Vector3(-0.46, 0.36, 0).applyAxisAngle(
    new THREE.Vector3(0, 1, 0),
    options?.rotationY ?? 0,
  );
  const outWorld = new THREE.Vector3(0.46, 0.36, 0).applyAxisAngle(
    new THREE.Vector3(0, 1, 0),
    options?.rotationY ?? 0,
  );

  return {
    group,
    inPos: inWorld.add(new THREE.Vector3(...pos)),
    outPos: outWorld.add(new THREE.Vector3(...pos)),
    setClosed(closed: boolean, highlighted = false) {
      const target = closed ? 0.0 : 0.74;
      currentAngle += (target - currentAngle) * 0.24;
      pivot.rotation.z = currentAngle;
      baseMat.emissive.setHex(highlighted ? 0xc65d20 : 0x000000);
      baseMat.emissiveIntensity = highlighted ? 0.14 : 0;
    },
  };
}

export interface SPDTSwitchHandle {
  group: THREE.Group;
  comPos: THREE.Vector3;
  posA: THREE.Vector3;
  posB: THREE.Vector3;
  setPosition: (pos: 'A' | 'B' | 'off', highlighted?: boolean) => void;
}

/**
 * Physically accurate 3-terminal Single-Pole Double-Throw (SPDT) selector switch.
 * The copper blade pivots HORIZONTALLY on the board plane between Contact A (back)
 * and Contact B (front), or parks at center 'off' for 1-0-2 interlock switches.
 */
export function createSPDTSwitch(options?: {
  position?: [number, number, number];
  flipped?: boolean; // false: COM on left, A/B on right; true: A/B on left, COM on right
  actionId?: string;
  label?: string;
  partId?: string;
}): SPDTSwitchHandle {
  const pos = options?.position ?? [0, 0.34, 0];
  const dir = options?.flipped ? -1 : 1;
  const group = new THREE.Group();
  group.position.set(...pos);

  group.add(createContactShadow(1.52, 1.32, 0.004));

  const baseMat = createWoodMaterial(PALETTE.woodPlinth);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.2, 1.24), baseMat);
  base.position.y = 0.1;
  base.castShadow = true;
  base.receiveShadow = true;
  addInkEdges(base, 24, PALETTE.ink, 0.94);
  group.add(base);

  // Recessed dark switching deck
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.025, 0.94),
    createMatteABS(PALETTE.absPanel),
  );
  deck.position.y = 0.205;
  group.add(deck);

  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.5, 0.5]) {
      const sc = createScrewHead(0.028);
      sc.position.set(sx, 0.2, sz);
      group.add(sc);
    }
  }

  const comLocal = new THREE.Vector3(-0.48 * dir, 0.2, 0);
  const aLocal = new THREE.Vector3(0.46 * dir, 0.2, -0.34);
  const bLocal = new THREE.Vector3(0.46 * dir, 0.2, 0.34);

  const tCom = createTerminalPost(PALETTE.live, 0.8);
  tCom.position.copy(comLocal);
  const tA = createTerminalPost(PALETTE.live, 0.8);
  tA.position.copy(aLocal);
  const tB = createTerminalPost(PALETTE.control, 0.8);
  tB.position.copy(bLocal);
  group.add(tCom, tA, tB);

  // Brass receiving contact clips at A and B
  const clipMat = createMetalMaterial('brass');
  const clipA = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.14), clipMat);
  clipA.position.set(aLocal.x, 0.32, aLocal.z);
  const clipB = clipA.clone();
  clipB.position.set(bLocal.x, 0.32, bLocal.z);
  group.add(clipA, clipB);

  // Horizontally pivoting copper contact blade (rotates around Y!)
  const pivot = new THREE.Group();
  pivot.position.set(comLocal.x, 0.35, 0);
  group.add(pivot);

  const bladeLen = Math.hypot(aLocal.x - comLocal.x, aLocal.z);
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(bladeLen, 0.065, 0.09),
    createMetalMaterial('copper'),
  );
  blade.position.x = (bladeLen / 2) * dir;
  blade.castShadow = true;
  pivot.add(blade);

  const knob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.085, 0.18, 16),
    createMatteABS(PALETTE.live, { roughness: 0.42 }),
  );
  knob.position.set(bladeLen * 0.68 * dir, 0.1, 0);
  knob.castShadow = true;
  pivot.add(knob);

  if (options?.actionId) {
    markInteractive(group, options.actionId, options.label ?? '点击切换双控触点 A / B', options.partId);
  }

  // Compute exact yaw angle to aim directly into clipA (z = -0.34) or clipB (z = +0.34)
  const angleToA = Math.atan2(-aLocal.z, (aLocal.x - comLocal.x) * dir) * dir;
  const angleToB = Math.atan2(-bLocal.z, (bLocal.x - comLocal.x) * dir) * dir;
  let curYaw = angleToA;
  pivot.rotation.y = curYaw;

  return {
    group,
    comPos: new THREE.Vector3(pos[0] + comLocal.x, pos[1] + 0.36, pos[2] + comLocal.z),
    posA: new THREE.Vector3(pos[0] + aLocal.x, pos[1] + 0.36, pos[2] + aLocal.z),
    posB: new THREE.Vector3(pos[0] + bLocal.x, pos[1] + 0.36, pos[2] + bLocal.z),
    setPosition(sel: 'A' | 'B' | 'off', highlighted = false) {
      const target = sel === 'A' ? angleToA : sel === 'B' ? angleToB : 0;
      curYaw += (target - curYaw) * 0.24;
      pivot.rotation.y = curYaw;
      baseMat.emissive.setHex(highlighted ? 0xc65d20 : 0x000000);
      baseMat.emissiveIntensity = highlighted ? 0.14 : 0;
    },
  };
}

export interface IntermediateSwitchHandle {
  group: THREE.Group;
  inA: THREE.Vector3;
  inB: THREE.Vector3;
  outA: THREE.Vector3;
  outB: THREE.Vector3;
  setState: (opts: {
    crossed: boolean;
    upperInLive: boolean;
    lowerInLive: boolean;
    highlighted?: boolean;
  }) => void;
}

/**
 * Physically accurate 4-terminal Intermediate Crossover Switch (中途交叉开关).
 * Clearly shows TWO parallel copper bridge bars in Straight (=) mode and
 * TWO insulated X-crossed copper bridge bars in Crossover (×) mode!
 */
export function createIntermediateSwitch(options?: {
  position?: [number, number, number];
  actionId?: string;
  label?: string;
  partId?: string;
}): IntermediateSwitchHandle {
  const pos = options?.position ?? [0, 0.34, 0];
  const group = new THREE.Group();
  group.position.set(...pos);

  group.add(createContactShadow(1.66, 1.32, 0.004));

  const baseMat = createWoodMaterial(PALETTE.woodPlinth);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.2, 1.24), baseMat);
  base.position.y = 0.1;
  base.castShadow = true;
  base.receiveShadow = true;
  addInkEdges(base, 24, PALETTE.ink, 0.94);
  group.add(base);

  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.025, 0.94),
    createMatteABS(PALETTE.absPanel),
  );
  deck.position.y = 0.205;
  group.add(deck);

  for (const sx of [-0.68, 0.68]) {
    for (const sz of [-0.5, 0.5]) {
      const sc = createScrewHead(0.028);
      sc.position.set(sx, 0.2, sz);
      group.add(sc);
    }
  }

  // 4 corner brass terminals
  const tInA = createTerminalPost(PALETTE.live, 0.78);
  tInA.position.set(-0.54, 0.2, -0.34);
  const tInB = createTerminalPost(PALETTE.control, 0.78);
  tInB.position.set(-0.54, 0.2, 0.34);
  const tOutA = createTerminalPost(PALETTE.live, 0.78);
  tOutA.position.set(0.54, 0.2, -0.34);
  const tOutB = createTerminalPost(PALETTE.control, 0.78);
  tOutB.position.set(0.54, 0.2, 0.34);
  group.add(tInA, tInB, tOutA, tOutB);

  // Straight parallel bars (=): inA <-> outA and inB <-> outB
  const straightGroup = new THREE.Group();
  const strAMat = createMetalMaterial('copper');
  const strBMat = createMetalMaterial('copper');
  const strA = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.055, 0.085), strAMat);
  strA.position.set(0, 0.34, -0.34);
  strA.castShadow = true;
  const strB = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.055, 0.085), strBMat);
  strB.position.set(0, 0.34, 0.34);
  strB.castShadow = true;
  // Insulated center tie-bar linking the two ganged contacts
  const tieStraight = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.07, 0.84),
    createMatteABS(PALETTE.live),
  );
  tieStraight.position.set(0, 0.4, 0);
  straightGroup.add(strA, strB, tieStraight);
  group.add(straightGroup);

  // Crossed X bars (×): inA <-> outB (lower) and inB <-> outA (arched over with insulation!)
  const crossGroup = new THREE.Group();
  const diagLen = Math.hypot(1.08, 0.68);
  const diagAng = Math.atan2(0.68, 1.08);
  const crsABMat = createMetalMaterial('copper');
  const crsBAMat = createMetalMaterial('copper');

  const barAB = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 0.055, 0.085), crsABMat);
  barAB.position.set(0, 0.31, 0);
  barAB.rotation.y = -diagAng; // connects (-0.54, -0.34) to (+0.54, +0.34)
  barAB.castShadow = true;

  const barBA = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 0.055, 0.085), crsBAMat);
  barBA.position.set(0, 0.41, 0); // insulated vertical clearance above barAB!
  barBA.rotation.y = diagAng; // connects (-0.54, +0.34) to (+0.54, -0.34)
  barBA.castShadow = true;

  const centerInsulator = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.14, 16),
    createMatteABS(PALETTE.absDark),
  );
  centerInsulator.position.set(0, 0.36, 0);

  const knobCross = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.09, 0.12, 16),
    createMatteABS(PALETTE.live),
  );
  knobCross.position.set(0, 0.49, 0);
  crossGroup.add(barAB, barBA, centerInsulator, knobCross);
  crossGroup.visible = false;
  group.add(crossGroup);

  if (options?.actionId) {
    markInteractive(group, options.actionId, options.label ?? '点击切换中途开关 直通(=) / 交叉(×)', options.partId);
  }

  return {
    group,
    inA: new THREE.Vector3(pos[0] - 0.54, pos[1] + 0.36, pos[2] - 0.34),
    inB: new THREE.Vector3(pos[0] - 0.54, pos[1] + 0.36, pos[2] + 0.34),
    outA: new THREE.Vector3(pos[0] + 0.54, pos[1] + 0.36, pos[2] - 0.34),
    outB: new THREE.Vector3(pos[0] + 0.54, pos[1] + 0.36, pos[2] + 0.34),
    setState({ crossed, upperInLive, lowerInLive, highlighted = false }) {
      straightGroup.visible = !crossed;
      crossGroup.visible = crossed;

      strAMat.emissive.setHex(0xe87b22);
      strAMat.emissiveIntensity = !crossed && upperInLive ? 0.65 : 0;
      strBMat.emissive.setHex(0xe87b22);
      strBMat.emissiveIntensity = !crossed && lowerInLive ? 0.65 : 0;

      crsABMat.emissive.setHex(0xe87b22);
      crsABMat.emissiveIntensity = crossed && upperInLive ? 0.65 : 0;
      crsBAMat.emissive.setHex(0xe87b22);
      crsBAMat.emissiveIntensity = crossed && lowerInLive ? 0.65 : 0;

      baseMat.emissive.setHex(highlighted ? 0xc65d20 : 0x000000);
      baseMat.emissiveIntensity = highlighted ? 0.14 : 0;
    },
  };
}

export interface BulbHandle {
  group: THREE.Group;
  inPos: THREE.Vector3;
  outPos: THREE.Vector3;
  update: (opts: {
    brightness: number;
    installed?: boolean;
    overheated?: boolean;
    highlighted?: boolean;
  }) => void;
}

/**
 * Showcase miniature incandescent lamp module with ceramic holder, ribbed E27 brass threads,
 * physical clear blown-glass bulb, internal glass stem + coiled tungsten filament,
 * localized glow, and realistic spinning unscrew animation.
 */
export function createIncandescentBulb(options?: {
  position?: [number, number, number];
  actionId?: string;
  label?: string;
  partId?: string;
  scale?: number;
}): BulbHandle {
  const pos = options?.position ?? [2.15, 0.34, 0.25];
  const s = options?.scale ?? 1;
  const group = new THREE.Group();
  group.position.set(...pos);
  group.scale.setScalar(s);

  group.add(createContactShadow(1.48, 1.48, 0.004));

  const baseMat = createWoodMaterial(PALETTE.woodPlinth);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 1.4), baseMat);
  base.position.y = 0.11;
  base.castShadow = true;
  base.receiveShadow = true;
  addInkEdges(base, 24, PALETTE.ink, 0.94);
  group.add(base);

  // Corner mounting screws
  for (const sx of [-0.56, 0.56]) {
    for (const sz of [-0.56, 0.56]) {
      if (sx < 0) continue; // terminals occupy left side
      const sc = createScrewHead(0.032);
      sc.position.set(sx, 0.2, sz);
      group.add(sc);
    }
  }

  // Binding posts with internal copper bus strips leading to socket
  const tLeft = createTerminalPost(PALETTE.live, 0.82);
  tLeft.position.set(-0.5, 0.2, -0.44);
  group.add(tLeft);

  const tRight = createTerminalPost(PALETTE.neutral, 0.82);
  tRight.position.set(-0.5, 0.2, 0.44);
  group.add(tRight);

  const copperStripMat = createMetalMaterial('copper');
  const stripL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.025, 0.08), copperStripMat);
  stripL.position.set(-0.28, 0.215, -0.3);
  stripL.rotation.y = -0.5;
  const stripR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.025, 0.08), copperStripMat);
  stripR.position.set(-0.28, 0.215, 0.3);
  stripR.rotation.y = 0.5;
  group.add(stripL, stripR);

  // Glazed white porcelain lamp holder (stepped profile)
  const porcelainMat = new THREE.MeshStandardMaterial({
    color: PALETTE.ceramic,
    roughness: 0.24,
    metalness: 0.02,
  });
  const collarLow = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.14, 28), porcelainMat);
  collarLow.position.y = 0.27;
  collarLow.castShadow = true;
  group.add(collarLow);

  const collarHigh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.16, 28), porcelainMat);
  collarHigh.position.y = 0.42;
  collarHigh.castShadow = true;
  group.add(collarHigh);

  // Brass inner socket rim & bottom center contact tab
  const socketRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.31, 0.22, 24, 1, true),
    createMetalMaterial('brass', { side: THREE.DoubleSide }),
  );
  socketRim.position.y = 0.55;
  group.add(socketRim);

  const centerTab = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.05, 14),
    createMetalMaterial('brass'),
  );
  centerTab.position.y = 0.48;
  group.add(centerTab);

  // Removable E27 Bulb sub-assembly
  const bulbSub = new THREE.Group();
  bulbSub.position.y = 0.56;
  group.add(bulbSub);

  // Ribbed E27 Edison brass screw base
  const brassMat = createMetalMaterial('brass');
  const screwCore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.28, 22), brassMat);
  screwCore.position.y = 0.06;
  bulbSub.add(screwCore);

  for (let i = 0; i < 4; i++) {
    const thread = new THREE.Mesh(new THREE.TorusGeometry(0.235 - i * 0.004, 0.02, 8, 22), brassMat);
    thread.rotation.x = Math.PI / 2;
    thread.position.y = -0.02 + i * 0.065;
    bulbSub.add(thread);
  }

  // Dark glass insulator tip at very bottom of bulb
  const tipIns = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.08, 16),
    createMatteABS(0x2b2d32, { roughness: 0.3 }),
  );
  tipIns.rotation.x = Math.PI;
  tipIns.position.y = -0.11;
  bulbSub.add(tipIns);

  // Internal glass pinch stem + lead-in wires
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.09, 0.38, 12),
    createGlassMaterial({ opacity: 0.45 }),
  );
  stem.position.y = 0.36;
  bulbSub.add(stem);

  const leadMat = createMetalMaterial('steel');
  for (const lx of [-0.11, 0.11]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 8), leadMat);
    wire.position.set(lx, 0.48, 0);
    wire.rotation.z = lx > 0 ? -0.18 : 0.18;
    bulbSub.add(wire);
  }

  // Coiled tungsten filament arch
  const filCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 0.64, 0),
    new THREE.Vector3(-0.1, 0.78, 0),
    new THREE.Vector3(0, 0.83, 0),
    new THREE.Vector3(0.1, 0.78, 0),
    new THREE.Vector3(0.15, 0.64, 0),
  ]);
  const filMat = new THREE.MeshStandardMaterial({
    color: 0x5c5750,
    emissive: 0xffd268,
    emissiveIntensity: 0,
    roughness: 0.3,
  });
  const filament = new THREE.Mesh(new THREE.TubeGeometry(filCurve, 22, 0.018, 8, false), filMat);
  bulbSub.add(filament);

  // Physical clear blown-glass envelope (pear neck + globe) with crisp cartoon ink silhouette!
  const glassMat = createGlassMaterial({
    color: 0xfffef5,
    emissive: 0xffd75e,
    emissiveIntensity: 0,
    opacity: 0.34,
  });
  const glassNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.28, 22), glassMat);
  glassNeck.position.y = 0.32;
  glassNeck.userData.noOutline = true;
  bulbSub.add(glassNeck);

  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 20), glassMat);
  globe.position.y = 0.72;
  globe.userData.noOutline = true;
  bulbSub.add(globe);

  // Subtle crisp ink rim around glass bulb silhouette so unlit glass reads clearly on parchment!
  const globeInk = new THREE.Mesh(
    new THREE.SphereGeometry(0.518, 24, 20),
    new THREE.MeshBasicMaterial({ color: PALETTE.ink, side: THREE.BackSide }),
  );
  globeInk.position.y = 0.72;
  globeInk.userData.isInkOutline = true;
  globeInk.userData.noOutline = true;
  globeInk.raycast = () => {};
  bulbSub.add(globeInk);

  // Restrained localized filament halo (never washes out the rest of the scene)
  const halo = createGlowSprite(0xffe084, 1.9);
  halo.position.y = 0.74;
  bulbSub.add(halo);

  const light = new THREE.PointLight(0xffd272, 0, 4.6, 2.0);
  light.position.y = 0.76;
  bulbSub.add(light);

  if (options?.actionId) {
    markInteractive(group, options.actionId, options.label ?? '点击拧下或装回灯泡', options.partId);
  }

  let lift = 0;

  return {
    group,
    inPos: new THREE.Vector3(pos[0] - 0.5 * s, pos[1] + 0.36 * s, pos[2] - 0.44 * s),
    outPos: new THREE.Vector3(pos[0] - 0.5 * s, pos[1] + 0.36 * s, pos[2] + 0.44 * s),
    update({ brightness, installed = true, overheated = false, highlighted = false }) {
      const targetLift = installed ? 0 : 1;
      lift += (targetLift - lift) * 0.15;
      // Realistic screw-out spin while lifting & parking beside socket
      bulbSub.position.y = 0.56 + lift * 0.68;
      bulbSub.position.x = lift * 0.34;
      bulbSub.rotation.y = lift * Math.PI * 2.2;
      bulbSub.rotation.z = -lift * 0.28;

      const b = installed ? THREE.MathUtils.clamp(brightness, 0, 1.35) : 0;
      filMat.color.setHex(b > 0.04 ? 0xfff8dc : 0x5c5750);
      filMat.emissive.setHex(overheated ? 0xff7722 : 0xffd268);
      filMat.emissiveIntensity = b * 4.5;

      glassMat.emissive.setHex(overheated ? 0xff7b33 : 0xffd773);
      glassMat.emissiveIntensity = b * 0.42;
      glassMat.opacity = 0.28 + Math.min(0.28, b * 0.22);

      halo.material.opacity = Math.min(0.72, b * 0.64);
      halo.scale.setScalar(1.35 + b * 0.85);
      light.intensity = b * 2.1;

      baseMat.emissive.setHex(highlighted ? 0xc65d20 : 0x000000);
      baseMat.emissiveIntensity = highlighted ? 0.14 : 0;
    },
  };
}

export interface ApplianceHandle {
  group: THREE.Group;
  inPos: THREE.Vector3;
  outPos: THREE.Vector3;
  earthPos: THREE.Vector3;
  setActive: (on: boolean, opts?: { fault?: boolean; glowIntensity?: number; highlighted?: boolean }) => void;
}

/**
 * Refined miniature industrial household appliance housing (with brushed accent lid,
 * ventilation louvres, pilot LED bezel, rear terminal posts, and contact AO shadow).
 */
export function createApplianceBlock(options: {
  position: [number, number, number];
  name: string;
  wattsText: string;
  color: number;
  size?: [number, number, number];
  terminalsSide?: 'left' | 'right' | 'front' | 'back';
  showEarth?: boolean;
  actionId?: string;
  partId?: string;
}): ApplianceHandle {
  const [w, h, d] = options.size ?? [1.14, 0.86, 0.94];
  const side = options.terminalsSide ?? 'left';
  const group = new THREE.Group();
  group.position.set(...options.position);

  group.add(createContactShadow(w, d, 0.004));

  const labelTex = createPlateTexture((ctx, cw, ch) => {
    ctx.fillStyle = '#f5f3ec';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#d4d0c5';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, cw - 20, ch - 20);
    ctx.fillStyle = '#252621';
    ctx.font = '700 54px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(options.name, cw / 2, ch * 0.44);
    ctx.fillStyle = '#c65d20';
    ctx.font = '700 40px "JetBrains Mono", monospace';
    ctx.fillText(options.wattsText, cw / 2, ch * 0.78);
  });

  // Base plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.04, 0.09, d - 0.04),
    createMatteABS(PALETTE.absDark),
  );
  plinth.position.y = 0.045;
  group.add(plinth);

  // Softened matte ABS casing (desaturated slightly for refined miniature look)
  const softColor = new THREE.Color(options.color).lerp(new THREE.Color(0xf2efe8), 0.32);
  const bodyMat = createMatteABS(softColor);
  const mats = [
    bodyMat,
    bodyMat,
    createMatteABS(0xffffff, { map: labelTex }),
    bodyMat,
    bodyMat,
    bodyMat,
  ];
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.09, d), mats);
  mesh.position.y = 0.09 + (h - 0.09) / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  addInkEdges(mesh, 32, PALETTE.ink, 0.2);
  group.add(mesh);

  // Front aluminum accent trim + pilot LED
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.78, 0.06, 0.03),
    createMetalMaterial('aluminum'),
  );
  trim.position.set(0, h * 0.72, d / 2 + 0.01);
  group.add(trim);

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.25,
  });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), ledMat);
  led.position.set(w * 0.34, h * 0.72, d / 2 + 0.028);
  group.add(led);

  // Side/front/back binding posts so cables visibly terminate into real connectors
  const termL = createTerminalPost(PALETTE.live, 0.66);
  const termN = createTerminalPost(PALETTE.neutral, 0.66);
  const termY = h * 0.45;
  let inPos: THREE.Vector3;
  let outPos: THREE.Vector3;

  if (side === 'right') {
    termL.rotation.z = -Math.PI / 2;
    termL.position.set(w / 2, termY, -0.18);
    termN.rotation.z = -Math.PI / 2;
    termN.position.set(w / 2, termY, 0.18);
    inPos = new THREE.Vector3(options.position[0] + w / 2 + 0.14, options.position[1] + termY, options.position[2] - 0.18);
    outPos = new THREE.Vector3(options.position[0] + w / 2 + 0.14, options.position[1] + termY, options.position[2] + 0.18);
  } else if (side === 'front') {
    termL.rotation.x = Math.PI / 2;
    termL.position.set(-0.2, termY, d / 2);
    termN.rotation.x = Math.PI / 2;
    termN.position.set(0.2, termY, d / 2);
    inPos = new THREE.Vector3(options.position[0] - 0.2, options.position[1] + termY, options.position[2] + d / 2 + 0.14);
    outPos = new THREE.Vector3(options.position[0] + 0.2, options.position[1] + termY, options.position[2] + d / 2 + 0.14);
  } else if (side === 'back') {
    termL.rotation.x = -Math.PI / 2;
    termL.position.set(-0.2, termY, -d / 2);
    termN.rotation.x = -Math.PI / 2;
    termN.position.set(0.2, termY, -d / 2);
    inPos = new THREE.Vector3(options.position[0] - 0.2, options.position[1] + termY, options.position[2] - d / 2 - 0.14);
    outPos = new THREE.Vector3(options.position[0] + 0.2, options.position[1] + termY, options.position[2] - d / 2 - 0.14);
  } else {
    termL.rotation.z = Math.PI / 2;
    termL.position.set(-w / 2, termY, -0.18);
    termN.rotation.z = Math.PI / 2;
    termN.position.set(-w / 2, termY, 0.18);
    inPos = new THREE.Vector3(options.position[0] - w / 2 - 0.14, options.position[1] + termY, options.position[2] - 0.18);
    outPos = new THREE.Vector3(options.position[0] - w / 2 - 0.14, options.position[1] + termY, options.position[2] + 0.18);
  }
  group.add(termL, termN);

  let earthPos = new THREE.Vector3(options.position[0], options.position[1] + h * 0.28, options.position[2] + d / 2 + 0.14);
  if (options.showEarth) {
    const termE = createTerminalPost(PALETTE.earth, 0.68);
    termE.rotation.x = Math.PI / 2;
    termE.position.set(0, h * 0.28, d / 2);
    group.add(termE);
  } else {
    earthPos = new THREE.Vector3(options.position[0], options.position[1] + h * 0.28, options.position[2] + d / 2);
  }

  if (options.actionId) {
    markInteractive(group, options.actionId, `点击切换 ${options.name}`, options.partId);
  }

  return {
    group,
    inPos,
    outPos,
    earthPos,
    setActive(on: boolean, opts?: { fault?: boolean; glowIntensity?: number; highlighted?: boolean }) {
      if (opts?.fault) {
        bodyMat.emissive.setHex(PALETTE.faultRed);
        bodyMat.emissiveIntensity = 0.45;
        ledMat.color.setHex(0xef4444);
        ledMat.emissive.setHex(0xef4444);
        ledMat.emissiveIntensity = 1.0;
      } else if (on) {
        bodyMat.emissive.setHex(opts?.highlighted ? 0xc65d20 : 0xdf922b);
        bodyMat.emissiveIntensity = opts?.highlighted ? 0.18 : (opts?.glowIntensity ?? 0.06);
        ledMat.color.setHex(0x22c55e);
        ledMat.emissive.setHex(0x22c55e);
        ledMat.emissiveIntensity = 0.9;
      } else {
        bodyMat.emissive.setHex(opts?.highlighted ? 0xc65d20 : 0x000000);
        bodyMat.emissiveIntensity = opts?.highlighted ? 0.14 : 0;
        ledMat.color.setHex(0x64748b);
        ledMat.emissive.setHex(0x000000);
        ledMat.emissiveIntensity = 0;
      }
    },
  };
}
