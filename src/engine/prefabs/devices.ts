import * as THREE from 'three';
import {
  PALETTE,
  addInkEdges,
  addOutlineHull,
  createContactShadow,
  createGlowSprite,
  createMatteABS,
  createMetalMaterial,
  createPlateTexture,
  createToonMaterial,
  markInteractive,
} from '../toonMaterials';
import { createTerminalPost } from './core';

/**
 * Open transparent-top 3-pin plug with L, N, PE brass pins, cord grip, and internal cartridge fuse.
 */
export function createThreePinPlug(position: [number, number, number] = [0.2, 0.32, 0.15]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(2.6, 2.4, 0.004));

  // Insulated white plug base shell
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.34, 2.3),
    createToonMaterial(PALETTE.ivoryBox),
  );
  base.position.y = 0.17;
  base.castShadow = true;
  base.receiveShadow = true;
  addInkEdges(base, 22);
  group.add(base);

  // Subtle transparent top cover frame (depthWrite: false avoids sorting artifacts)
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(2.48, 0.42, 2.28),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.14,
      roughness: 0.15,
      depthWrite: false,
    }),
  );
  cover.position.y = 0.55;
  addInkEdges(cover, 24, 0x6b6052);
  group.add(cover);

  // Brass pins (Earth top-center, Neutral left, Live right) with real terminal screw heads
  const makePin = (x: number, z: number, height: number, badge: string, color: number) => {
    const pin = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, height, 0.22),
      createMetalMaterial('brass'),
    );
    pin.position.set(x, 0.34 + height / 2, z);
    pin.castShadow = true;
    addInkEdges(pin, 22);
    group.add(pin);

    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16),
      createMatteABS(color, { roughness: 0.45 }),
    );
    ring.position.set(x, 0.38, z);
    group.add(ring);

    // Side brass terminal screw on pin collar
    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.08, 12),
      createMetalMaterial('brass', { color: PALETTE.brassBright }),
    );
    screw.position.set(x, 0.42, z + 0.12);
    screw.rotation.x = Math.PI / 2;
    group.add(screw);

    const plateTex = createPlateTexture(
      (ctx, cw, ch) => {
        ctx.fillStyle = '#faf6ee';
        ctx.fillRect(0, 0, cw, ch);
        ctx.fillStyle = '#221c16';
        ctx.font = 'bold 130px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badge, cw / 2, ch / 2);
      },
      192,
      192,
    );
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.32),
      new THREE.MeshBasicMaterial({ map: plateTex }),
    );
    label.rotation.x = -Math.PI / 2;
    label.position.set(x, 0.35, z - 0.34);
    group.add(label);
    return pin;
  };

  makePin(0, -0.68, 0.56, 'E', PALETTE.earth);
  makePin(-0.74, 0.08, 0.44, 'N', PALETTE.neutral);
  makePin(0.74, -0.18, 0.44, 'L', PALETTE.live);

  // Internal 13A cartridge fuse sitting IN SERIES between incoming L wire clip and Live pin
  const fuseMat = createToonMaterial(0xf2d9b1);
  const fuseBody = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.58, 16), fuseMat);
  fuseBody.rotation.x = Math.PI / 2;
  fuseBody.position.set(0.74, 0.46, 0.32);
  addOutlineHull(fuseBody, 1.08);
  group.add(fuseBody);

  const cap1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.14, 16),
    createMetalMaterial('brass'),
  );
  cap1.rotation.x = Math.PI / 2;
  cap1.position.set(0.74, 0.46, 0.02);
  group.add(cap1);

  const cap2 = cap1.clone();
  cap2.position.z = 0.62;
  group.add(cap2);

  // Brass bridge linking fuse upper clip directly to Live pin base
  const fuseBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.06, 0.22),
    createMetalMaterial('brass'),
  );
  fuseBridge.position.set(0.74, 0.42, -0.08);
  group.add(fuseBridge);

  // Cable grip clamp + black outer rubber flex sheath & strain-relief boot
  const grip = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.22, 0.28),
    createMatteABS(0x475569),
  );
  grip.position.set(0, 0.45, 0.92);
  addInkEdges(grip, 22);
  group.add(grip);

  const rubberMat = createMatteABS(PALETTE.rubber, { roughness: 0.78 });
  const strainBoot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.21, 0.38, 18),
    rubberMat,
  );
  strainBoot.rotation.x = Math.PI / 2;
  strainBoot.position.set(0, 0.44, 1.24);
  group.add(strainBoot);

  const outerSheath = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.155, 0.54, 18),
    rubberMat,
  );
  outerSheath.rotation.x = Math.PI / 2;
  outerSheath.position.set(0, 0.44, 1.56);
  outerSheath.castShadow = true;
  group.add(outerSheath);

  // Right-side molded test-socket output block with real brass L & N output binding posts
  const outBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.34, 1.05),
    createMatteABS(PALETTE.absDark),
  );
  outBlock.position.set(1.36, 0.22, 0.08);
  group.add(outBlock);

  const outLPost = createTerminalPost(PALETTE.live, 0.78);
  outLPost.rotation.z = -Math.PI / 2;
  outLPost.position.set(1.46, 0.24, -0.2);
  const outNPost = createTerminalPost(PALETTE.neutral, 0.78);
  outNPost.rotation.z = -Math.PI / 2;
  outNPost.position.set(1.46, 0.24, 0.32);
  group.add(outLPost, outNPost);

  // Left-side mains cable entry junction block feeding into the black outer flex sheath
  const entryBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.34, 0.68),
    createMatteABS(PALETTE.absDark),
  );
  entryBox.position.set(0, 0.17, 1.92);
  entryBox.castShadow = true;
  group.add(entryBox);

  const inEPost = createTerminalPost(PALETTE.earth, 0.66);
  inEPost.rotation.z = Math.PI / 2;
  inEPost.position.set(-0.42, 0.2, 1.68);
  const inLPost = createTerminalPost(PALETTE.live, 0.66);
  inLPost.rotation.z = Math.PI / 2;
  inLPost.position.set(-0.42, 0.2, 1.92);
  const inNPost = createTerminalPost(PALETTE.neutral, 0.66);
  inNPost.rotation.z = Math.PI / 2;
  inNPost.position.set(-0.42, 0.2, 2.16);
  group.add(inLPost, inNPost, inEPost);

  return {
    group,
    fuseBody,
    anchors: {
      gripL: new THREE.Vector3(position[0] + 0.14, position[1] + 0.44, position[2] + 0.92),
      gripN: new THREE.Vector3(position[0] - 0.14, position[1] + 0.44, position[2] + 0.92),
      gripE: new THREE.Vector3(position[0], position[1] + 0.46, position[2] + 0.92),
      pinE: new THREE.Vector3(position[0], position[1] + 0.46, position[2] - 0.56),
      pinN: new THREE.Vector3(position[0] - 0.74, position[1] + 0.46, position[2] + 0.18),
      pinL: new THREE.Vector3(position[0] + 0.74, position[1] + 0.46, position[2] + 0.66),
      outLive: new THREE.Vector3(position[0] + 1.64, position[1] + 0.24, position[2] - 0.2),
      outNeutral: new THREE.Vector3(position[0] + 1.64, position[1] + 0.24, position[2] + 0.32),
      mainsInL: new THREE.Vector3(position[0] - 0.58, position[1] + 0.2, position[2] + 1.92),
      mainsInN: new THREE.Vector3(position[0] - 0.58, position[1] + 0.2, position[2] + 2.16),
      mainsInE: new THREE.Vector3(position[0] - 0.58, position[1] + 0.2, position[2] + 1.68),
    },
    setFuseInstalled(installed: boolean, blown = false) {
      fuseBody.visible = installed;
      cap1.visible = installed;
      cap2.visible = installed;
      fuseMat.color.setHex(blown ? 0x3b2f2f : 0xf2d9b1);
      fuseMat.emissive.setHex(blown ? 0xdc2626 : 0x000000);
      fuseMat.emissiveIntensity = blown ? 0.4 : 0;
    },
  };
}

