import * as THREE from 'three';
import {
  PALETTE,
  addInkEdges,
  createContactShadow,
  createGlassMaterial,
  createMatteABS,
  createMetalMaterial,
  createPlateTexture,
  createRubberMaterial,
  createScrewHead,
  markInteractive,
} from '../toonMaterials';
import { createTerminalPost } from './core';

export interface ChokeRegulatorHandle {
  group: THREE.Group;
  inPos: THREE.Vector3;
  outPos: THREE.Vector3;
  update: (opts: { gear: number; cutaway: boolean; highlighted?: boolean }) => void;
}

/**
 * Miniature industrial Fan Speed Choke Regulator with:
 * - 4 real mechanical piano keys (0, 1, 2, 3) clickable directly in 3D
 * - Transparent inspection window revealing laminated core & multi-tap copper windings
 * - Dynamic visual highlight of active winding sections per gear (100% / 50% / Bypass)
 */
export function createChokeSpeedRegulator(
  position: [number, number, number] = [-0.1, 0.34, 0.15],
): ChokeRegulatorHandle {
  const group = new THREE.Group();
  group.position.set(...position);

  const w = 1.95;
  const h = 0.72;
  const d = 1.62;

  group.add(createContactShadow(w, d, 0.004));

  // Dark recessed plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.04, 0.09, d - 0.04),
    createMatteABS(PALETTE.absDark),
  );
  plinth.position.y = 0.045;
  group.add(plinth);

  // Main warm-white ABS housing built as an open-top recessed cavity so top glass window clearly exposes coils!
  const housingMat = createMatteABS(PALETTE.absWarmWhite);
  const cavityFloor = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.14, 0.08, d * 0.52),
    createMatteABS(0x2a2d33, { roughness: 0.8 }),
  );
  cavityFloor.position.set(0, 0.14, -d * 0.22);
  group.add(cavityFloor);

  const wallH = h - 0.09;
  const wallY = 0.09 + wallH / 2;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, 0.14), housingMat);
  backWall.position.set(0, wallY, -d * 0.5 + 0.07);
  backWall.castShadow = true;
  const midWall = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, 0.12), housingMat);
  midWall.position.set(0, wallY, 0.04);
  midWall.castShadow = true;
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, wallH, d * 0.56), housingMat);
  leftWall.position.set(-w / 2 + 0.07, wallY, -d * 0.22);
  leftWall.castShadow = true;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, wallH, d * 0.56), housingMat);
  rightWall.position.set(w / 2 - 0.07, wallY, -d * 0.22);
  rightWall.castShadow = true;
  addInkEdges(backWall, 32, PALETTE.ink, 0.2);
  addInkEdges(leftWall, 32, PALETTE.ink, 0.2);
  addInkEdges(rightWall, 32, PALETTE.ink, 0.2);
  group.add(backWall, midWall, leftWall, rightWall);

  // Sloped front keyboard deck
  const frontDeck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.34, d * 0.44), housingMat);
  frontDeck.position.set(0, 0.26, d * 0.28);
  frontDeck.castShadow = true;
  frontDeck.receiveShadow = true;
  addInkEdges(frontDeck, 32, PALETTE.ink, 0.2);
  group.add(frontDeck);

  // Recessed key-well bezel
  const keyWell = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.08, 0.48),
    createMatteABS(PALETTE.absDark),
  );
  keyWell.position.set(0, 0.42, d * 0.28);
  group.add(keyWell);

  // 4 Interactive Mechanical Piano Keys (0, 1, 2, 3)
  const keys: Array<{ mesh: THREE.Mesh; mat: THREE.MeshToonMaterial; restY: number; curY: number }> = [];
  const keyLabels = ['0 关', '1 低', '2 中', '3 高'];
  for (let i = 0; i < 4; i++) {
    const x = -0.54 + i * 0.36;
    const keyTex = createPlateTexture(
      (ctx, cw, ch) => {
        ctx.fillStyle = i === 0 ? '#e6e1d7' : '#f7f5ef';
        ctx.fillRect(0, 0, cw, ch);
        ctx.strokeStyle = '#c8c3b8';
        ctx.lineWidth = 8;
        ctx.strokeRect(6, 6, cw - 12, ch - 12);
        ctx.fillStyle = i === 0 ? '#991b1b' : '#252621';
        ctx.font = '700 72px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(keyLabels[i], cw / 2, ch / 2);
      },
      192,
      192,
    );
    const kMat = createMatteABS(0xffffff, { roughness: 0.42 });
    const kTopMat = createMatteABS(0xffffff, { map: keyTex, roughness: 0.38 });
    const keyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.38), [
      kMat,
      kMat,
      kTopMat,
      kMat,
      kMat,
      kMat,
    ]);
    const restY = 0.51;
    keyMesh.position.set(x, restY, d * 0.28);
    keyMesh.castShadow = true;
    markInteractive(keyMesh, `set:gear:${i}`, `点击按下 ${keyLabels[i]} 琴键`, 'regulator');
    group.add(keyMesh);
    keys.push({ mesh: keyMesh, mat: kMat, restY, curY: restY });
  }

  // Transparent top inspection window rim (open frame so interior copper coils are crystal-clear!)
  const rimMat = createMetalMaterial('aluminum');
  const rimF = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.045, 0.07), rimMat);
  rimF.position.set(0, h + 0.015, 0.04);
  const rimB = rimF.clone();
  rimB.position.z = -d * 0.5 + 0.07;
  const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.72), rimMat);
  rimL.position.set(-0.81, h + 0.015, -d * 0.22);
  const rimR = rimL.clone();
  rimR.position.x = 0.81;
  group.add(rimF, rimB, rimL, rimR);

  const glassWindow = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.02, 0.68),
    createGlassMaterial({ opacity: 0.2, depthWrite: false }),
  );
  glassWindow.position.set(0, h + 0.028, -d * 0.22);
  group.add(glassWindow);

  // Internal Laminated Silicon-Steel Choke Core + 2 Tapped Copper Winding Coils (raised cleanly into view)
  const coilGroup = new THREE.Group();
  coilGroup.position.set(0, 0.45, -d * 0.22);
  group.add(coilGroup);

  const core = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.24, 0.3),
    createMetalMaterial('darkSteel'),
  );
  coilGroup.add(core);

  // Winding Section A (left half — active in Gear 1 & Gear 2)
  const coilAMat = createMetalMaterial('copper');
  const coilA = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.44, 20), coilAMat);
  coilA.rotation.z = Math.PI / 2;
  coilA.position.set(-0.28, 0.02, 0);
  coilGroup.add(coilA);

  // Winding Section B (right half — active ONLY in Gear 1)
  const coilBMat = createMetalMaterial('copper');
  const coilB = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.44, 20), coilBMat);
  coilB.rotation.z = Math.PI / 2;
  coilB.position.set(0.28, 0.02, 0);
  coilGroup.add(coilB);

  // Individual wire ridge rings on coils for rich macro-detail
  const ridgeMat = createMetalMaterial('copper', { color: 0xa6582a });
  for (let i = 0; i < 6; i++) {
    const rA = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.012, 6, 18), ridgeMat);
    rA.rotation.y = Math.PI / 2;
    rA.position.set(-0.44 + i * 0.064, 0.02, 0);
    coilGroup.add(rA);

    const rB = rA.clone();
    rB.position.x = 0.12 + i * 0.064;
    coilGroup.add(rB);
  }

  // Direct bypass brass bar (lights up in Gear 3 direct 230 V!)
  const bypassMat = createMetalMaterial('brass');
  const bypassBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.035, 0.06), bypassMat);
  bypassBar.position.set(0, 0.21, -0.2);
  coilGroup.add(bypassBar);

  // 4 corner screws
  for (const sx of [-w / 2 + 0.12, w / 2 - 0.12]) {
    for (const sz of [-d / 2 + 0.12, d / 2 - 0.12]) {
      const s = createScrewHead(0.03);
      s.position.set(sx, sz < 0 ? h : 0.43, sz);
      group.add(s);
    }
  }

  // Side brass terminals (In from 230V Live, Out to Fan Motor)
  const inTerm = createTerminalPost(PALETTE.live, 0.78);
  inTerm.rotation.z = Math.PI / 2;
  inTerm.position.set(-w / 2, 0.42, -0.35);
  group.add(inTerm);

  const outTerm = createTerminalPost(PALETTE.control, 0.78);
  outTerm.rotation.z = -Math.PI / 2;
  outTerm.position.set(w / 2, 0.42, -0.35);
  group.add(outTerm);

  let lastRegCutaway: boolean | null = null;

  return {
    group,
    inPos: new THREE.Vector3(position[0] - w / 2 - 0.18, position[1] + 0.42, position[2] - 0.35),
    outPos: new THREE.Vector3(position[0] + w / 2 + 0.18, position[1] + 0.42, position[2] - 0.35),
    update({ gear, cutaway, highlighted = false }) {
      // Smooth piano key latching travel
      keys.forEach((k, idx) => {
        const pressed = idx === gear;
        const targetY = pressed ? k.restY - 0.075 : k.restY;
        k.curY += (targetY - k.curY) * 0.26;
        k.mesh.position.y = k.curY;
        k.mesh.rotation.x = pressed ? 0.14 : 0;
        k.mat.emissive.setHex(pressed && idx > 0 ? 0xc65d20 : 0x000000);
        k.mat.emissiveIntensity = pressed && idx > 0 ? 0.25 : 0;
      });

      // Cutaway mode recompiles shader cleanly with depthWrite=false so copper coils shine straight through
      if (lastRegCutaway !== cutaway) {
        lastRegCutaway = cutaway;
        housingMat.transparent = cutaway;
        housingMat.opacity = cutaway ? 0.22 : 1.0;
        housingMat.depthWrite = !cutaway;
        housingMat.needsUpdate = true;
        glassWindow.visible = !cutaway;
      }
      housingMat.emissive.setHex(highlighted ? 0xc65d20 : 0x000000);
      housingMat.emissiveIntensity = highlighted ? 0.14 : 0;

      // Active tapped winding visualization
      const activeA = gear === 1 || gear === 2;
      const activeB = gear === 1;
      const activeBypass = gear === 3;

      coilAMat.emissive.setHex(0xf07f24);
      coilAMat.emissiveIntensity = activeA ? (cutaway ? 1.35 : 0.85) : 0;
      coilBMat.emissive.setHex(0xf07f24);
      coilBMat.emissiveIntensity = activeB ? (cutaway ? 1.35 : 0.85) : 0;
      bypassMat.emissive.setHex(0xf6b94c);
      bypassMat.emissiveIntensity = activeBypass ? 1.2 : 0;
    },
  };
}