/**
 * Spinning-disc domestic kWh Energy Meter with dynamic numeric display.
 */
export function createEnergyMeter(position: [number, number, number] = [0, 0.32, -0.35]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(2.6, 2.4, 0.004));

  const casing = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.15, 1.05),
    createToonMaterial(PALETTE.ivoryBox),
  );
  casing.position.y = 1.08;
  casing.castShadow = true;
  casing.receiveShadow = true;
  addInkEdges(casing, 22);
  group.add(casing);

  // Dynamic kWh digital canvas face
  const lcdCanvas = document.createElement('canvas');
  lcdCanvas.width = 512;
  lcdCanvas.height = 256;
  const lcdCtx = lcdCanvas.getContext('2d')!;
  const lcdTex = new THREE.CanvasTexture(lcdCanvas);
  lcdTex.colorSpace = THREE.SRGBColorSpace;

  const lcdFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.66, 0.82),
    new THREE.MeshBasicMaterial({ map: lcdTex }),
  );
  lcdFace.position.set(0, 1.48, 0.535);
  group.add(lcdFace);

  // Spinning aluminum eddy-current disc visible in window
  const discGroup = new THREE.Group();
  discGroup.position.set(0, 0.72, 0.45);
  group.add(discGroup);

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.05, 28),
    createToonMaterial(0xd7dde6),
  );
  addOutlineHull(disc, 1.04);
  discGroup.add(disc);

  const mark = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.07, 0.24),
    createToonMaterial(PALETTE.faultRed),
  );
  mark.position.set(0, 0, 0.48);
  discGroup.add(mark);

  // Recessed dark side terminal strips with 4 real brass binding posts (L-in, N-in, L-out, N-out)
  const leftStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.72, 0.72),
    createMatteABS(PALETTE.absDark),
  );
  leftStrip.position.set(-1.06, 0.54, 0);
  const rightStrip = leftStrip.clone();
  rightStrip.position.x = 1.06;
  group.add(leftStrip, rightStrip);

  const makeSidePost = (side: -1 | 1, y: number, z: number, color: number) => {
    const p = createTerminalPost(color, 0.78);
    p.rotation.z = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    p.position.set(side * 1.08, y, z);
    group.add(p);
    return new THREE.Vector3(position[0] + side * 1.25, position[1] + y, position[2] + z);
  };

  const inL = makeSidePost(-1, 0.68, -0.18, PALETTE.live);
  const inN = makeSidePost(-1, 0.42, 0.18, PALETTE.neutral);
  const outL = makeSidePost(1, 0.68, -0.18, PALETTE.live);
  const outN = makeSidePost(1, 0.42, 0.18, PALETTE.neutral);

  let lastDisplay = '';

  return {
    group,
    inL,
    inN,
    outL,
    outN,
    update(kwh: number, powerW: number, dt: number) {
      discGroup.rotation.y += dt * (powerW / 450);
      const formatted = kwh.toFixed(3).padStart(7, '0');
      const key = `${formatted}|${Math.round(powerW)}`;
      if (key === lastDisplay) return;
      lastDisplay = key;

      lcdCtx.fillStyle = '#dce8d3';
      lcdCtx.fillRect(0, 0, 512, 256);
      lcdCtx.strokeStyle = '#334155';
      lcdCtx.lineWidth = 10;
      lcdCtx.strokeRect(8, 8, 496, 240);
      lcdCtx.fillStyle = '#18241b';
      lcdCtx.font = 'bold 78px "JetBrains Mono", monospace';
      lcdCtx.textAlign = 'center';
      lcdCtx.fillText(`${formatted}`, 256, 118);
      lcdCtx.font = 'bold 34px "PingFang SC", sans-serif';
      lcdCtx.fillStyle = '#36533e';
      lcdCtx.fillText(`千瓦时 (kWh)  ·  ${Math.round(powerW)} W`, 256, 200);
      lcdTex.needsUpdate = true;
    },
  };
}

/**
 * Cutaway Glass Cartridge Fuse Holder showing a visible thin filament wire that glows and snaps.
 */
export function createCutawayFuse(position: [number, number, number] = [0.1, 0.32, -0.35]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(2.6, 2.4, 0.004));

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.22, 1.15),
    createToonMaterial(0xdecba8),
  );
  base.position.y = 0.11;
  base.castShadow = true;
  addInkEdges(base, 22);
  group.add(base);

  // Brass end clips + external binding posts & copper bus tabs
  const makeCap = (x: number, side: -1 | 1) => {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.38, 18),
      createMetalMaterial('brass'),
    );
    cap.rotation.z = Math.PI / 2;
    cap.position.set(x, 0.56, 0);
    cap.castShadow = true;
    group.add(cap);

    // Pedestal clip + brass binding post outside the cap
    const ped = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.26, 0.3),
      createMetalMaterial('copper'),
    );
    ped.position.set(x, 0.3, 0);
    group.add(ped);

    const post = createTerminalPost(PALETTE.live, 0.78);
    post.position.set(side * 1.08, 0.22, 0);
    group.add(post);

    const tab = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.04, 0.14),
      createMetalMaterial('copper'),
    );
    tab.position.set(side * 0.96, 0.24, 0);
    group.add(tab);
  };
  makeCap(-0.78, -1);
  makeCap(0.78, 1);

  // Glass tube
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 1.38, 20),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
      roughness: 0.12,
    }),
  );
  glass.rotation.z = Math.PI / 2;
  glass.position.y = 0.56;
  group.add(glass);

  // Intact thin fuse wire
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0xc87038,
    emissive: 0xff6600,
    emissiveIntensity: 0,
  });
  const intactWire = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.36, 10), wireMat);
  intactWire.rotation.z = Math.PI / 2;
  intactWire.position.y = 0.56;
  group.add(intactWire);

  // Blown wire stubs (shown when melted)
  const stubL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.44, 10),
    createToonMaterial(0x3a2e2a),
  );
  stubL.rotation.z = Math.PI / 2 + 0.28;
  stubL.position.set(-0.46, 0.5, 0);
  stubL.visible = false;
  group.add(stubL);

  const stubR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.44, 10),
    createToonMaterial(0x3a2e2a),
  );
  stubR.rotation.z = Math.PI / 2 - 0.32;
  stubR.position.set(0.46, 0.48, 0);
  stubR.visible = false;
  group.add(stubR);

  const glow = createGlowSprite(0xff7722, 1.8);
  glow.position.y = 0.56;
  group.add(glow);

  return {
    group,
    inPos: new THREE.Vector3(position[0] - 1.08, position[1] + 0.38, position[2]),
    outPos: new THREE.Vector3(position[0] + 1.08, position[1] + 0.38, position[2]),
    update(heat: number, blown: boolean) {
      intactWire.visible = !blown;
      stubL.visible = blown;
      stubR.visible = blown;
      if (!blown) {
        const h = THREE.MathUtils.clamp(heat, 0, 1);
        wireMat.emissiveIntensity = h * 2.6;
        glow.material.opacity = h > 0.2 ? (h - 0.2) * 0.95 : 0;
      } else {
        glow.material.opacity = 0;
      }
    },
  };
}