export interface DeskFanHandle {
  group: THREE.Group;
  inPos: THREE.Vector3;
  outPos: THREE.Vector3;
  earthPos: THREE.Vector3;
  update: (opts: {
    targetRpmNorm: number;
    cutaway: boolean;
    highlighted?: boolean;
    reducedMotion?: boolean;
    dt: number;
  }) => number;
}

/**
 * Miniature Showcase Desk Fan with:
 * - Weighted base + terminal block (L / N / PE)
 * - Cylindrical AC motor housing (switches cleanly to Teaching Cutaway exposing copper stator & squirrel-cage rotor)
 * - Sculpted curved 4-blade aerofoil impeller
 * - Fine concentric steel wire protective guard cage
 * - True rotational inertia (smooth spin-up & coasting spin-down)
 */
export function createMiniatureDeskFan(
  position: [number, number, number] = [2.25, 0.34, 0.0],
): DeskFanHandle {
  const group = new THREE.Group();
  group.position.set(...position);

  group.add(createContactShadow(1.65, 1.55, 0.004));

  // Weighted circular matte ABS base with recessed dark foot ring
  const rubberRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.8, 0.06, 28),
    createRubberMaterial(PALETTE.rubber),
  );
  rubberRing.position.y = 0.03;
  group.add(rubberRing);

  const baseMat = createMatteABS(PALETTE.absWarmWhite);
  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.75, 0.18, 28), baseMat);
  baseDisc.position.y = 0.15;
  baseDisc.castShadow = true;
  baseDisc.receiveShadow = true;
  group.add(baseDisc);

  // Side terminal junction block on base (L, N, PE)
  const juncBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.18, 0.72),
    createMatteABS(PALETTE.absDark),
  );
  juncBox.position.set(-0.68, 0.16, 0);
  group.add(juncBox);

  const tL = createTerminalPost(PALETTE.live, 0.68);
  tL.rotation.z = Math.PI / 2;
  tL.position.set(-0.82, 0.18, -0.22);
  const tN = createTerminalPost(PALETTE.neutral, 0.68);
  tN.rotation.z = Math.PI / 2;
  tN.position.set(-0.82, 0.18, 0.04);
  const tE = createTerminalPost(PALETTE.earth, 0.68);
  tE.rotation.z = Math.PI / 2;
  tE.position.set(-0.82, 0.18, 0.28);
  group.add(tL, tN, tE);

  // Aluminum vertical neck pillar + tilt hinge
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.92, 18),
    createMetalMaterial('aluminum'),
  );
  neck.position.set(0, 0.66, -0.05);
  neck.rotation.x = 0.1;
  neck.castShadow = true;
  group.add(neck);

  const hinge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.28, 16),
    createMetalMaterial('darkSteel'),
  );
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 1.12, 0);
  group.add(hinge);

  // Fan head assembly (tilted slightly toward viewer for showcase look)
  const head = new THREE.Group();
  head.position.set(0, 1.38, 0.02);
  head.rotation.y = -0.28;
  group.add(head);

  // Outer motor housing (turns transparent in Cutaway mode)
  const cowlMat = createMatteABS(0xdfe3e6, { roughness: 0.45 });
  const motorCowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.33, 0.66, 26), cowlMat);
  motorCowl.rotation.x = Math.PI / 2;
  motorCowl.position.z = -0.22;
  motorCowl.castShadow = true;
  head.add(motorCowl);

  const motorRearCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.33, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    cowlMat,
  );
  motorRearCap.rotation.x = -Math.PI / 2;
  motorRearCap.position.z = -0.55;
  head.add(motorRearCap);

  // Internal Motor Cutaway Details (visible in Cutaway mode!)
  const statorRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.36, 20, 1, true),
    createMetalMaterial('darkSteel', { side: THREE.DoubleSide }),
  );
  statorRing.rotation.x = Math.PI / 2;
  statorRing.position.z = -0.22;
  head.add(statorRing);

  // 4 Internal Copper Stator Winding Poles
  const statorCoilMat = createMetalMaterial('copper');
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const pole = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.036, 8, 16), statorCoilMat);
    pole.position.set(Math.cos(ang) * 0.21, Math.sin(ang) * 0.21, -0.22);
    pole.lookAt(0, 0, -0.22);
    head.add(pole);
  }

  // Spinning Rotor + Shaft + Curved 4-Blade Propeller
  const rotorGroup = new THREE.Group();
  head.add(rotorGroup);

  const squirrelRotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.34, 16),
    createMetalMaterial('aluminum'),
  );
  squirrelRotor.rotation.x = Math.PI / 2;
  squirrelRotor.position.z = -0.22;
  rotorGroup.add(squirrelRotor);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.85, 12),
    createMetalMaterial('steel'),
  );
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = -0.04;
  rotorGroup.add(shaft);

  // Front spinner nose cone
  const hub = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 18, 14),
    createMetalMaterial('aluminum'),
  );
  hub.scale.set(1, 1, 0.72);
  hub.position.z = 0.34;
  rotorGroup.add(hub);

  // Curved aerofoil blade shape via ExtrudeGeometry
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.08, -0.05);
  bladeShape.quadraticCurveTo(0.32, -0.18, 0.62, -0.13);
  bladeShape.quadraticCurveTo(0.78, -0.05, 0.76, 0.12);
  bladeShape.quadraticCurveTo(0.68, 0.24, 0.42, 0.2);
  bladeShape.quadraticCurveTo(0.2, 0.14, 0.08, 0.05);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const bladeMat = createMatteABS(0x4b635e, { roughness: 0.36, metalness: 0.08 });

  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.position.z = 0.32;
    arm.rotation.z = (i * Math.PI) / 2;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.rotation.x = 0.34; // aerodynamic pitch angle
    blade.castShadow = true;
    arm.add(blade);
    rotorGroup.add(arm);
  }

  // Fine Steel Wire Protective Guard Cage
  const cageGroup = new THREE.Group();
  cageGroup.position.z = 0.3;
  head.add(cageGroup);

  const cageMat = createMetalMaterial('steel', { roughness: 0.32 });
  const radii = [0.88, 0.62, 0.36];
  for (const r of radii) {
    const frontRing = new THREE.Mesh(new THREE.TorusGeometry(r, 0.013, 8, 36), cageMat);
    frontRing.position.z = 0.14;
    cageGroup.add(frontRing);
  }
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.022, 10, 40), cageMat);
  outerRim.position.z = 0.02;
  cageGroup.add(outerRim);

  const rearRim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.014, 8, 36), cageMat);
  rearRim.position.z = -0.14;
  cageGroup.add(rearRim);

  // Radial wire ribs
  for (let i = 0; i < 8; i++) {
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.88, 6), cageMat);
    const a = (i * Math.PI) / 4;
    rib.position.set(Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0.14);
    rib.rotation.z = a - Math.PI / 2;
    cageGroup.add(rib);
  }

  // Center aluminum medallion on guard
  const medallion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.03, 20),
    createMetalMaterial('aluminum'),
  );
  medallion.rotation.x = Math.PI / 2;
  medallion.position.z = 0.16;
  cageGroup.add(medallion);

  markInteractive(head, 'focus:fan', '点击聚焦观察风扇电机结构', 'fan');

  let currentRpmNorm = 0;
  let lastFanCutaway: boolean | null = null;

  return {
    group,
    inPos: new THREE.Vector3(position[0] - 0.94, position[1] + 0.18, position[2] - 0.22),
    outPos: new THREE.Vector3(position[0] - 0.94, position[1] + 0.18, position[2] + 0.04),
    earthPos: new THREE.Vector3(position[0] - 0.94, position[1] + 0.18, position[2] + 0.28),
    update({ targetRpmNorm, cutaway, highlighted = false, reducedMotion = false, dt }) {
      // Realistic motor spin-up torque & aerodynamic coasting inertia
      const accelRate = targetRpmNorm > currentRpmNorm ? 2.4 : 1.15;
      currentRpmNorm += (targetRpmNorm - currentRpmNorm) * Math.min(1, dt * accelRate);
      if (Math.abs(currentRpmNorm) < 0.004 && targetRpmNorm === 0) currentRpmNorm = 0;

      const spinFactor = reducedMotion ? 1.5 : 16.5;
      rotorGroup.rotation.z -= dt * currentRpmNorm * spinFactor;

      // Cutaway mode recompiles cowl & cage materials with depthWrite=false AND hides BackSide ink hulls
      // so the opaque ink silhouette never obscures the glowing copper stator & squirrel-cage rotor inside!
      if (lastFanCutaway !== cutaway) {
        lastFanCutaway = cutaway;
        cowlMat.transparent = cutaway;
        cowlMat.opacity = cutaway ? 0.14 : 1.0;
        cowlMat.depthWrite = !cutaway;
        cowlMat.needsUpdate = true;

        cageMat.transparent = cutaway;
        cageMat.opacity = cutaway ? 0.16 : 1.0;
        cageMat.depthWrite = !cutaway;
        cageMat.needsUpdate = true;

        for (const shell of [motorCowl, motorRearCap, cageGroup]) {
          shell.traverse((child) => {
            if (child.userData?.isInkOutline) {
              child.visible = !cutaway;
            }
          });
        }

        medallion.visible = !cutaway;
      }

      statorCoilMat.emissive.setHex(0xf07f24);
      statorCoilMat.emissiveIntensity = cutaway
        ? 0.55 + targetRpmNorm * 0.8
        : targetRpmNorm > 0
          ? 0.25 + targetRpmNorm * 0.45
          : 0;

      baseMat.emissive.setHex(highlighted ? 0xc65d20 : 0x000000);
      baseMat.emissiveIntensity = highlighted ? 0.14 : 0;

      return currentRpmNorm;
    },
  };
}