/**
 * Cutaway Miniature Circuit Breaker (MCB) with bending bimetallic strip,
 * magnetic solenoid coil, and clickable trip lever.
 */
export function createCutawayMCB(options?: {
  position?: [number, number, number];
  actionId?: string;
  rating?: string;
}) {
  const pos = options?.position ?? [0.1, 0.32, -0.35];
  const group = new THREE.Group();
  group.position.set(...pos);
  group.add(createContactShadow(1.85, 1.1, 0.004));

  // Back wall + translucent front housing
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 2.25, 0.34),
    createToonMaterial(PALETTE.ivoryBox),
  );
  back.position.set(0, 1.12, -0.38);
  back.castShadow = true;
  addInkEdges(back, 22);
  group.add(back);

  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 2.26, 0.92),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.18,
      roughness: 0.2,
      depthWrite: false,
    }),
  );
  shell.position.set(0, 1.12, 0.02);
  addInkEdges(shell, 24, 0x3b352e);
  group.add(shell);

  // Left & Right side brass binding posts + internal copper bus links to strip & solenoid
  const termIn = createTerminalPost(PALETTE.live, 0.78);
  termIn.rotation.z = Math.PI / 2;
  termIn.position.set(-0.88, 0.56, 0.05);
  const termOut = createTerminalPost(PALETTE.live, 0.78);
  termOut.rotation.z = -Math.PI / 2;
  termOut.position.set(0.88, 0.56, 0.05);
  group.add(termIn, termOut);

  const busIn = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.07, 0.12),
    createMetalMaterial('copper'),
  );
  busIn.position.set(-0.66, 0.56, 0.05);
  const busMid = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.06, 0.1),
    createMetalMaterial('copper'),
  );
  busMid.position.set(-0.04, 1.16, 0.05);
  const busOut = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.07, 0.12),
    createMetalMaterial('copper'),
  );
  busOut.position.set(0.66, 0.56, 0.05);
  group.add(busIn, busMid, busOut);

  // Bimetallic thermal strip (bottom-left)
  const stripPivot = new THREE.Group();
  stripPivot.position.set(-0.46, 0.38, 0.05);
  group.add(stripPivot);

  const stripMat = createToonMaterial(0xd97706);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.95, 0.22), stripMat);
  strip.position.y = 0.48;
  addInkEdges(strip, 22);
  stripPivot.add(strip);

  // Magnetic solenoid coil (right side)
  const coilMat = createToonMaterial(PALETTE.copper);
  const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 18), coilMat);
  coil.position.set(0.38, 0.78, 0.05);
  addOutlineHull(coil, 1.07);
  group.add(coil);

  const plunger = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.56, 12),
    createToonMaterial(PALETTE.darkSteel),
  );
  plunger.position.set(0.38, 1.18, 0.05);
  group.add(plunger);

  // Front toggle switch + status window
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, 1.56, 0.46);
  group.add(leverPivot);

  const lever = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.16, 0.42),
    createToonMaterial(PALETTE.neutral),
  );
  lever.position.z = 0.18;
  addInkEdges(lever, 22);
  leverPivot.add(lever);

  const flagMat = createToonMaterial(0x16a34a);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.06), flagMat);
  flag.position.set(0, 1.88, 0.48);
  group.add(flag);

  if (options?.actionId) {
    markInteractive(group, options.actionId, '点击合闸 / 断开空开');
  }

  let leverAngle = -0.45;

  return {
    group,
    inPos: new THREE.Vector3(pos[0] - 1.06, pos[1] + 0.56, pos[2] + 0.05),
    outPos: new THREE.Vector3(pos[0] + 1.06, pos[1] + 0.56, pos[2] + 0.05),
    update(opts: { tripped: boolean; heat: number; magneticPulse: boolean }) {
      const targetAngle = opts.tripped ? 0.58 : -0.45;
      leverAngle += (targetAngle - leverAngle) * 0.22;
      leverPivot.rotation.x = leverAngle;

      // Thermal strip bends towards latch as heat rises
      stripPivot.rotation.z = -THREE.MathUtils.clamp(opts.heat, 0, 1) * 0.44;
      stripMat.emissive.setHex(0xef4444);
      stripMat.emissiveIntensity = opts.heat * 0.85;

      // Magnetic coil plunger snaps upward on short circuit
      plunger.position.y = opts.magneticPulse ? 1.48 : 1.18;
      coilMat.emissive.setHex(0xf59e0b);
      coilMat.emissiveIntensity = opts.magneticPulse ? 0.85 : 0;

      flagMat.color.setHex(opts.tripped ? 0x22c55e : 0xdc2626);
    },
  };
}

/**
 * Cutaway RCD (Residual Current Device) with toroidal sensing core & Test button 'T'.
 */
export function createCutawayRCD(options?: {
  position?: [number, number, number];
  tripActionId?: string;
  testActionId?: string;
}) {
  const pos = options?.position ?? [0.1, 0.32, -0.25];
  const group = new THREE.Group();
  group.position.set(...pos);
  group.add(createContactShadow(1.85, 1.1, 0.004));

  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 2.05, 0.85),
    new THREE.MeshStandardMaterial({
      color: 0xf7f2e7,
      transparent: true,
      opacity: 0.18,
      roughness: 0.2,
      depthWrite: false,
    }),
  );
  housing.position.set(0, 1.04, 0);
  addInkEdges(housing, 24, 0x3b352e);
  group.add(housing);

  const backPlate = new THREE.Mesh(
    new THREE.BoxGeometry(2.26, 2.0, 0.2),
    createToonMaterial(PALETTE.ivoryBox),
  );
  backPlate.position.set(0, 1.04, -0.34);
  addInkEdges(backPlate, 22);
  group.add(backPlate);

  // Toroidal magnetic balance core rotated so both Live & Neutral visibly pass THROUGH its center bore!
  const coreMat = createToonMaterial(PALETTE.darkSteel);
  const toroid = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.12, 14, 28), coreMat);
  toroid.position.set(0, 0.92, 0.06);
  toroid.rotation.y = Math.PI / 2;
  addOutlineHull(toroid, 1.05);
  group.add(toroid);

  // Sensing secondary pickup coil wound on top of the toroid
  const senseCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.045, 8, 16),
    createMetalMaterial('copper'),
  );
  senseCoil.position.set(0, 1.38, 0.06);
  group.add(senseCoil);

  // Internal Live (upper) & Neutral (lower) insulated conductors passing THROUGH the toroid center
  const intLive = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 2.32, 14),
    createMatteABS(PALETTE.live, { roughness: 0.4 }),
  );
  intLive.rotation.z = Math.PI / 2;
  intLive.position.set(0, 1.04, 0.06);
  const intNeut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 2.32, 14),
    createMatteABS(PALETTE.neutral, { roughness: 0.4 }),
  );
  intNeut.rotation.z = Math.PI / 2;
  intNeut.position.set(0, 0.78, 0.06);
  group.add(intLive, intNeut);

  // Real Left & Right Brass Binding Posts for Live & Neutral
  const makeRcdPost = (side: -1 | 1, y: number, color: number) => {
    const p = createTerminalPost(color, 0.76);
    p.rotation.z = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    p.position.set(side * 1.15, y, 0.06);
    group.add(p);
    return new THREE.Vector3(pos[0] + side * 1.32, pos[1] + y, pos[2] + 0.06);
  };
  const inL = makeRcdPost(-1, 1.04, PALETTE.live);
  const inN = makeRcdPost(-1, 0.78, PALETTE.neutral);
  const outL = makeRcdPost(1, 1.04, PALETTE.live);
  const outN = makeRcdPost(1, 0.78, PALETTE.neutral);

  // Test button 'T'
  const testBtn = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.24, 0.22),
    createToonMaterial(0xf59e0b),
  );
  testBtn.position.set(-0.62, 1.66, 0.44);
  addInkEdges(testBtn, 22);
  if (options?.testActionId) {
    markInteractive(testBtn, options.testActionId, '点击按下漏保测试按钮 T');
  }
  group.add(testBtn);

  // Reset / Trip toggle
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0.55, 1.58, 0.42);
  group.add(leverPivot);

  const lever = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.16, 0.36),
    createToonMaterial(PALETTE.live),
  );
  lever.position.z = 0.15;
  addInkEdges(lever, 22);
  if (options?.tripActionId) {
    markInteractive(lever, options.tripActionId, '点击合闸复位漏保');
  }
  leverPivot.add(lever);

  let angle = -0.45;

  return {
    group,
    inL,
    inN,
    outL,
    outN,
    update(opts: { tripped: boolean; imbalanceMa: number }) {
      const target = opts.tripped ? 0.56 : -0.45;
      angle += (target - angle) * 0.24;
      leverPivot.rotation.x = angle;

      const imbalanced = opts.imbalanceMa > 1;
      coreMat.emissive.setHex(opts.imbalanceMa >= 30 ? 0xdc2626 : 0xf59e0b);
      coreMat.emissiveIntensity = imbalanced ? Math.min(0.9, opts.imbalanceMa / 35) : 0;
    },
  };
}

/**
 * Multi-circuit domestic Consumer Unit / Distribution Board with:
 * - Left-side Mains Incoming Live/Neutral binding posts (`inLive`, `inNeutral`)
 * - Clickable DIN-rail MCB/RCD modules with printed Chinese rating labels
 * - Real bottom outgoing brass terminals per breaker (`circuitOut[id]`)
 * - Real visible Blue Neutral Busbar (`N-Bar`, `neutralBar[id]`) and Green PE Earth Bar (`PE-Bar`)
 */
export function createConsumerUnit(options: {
  position?: [number, number, number];
  circuits: Array<{ id: string; label: string; rating: string; actionId?: string }>;
}) {
  const pos = options.position ?? [0, 0.34, -1.15];
  const group = new THREE.Group();
  group.position.set(...pos);

  const count = options.circuits.length;
  const pitch = 0.84;
  const totalW = Math.max(3.8, count * pitch + 0.95);
  const boxH = 1.98;
  const boxD = 0.72;

  group.add(createContactShadow(totalW + 0.2, boxD + 0.5, 0.004));

  // Main warm-white ABS enclosure
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(totalW, boxH, boxD),
    createMatteABS(PALETTE.absWarmWhite),
  );
  box.position.y = boxH / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  addInkEdges(box, 30, PALETTE.ink, 0.2);
  group.add(box);

  // Extended front lower terminal apron housing the Neutral & Earth busbars
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(totalW, 0.22, 0.56),
    createMatteABS(PALETTE.absPanel),
  );
  apron.position.set(0, 0.11, boxD / 2 + 0.24);
  apron.castShadow = true;
  apron.receiveShadow = true;
  addInkEdges(apron, 30, PALETTE.ink, 0.18);
  group.add(apron);

  // Left-side Incoming Mains Binding Posts (L & N)
  const inLivePost = createTerminalPost(PALETTE.live, 0.82);
  inLivePost.rotation.z = Math.PI / 2;
  inLivePost.position.set(-totalW / 2, 1.38, 0.08);
  group.add(inLivePost);

  const inNeutPost = createTerminalPost(PALETTE.neutral, 0.82);
  inNeutPost.rotation.z = Math.PI / 2;
  inNeutPost.position.set(-totalW / 2, 0.44, 0.22);
  group.add(inNeutPost);

  // Brushed aluminum DIN mounting rail
  const dinRail = new THREE.Mesh(
    new THREE.BoxGeometry(totalW - 0.32, 0.22, 0.07),
    createMetalMaterial('aluminum'),
  );
  dinRail.position.set(0, 1.12, boxD / 2 + 0.02);
  group.add(dinRail);

  // Copper Live Busbar across top of breakers
  const busbar = new THREE.Mesh(
    new THREE.BoxGeometry(totalW - 0.48, 0.11, 0.1),
    createMetalMaterial('copper'),
  );
  busbar.position.set(0, 1.78, boxD / 2 + 0.04);
  group.add(busbar);

  // Visible Blue Neutral Busbar (N-Bar) along front apron
  const nBar = new THREE.Mesh(
    new THREE.BoxGeometry(totalW - 0.82, 0.075, 0.16),
    createMatteABS(PALETTE.neutral, { roughness: 0.45 }),
  );
  nBar.position.set(-0.22, 0.24, boxD / 2 + 0.36);
  group.add(nBar);

  // Visible Green Earth Busbar (PE-Bar) on front-right apron
  const peBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.075, 0.16),
    createMatteABS(PALETTE.earth, { roughness: 0.45 }),
  );
  peBar.position.set(totalW / 2 - 0.38, 0.24, boxD / 2 + 0.36);
  group.add(peBar);

  const levers: Record<string, { pivot: THREE.Group; flag: THREE.MeshToonMaterial; angle: number }> = {};
  const circuitOut: Record<string, THREE.Vector3> = {};
  const neutralBar: Record<string, THREE.Vector3> = {};

  options.circuits.forEach((c, i) => {
    const x = -((count - 1) * pitch) / 2 + i * pitch;
    const mod = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 1.18, 0.24),
      createMatteABS(0xefece4),
    );
    mod.position.set(x, 1.12, boxD / 2 + 0.12);
    mod.castShadow = true;
    addInkEdges(mod, 30, PALETTE.ink, 0.18);
    group.add(mod);

    // Printed Chinese label plate on lower face of each breaker module
    const lblTex = createPlateTexture(
      (ctx, cw, ch) => {
        ctx.fillStyle = '#f5f3ec';
        ctx.fillRect(0, 0, cw, ch);
        ctx.fillStyle = '#252621';
        ctx.font = '700 44px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(c.label, cw / 2, ch * 0.44);
        ctx.fillStyle = '#c65d20';
        ctx.font = '700 36px "JetBrains Mono", monospace';
        ctx.fillText(c.rating, cw / 2, ch * 0.8);
      },
      256,
      128,
    );
    const lblMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.32),
      new THREE.MeshBasicMaterial({ map: lblTex }),
    );
    lblMesh.position.set(x, 0.72, boxD / 2 + 0.246);
    group.add(lblMesh);

    const pivot = new THREE.Group();
    pivot.position.set(x, 1.16, boxD / 2 + 0.24);
    group.add(pivot);

    const leverColor = i === 0 ? PALETTE.faultRed : i === 1 ? PALETTE.warmAmber : PALETTE.neutral;
    const lever = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.13, 0.3),
      createMatteABS(leverColor, { roughness: 0.45 }),
    );
    lever.position.z = 0.12;
    lever.castShadow = true;
    if (c.actionId) {
      markInteractive(lever, c.actionId, `点击切换 ${c.label}`);
      markInteractive(mod, c.actionId, `点击切换 ${c.label}`);
    }
    pivot.add(lever);

    const flagMat = createMatteABS(0xdc2626);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.03), flagMat);
    flag.position.set(x, 1.44, boxD / 2 + 0.245);
    group.add(flag);

    // Outgoing Live brass terminal directly below each breaker
    const outTerm = createTerminalPost(PALETTE.live, 0.66);
    outTerm.position.set(x, 0.22, boxD / 2 + 0.12);
    group.add(outTerm);
    circuitOut[c.id] = new THREE.Vector3(pos[0] + x, pos[1] + 0.36, pos[2] + boxD / 2 + 0.12);

    // Paired Neutral brass screw terminal directly on the Blue N-Bar
    const nTermX = Math.min(x - 0.12, totalW / 2 - 0.82);
    const nTerm = createTerminalPost(PALETTE.neutral, 0.62);
    nTerm.position.set(nTermX, 0.27, boxD / 2 + 0.36);
    group.add(nTerm);
    neutralBar[c.id] = new THREE.Vector3(pos[0] + nTermX, pos[1] + 0.4, pos[2] + boxD / 2 + 0.36);

    levers[c.id] = { pivot, flag: flagMat, angle: -0.42 };
  });

  return {
    group,
    inLive: new THREE.Vector3(pos[0] - totalW / 2 - 0.18, pos[1] + 1.38, pos[2] + 0.08),
    inNeutral: new THREE.Vector3(pos[0] - totalW / 2 - 0.18, pos[1] + 0.44, pos[2] + 0.22),
    circuitOut,
    neutralBar,
    setStates(states: Record<string, boolean>) {
      for (const [id, on] of Object.entries(states)) {
        const entry = levers[id];
        if (!entry) continue;
        const target = on ? -0.45 : 0.52;
        entry.angle += (target - entry.angle) * 0.24;
        entry.pivot.rotation.x = entry.angle;
        entry.flag.color.setHex(on ? 0xdc2626 : 0x22c55e);
      }
    },
  };
}

/**
 * Stylized Earth Rod driven into soil cross-section.
 */
export function createEarthRod(position: [number, number, number] = [2.2, 0.32, 1.05]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(2.6, 2.4, 0.004));

  const soil = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.58, 1.15),
    createToonMaterial(PALETTE.soilBrown),
  );
  soil.position.y = 0.29;
  soil.castShadow = true;
  addInkEdges(soil, 22);
  group.add(soil);

  const grass = new THREE.Mesh(
    new THREE.BoxGeometry(1.17, 0.1, 1.17),
    createToonMaterial(0x4d9e58),
  );
  grass.position.y = 0.62;
  addInkEdges(grass, 22);
  group.add(grass);

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 1.05, 14),
    createToonMaterial(PALETTE.copper),
  );
  rod.position.y = 0.56;
  addOutlineHull(rod, 1.1);
  group.add(rod);

  const clamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.24),
    createMetalMaterial('brass'),
  );
  clamp.position.y = 0.92;
  addInkEdges(clamp, 22);
  group.add(clamp);

  const earthingLug = createTerminalPost(PALETTE.earth, 0.68);
  earthingLug.position.set(0, 0.98, 0);
  group.add(earthingLug);

  return {
    group,
    topPos: new THREE.Vector3(position[0], position[1] + 1.12, position[2]),
  };
}
