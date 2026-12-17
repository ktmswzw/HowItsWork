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
 * Electromagnet coil with iron core, glowing magnetic field rings, and moving iron armature.
 */
export function createElectromagnet(position: [number, number, number] = [0.2, 0.32, 0]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(2.75, 1.65, 0.004));

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.18, 1.55),
    createToonMaterial(0xdecba8),
  );
  base.position.y = 0.09;
  base.castShadow = true;
  base.receiveShadow = true;
  addInkEdges(base, 22);
  group.add(base);

  // Left-side brass binding posts + copper lead-in wires physically joined to coil ends
  const termIn = createTerminalPost(PALETTE.dcPos, 0.78);
  termIn.position.set(-1.12, 0.18, -0.36);
  const termOut = createTerminalPost(PALETTE.dcNeg, 0.78);
  termOut.position.set(-1.12, 0.18, 0.36);
  group.add(termIn, termOut);

  const leadMat = createMetalMaterial('copper');
  const leadA = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.12, 0.32, -0.36),
        new THREE.Vector3(-0.82, 0.44, -0.26),
        new THREE.Vector3(-0.68, 0.68, -0.22),
      ]),
      14,
      0.028,
      8,
      false,
    ),
    leadMat,
  );
  const leadB = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.12, 0.32, 0.36),
        new THREE.Vector3(-0.22, 0.28, 0.46),
        new THREE.Vector3(0.3, 0.46, 0.28),
        new THREE.Vector3(0.3, 0.68, 0.22),
      ]),
      18,
      0.028,
      8,
      false,
    ),
    leadMat,
  );
  group.add(leadA, leadB);

  // Support cradles under solenoid coil so it sits solidly on the baseplate
  for (const cx of [-0.66, 0.28]) {
    const cradle = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.42, 0.56),
      createMatteABS(PALETTE.absWarmWhite),
    );
    cradle.position.set(cx, 0.38, 0);
    group.add(cradle);
  }

  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 1.55, 20),
    createToonMaterial(PALETTE.darkSteel),
  );
  core.rotation.z = Math.PI / 2;
  core.position.set(-0.2, 0.68, 0);
  core.castShadow = true;
  addOutlineHull(core, 1.06);
  group.add(core);

  // Copper coil wraps
  const coilRings: THREE.Mesh[] = [];
  const coilMat = createToonMaterial(PALETTE.copper);
  for (let i = 0; i < 8; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.055, 10, 22), coilMat);
    r.rotation.y = Math.PI / 2;
    r.position.set(-0.68 + i * 0.14, 0.68, 0);
    coilRings.push(r);
    group.add(r);
  }

  // Animated magnetic field loops
  const fieldMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
    wireframe: false,
  });
  const fieldLoops: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.62 + i * 0.22, 0.022, 8, 32), fieldMat);
    loop.position.set(-0.2, 0.68, 0);
    loop.scale.set(1.25, 0.72, 1);
    loop.rotation.x = (i * Math.PI) / 3;
    fieldLoops.push(loop);
    group.add(loop);
  }

  // Steel armature bar pulled toward core
  const armature = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.85, 0.56),
    createToonMaterial(PALETTE.steel),
  );
  armature.position.set(1.05, 0.68, 0);
  armature.castShadow = true;
  addInkEdges(armature, 22);
  group.add(armature);

  return {
    group,
    inPos: new THREE.Vector3(position[0] - 1.12, position[1] + 0.34, position[2] - 0.36),
    outPos: new THREE.Vector3(position[0] - 1.12, position[1] + 0.34, position[2] + 0.36),
    update(strength: number, hasCore: boolean, elapsed: number) {
      core.visible = hasCore;
      const s = THREE.MathUtils.clamp(strength, 0, 1);
      fieldMat.opacity = s * 0.58;
      fieldLoops.forEach((loop, idx) => {
        const pulse = 1 + 0.06 * Math.sin(elapsed * 5 + idx);
        loop.scale.set(1.25 * pulse, 0.72 * pulse, 1);
      });
      // Pull armature closer as magnetic force grows
      const targetX = 1.12 - s * 0.44;
      armature.position.x += (targetX - armature.position.x) * 0.18;
      coilMat.emissive.setHex(0xf97316);
      coilMat.emissiveIntensity = s * 0.35;
    },
  };
}

/**
 * Cutaway DC Motor with N/S stator magnets, spinning rotor coil, split-ring commutator, and fan blade.
 */
export function createDCMotor(position: [number, number, number] = [0.4, 0.32, 0]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(3.0, 2.1, 0.004));

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.2, 2.0),
    createToonMaterial(0xdecba8),
  );
  base.position.y = 0.1;
  base.castShadow = true;
  base.receiveShadow = true;
  addInkEdges(base, 22);
  group.add(base);

  // Left-side brass binding posts + copper brush arms + graphite carbon brushes pressing on commutator
  const termIn = createTerminalPost(PALETTE.dcPos, 0.78);
  termIn.position.set(-1.24, 0.2, -0.42);
  const termOut = createTerminalPost(PALETTE.dcNeg, 0.78);
  termOut.position.set(-1.24, 0.2, 0.42);
  group.add(termIn, termOut);

  const brushHolderMat = createMetalMaterial('copper');
  const carbonMat = createMatteABS(0x23262d, { roughness: 0.8 });
  for (const side of [-1, 1] as const) {
    const zBase = side * 0.42;
    const arm = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.24, 0.32, zBase),
          new THREE.Vector3(-0.96, 0.56, zBase * 0.85),
          new THREE.Vector3(-0.78, 0.9, side * 0.24),
        ]),
        14,
        0.026,
        8,
        false,
      ),
      brushHolderMat,
    );
    group.add(arm);

    const brush = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.12), carbonMat);
    brush.position.set(-0.78, 0.9, side * 0.21);
    group.add(brush);
  }

  // Front & rear shaft bearing pedestals so the rotor shaft is physically supported
  for (const bx of [-1.1, 0.86]) {
    const ped = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.76, 0.24),
      createMetalMaterial('aluminum'),
    );
    ped.position.set(bx, 0.56, 0);
    group.add(ped);
  }

  // Stator N (red) & S (blue) magnets
  const north = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.92, 0.42),
    createToonMaterial(0xdc2626),
  );
  north.position.set(0, 0.9, -0.78);
  north.castShadow = true;
  addInkEdges(north, 22);
  group.add(north);

  const south = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.92, 0.42),
    createToonMaterial(0x2563eb),
  );
  south.position.set(0, 0.9, 0.78);
  south.castShadow = true;
  addInkEdges(south, 22);
  group.add(south);

  // Spinning rotor assembly
  const rotor = new THREE.Group();
  rotor.position.set(0, 0.9, 0);
  group.add(rotor);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 2.45, 14),
    createToonMaterial(PALETTE.steel),
  );
  shaft.rotation.z = Math.PI / 2;
  rotor.add(shaft);

  const coilFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.66, 0.78),
    createToonMaterial(PALETTE.copper),
  );
  addInkEdges(coilFrame, 22);
  rotor.add(coilFrame);

  // Split-ring commutator halves
  const commA = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.26, 16, 1, false, 0.1, Math.PI - 0.2),
    createToonMaterial(PALETTE.brass),
  );
  commA.rotation.z = Math.PI / 2;
  commA.position.x = -0.78;
  rotor.add(commA);

  const commB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.26, 16, 1, false, Math.PI + 0.1, Math.PI - 0.2),
    createToonMaterial(0xe5b75a),
  );
  commB.rotation.z = Math.PI / 2;
  commB.position.x = -0.78;
  rotor.add(commB);

  // Output blade on right end of shaft so rotation direction is unmistakable
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.52, 0.16),
      createToonMaterial(0x1b6b50),
    );
    blade.position.set(1.16, 0, 0);
    blade.rotation.x = (i * Math.PI) / 2;
    blade.translateY(0.26);
    addInkEdges(blade, 22);
    rotor.add(blade);
  }

  return {
    group,
    inPos: new THREE.Vector3(position[0] - 1.24, position[1] + 0.36, position[2] - 0.42),
    outPos: new THREE.Vector3(position[0] - 1.24, position[1] + 0.36, position[2] + 0.42),
    update(rpmNorm: number, direction: 1 | -1, dt: number) {
      rotor.rotation.x += dt * rpmNorm * 11.5 * direction;
    },
  };
}

/**
 * Water Tank with rising/falling translucent water column, float switch arm, and electric pump.
 */
export function createWaterTank(position: [number, number, number] = [0.65, 0.32, 0]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(3.6, 1.8, 0.004));

  const tankW = 1.95;
  const tankH = 1.95;
  const tankD = 1.55;

  // Solid tank base plinth
  const tankBase = new THREE.Mesh(
    new THREE.BoxGeometry(tankW + 0.12, 0.12, tankD + 0.12),
    createMatteABS(PALETTE.absWarmWhite),
  );
  tankBase.position.y = 0.06;
  tankBase.castShadow = true;
  addInkEdges(tankBase, 24);
  group.add(tankBase);

  const tankWall = new THREE.Mesh(
    new THREE.BoxGeometry(tankW, tankH, tankD),
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.22,
      roughness: 0.1,
      depthWrite: false,
    }),
  );
  tankWall.position.y = tankH / 2 + 0.12;
  addInkEdges(tankWall, 22, 0x334155);
  group.add(tankWall);

  const waterGeo = new THREE.BoxGeometry(tankW - 0.14, 1, tankD - 0.14);
  const waterMesh = new THREE.Mesh(
    waterGeo,
    new THREE.MeshStandardMaterial({
      color: PALETTE.waterBlue,
      transparent: true,
      opacity: 0.68,
      roughness: 0.25,
    }),
  );
  waterMesh.position.y = 0.62;
  group.add(waterMesh);

  // Float-switch micro-switch housing mounted on top-left rim with 2 real brass terminals
  const swHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.34, 0.44),
    createMatteABS(PALETTE.absWarmWhite),
  );
  swHousing.position.set(-tankW / 2 - 0.14, tankH - 0.04, -0.22);
  swHousing.castShadow = true;
  addInkEdges(swHousing, 24);
  group.add(swHousing);

  const swInPost = createTerminalPost(PALETTE.live, 0.64);
  swInPost.rotation.z = Math.PI / 2;
  swInPost.position.set(-tankW / 2 - 0.35, tankH - 0.02, -0.32);
  const swOutPost = createTerminalPost(PALETTE.control, 0.64);
  swOutPost.rotation.z = Math.PI / 2;
  swOutPost.position.set(-tankW / 2 - 0.35, tankH - 0.02, -0.1);
  group.add(swInPost, swOutPost);

  // Float ball + hinged switch arm
  const armPivot = new THREE.Group();
  armPivot.position.set(-tankW / 2 + 0.06, tankH - 0.04, -0.12);
  group.add(armPivot);

  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.06, 0.06),
    createMetalMaterial('brass'),
  );
  arm.position.x = 0.45;
  armPivot.add(arm);

  const floatBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 16, 16),
    createToonMaterial(0xf97316),
  );
  floatBall.position.x = 0.92;
  addOutlineHull(floatBall, 1.07);
  armPivot.add(floatBall);

  // Pump motor on a proper mounting foot + top terminal box + brass binding posts
  const pumpFoot = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.14, 0.68),
    createMatteABS(PALETTE.absDark),
  );
  pumpFoot.position.set(-1.72, 0.07, 0.42);
  group.add(pumpFoot);

  const pumpMat = createToonMaterial(0x1b6b50);
  const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.72, 18), pumpMat);
  pump.rotation.z = Math.PI / 2;
  pump.position.set(-1.72, 0.46, 0.42);
  pump.castShadow = true;
  addOutlineHull(pump, 1.06);
  group.add(pump);

  const termBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.24, 0.46),
    createMatteABS(PALETTE.absDark),
  );
  termBox.position.set(-1.72, 0.84, 0.42);
  group.add(termBox);

  const pumpInPost = createTerminalPost(PALETTE.control, 0.64);
  pumpInPost.position.set(-1.72, 0.96, 0.28);
  const pumpOutPost = createTerminalPost(PALETTE.neutral, 0.64);
  pumpOutPost.position.set(-1.72, 0.96, 0.56);
  group.add(pumpInPost, pumpOutPost);

  const impeller = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.46, 0.14),
    createToonMaterial(PALETTE.warmAmber),
  );
  impeller.position.set(-1.34, 0.46, 0.42);
  group.add(impeller);

  // Translucent water delivery pipe from pump discharge up and over into the tank
  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.38, 0.62, 0.42),
    new THREE.Vector3(-1.18, 1.25, 0.42),
    new THREE.Vector3(-1.05, 1.98, 0.36),
    new THREE.Vector3(-0.74, 2.02, 0.28),
    new THREE.Vector3(-0.62, 1.75, 0.24),
  ]);
  const pipeMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
    roughness: 0.2,
  });
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 28, 0.062, 10, false), pipeMat);
  group.add(pipe);

  return {
    group,
    swIn: new THREE.Vector3(position[0] - tankW / 2 - 0.5, position[1] + tankH - 0.02, position[2] - 0.32),
    swOut: new THREE.Vector3(position[0] - tankW / 2 - 0.5, position[1] + tankH - 0.02, position[2] - 0.1),
    pumpIn: new THREE.Vector3(position[0] - 1.72, position[1] + 1.1, position[2] + 0.28),
    pumpOut: new THREE.Vector3(position[0] - 1.72, position[1] + 1.1, position[2] + 0.56),
    update(levelPct: number, pumpOn: boolean, dt: number) {
      const ratio = THREE.MathUtils.clamp(levelPct / 100, 0.04, 0.95);
      waterMesh.scale.y = ratio * (tankH - 0.18);
      waterMesh.position.y = 0.14 + waterMesh.scale.y / 2;
      armPivot.rotation.z = -1.05 + ratio * 1.15;
      if (pumpOn) {
        impeller.rotation.x += dt * 14;
      }
      pumpMat.emissive.setHex(0x22c55e);
      pumpMat.emissiveIntensity = pumpOn ? 0.35 : 0;
      pipeMat.color.setHex(pumpOn ? 0x38bdf8 : 0x94a3b8);
    },
  };
}

/**
 * Motorized Sliding Gate on a track with Left/Right limit switches.
 */
export function createSlidingGate(position: [number, number, number] = [0.2, 0.32, 0.15]) {
  const group = new THREE.Group();
  group.position.set(...position);

  const track = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.14, 0.44),
    createToonMaterial(PALETTE.darkSteel),
  );
  track.position.y = 0.07;
  addInkEdges(track, 22);
  group.add(track);

  // Left & Right Limit Switches
  const leftSwMat = createToonMaterial(PALETTE.earth);
  const leftSw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.3), leftSwMat);
  leftSw.position.set(-2.12, 0.32, 0.25);
  addInkEdges(leftSw, 22);
  group.add(leftSw);

  const rightSwMat = createToonMaterial(PALETTE.earth);
  const rightSw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.3), rightSwMat);
  rightSw.position.set(2.12, 0.32, 0.25);
  addInkEdges(rightSw, 22);
  group.add(rightSw);

  // Sliding gate leaf with bars
  const gateGroup = new THREE.Group();
  gateGroup.position.set(-0.9, 0.18, 0);
  group.add(gateGroup);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 1.12, 0.12),
    createToonMaterial(0x475569),
  );
  frame.position.y = 0.56;
  frame.castShadow = true;
  addInkEdges(frame, 22);
  gateGroup.add(frame);

  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.96, 0.15),
      createToonMaterial(0x94a3b8),
    );
    bar.position.set(i * 0.26, 0.56, 0);
    gateGroup.add(bar);
  }

  // Motor drive gear + grounded drive motor housing with brass L/N binding posts behind track
  const gear = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12),
    createMetalMaterial('brass'),
  );
  gear.rotation.x = Math.PI / 2;
  gear.position.set(0, 0.34, -0.32);
  addOutlineHull(gear, 1.08);
  group.add(gear);

  const driveBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.68, 0.62),
    createMatteABS(PALETTE.absWarmWhite),
  );
  driveBox.position.set(0, 0.34, -0.74);
  driveBox.castShadow = true;
  addInkEdges(driveBox, 26);
  group.add(driveBox);

  const motorIn = createTerminalPost(PALETTE.live, 0.7);
  motorIn.rotation.z = Math.PI / 2;
  motorIn.position.set(-0.43, 0.44, -0.88);
  const motorOut = createTerminalPost(PALETTE.neutral, 0.7);
  motorOut.rotation.z = Math.PI / 2;
  motorOut.position.set(-0.43, 0.44, -0.6);
  group.add(motorIn, motorOut);

  return {
    group,
    inPos: new THREE.Vector3(position[0] - 0.58, position[1] + 0.44, position[2] - 0.88),
    outPos: new THREE.Vector3(position[0] - 0.58, position[1] + 0.44, position[2] - 0.6),
    update(posPct: number, movingDir: number, dt: number) {
      const norm = THREE.MathUtils.clamp(posPct / 100, 0, 1);
      gateGroup.position.x = -1.0 + norm * 2.0;
      gear.rotation.z -= movingDir * dt * 8;
      leftSwMat.color.setHex(norm <= 0.02 ? PALETTE.faultRed : PALETTE.earth);
      rightSwMat.color.setHex(norm >= 0.98 ? PALETTE.faultRed : PALETTE.earth);
    },
  };
}

/**
 * Step-down / Step-up Laminated Transformer Core with primary/secondary windings & AC flux ring.
 */
export function createTransformer(position: [number, number, number] = [0.15, 0.32, 0]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(3.1, 1.25, 0.004));

  // Insulated wooden/ABS transformer plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.14, 1.18),
    createMatteABS(PALETTE.absWarmWhite),
  );
  plinth.position.y = 0.07;
  plinth.castShadow = true;
  addInkEdges(plinth, 24);
  group.add(plinth);

  // Rectangular laminated iron core frame
  const coreMat = createMetalMaterial('darkSteel');
  const makeLeg = (w: number, h: number, x: number, y: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.52), coreMat);
    m.position.set(x, y, 0);
    m.castShadow = true;
    addInkEdges(m, 22);
    group.add(m);
  };
  makeLeg(2.2, 0.3, 0, 0.29);
  makeLeg(2.2, 0.3, 0, 1.79);
  makeLeg(0.36, 1.22, -0.92, 1.04);
  makeLeg(0.36, 1.22, 0.92, 1.04);

  // Multi-turn Primary winding (left leg) & Secondary winding (right leg) with ribbed copper turns
  const priMat = createMetalMaterial('copper');
  const priCoil = new THREE.Group();
  priCoil.position.set(-0.92, 1.04, 0);
  const priBobbin = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.96, 0.72),
    createMatteABS(PALETTE.live, { roughness: 0.55 }),
  );
  priCoil.add(priBobbin);
  for (let i = 0; i < 6; i++) {
    const turn = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.09, 0.76), priMat);
    turn.position.y = -0.35 + i * 0.14;
    priCoil.add(turn);
  }
  group.add(priCoil);

  const secMat = createMetalMaterial('brass');
  const secCoil = new THREE.Group();
  secCoil.position.set(0.92, 1.04, 0);
  const secBobbin = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.96, 0.72),
    createMatteABS(PALETTE.neutral, { roughness: 0.55 }),
  );
  secCoil.add(secBobbin);
  for (let i = 0; i < 6; i++) {
    const turn = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.09, 0.76), secMat);
    turn.position.y = -0.35 + i * 0.14;
    secCoil.add(turn);
  }
  group.add(secCoil);

  // Left (Primary) and Right (Secondary) brass binding posts mounted cleanly on plinth flanks
  const pIn = createTerminalPost(PALETTE.live, 0.72);
  pIn.position.set(-1.34, 0.14, -0.3);
  const pOut = createTerminalPost(PALETTE.neutral, 0.72);
  pOut.position.set(-1.34, 0.14, 0.3);
  const sIn = createTerminalPost(PALETTE.neutral, 0.72);
  sIn.position.set(1.34, 0.14, -0.3);
  const sOut = createTerminalPost(PALETTE.control, 0.72);
  sOut.position.set(1.34, 0.14, 0.3);
  group.add(pIn, pOut, sIn, sOut);

  // Copper lead-in wires connecting binding posts up to primary & secondary coils
  const wireMat = createMetalMaterial('copper');
  const makeTap = (x0: number, z0: number, x1: number, y1: number) => {
    const t = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(x0, 0.28, z0),
          new THREE.Vector3(x0 * 0.92, y1, z0 * 0.6),
          new THREE.Vector3(x1, y1, 0),
        ]),
        12,
        0.024,
        8,
        false,
      ),
      wireMat,
    );
    group.add(t);
  };
  makeTap(-1.34, -0.3, -1.24, 1.32);
  makeTap(-1.34, 0.3, -1.24, 0.76);
  makeTap(1.34, -0.3, 1.24, 1.32);
  makeTap(1.34, 0.3, 1.24, 0.76);

  // Alternating magnetic flux indicator loop inside core
  const fluxMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
  });
  const fluxRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.045, 10, 32), fluxMat);
  fluxRing.position.set(0, 1.04, 0.32);
  fluxRing.scale.set(1.18, 0.96, 1);
  group.add(fluxRing);

  return {
    group,
    priIn: new THREE.Vector3(position[0] - 1.34, position[1] + 0.3, position[2] - 0.3),
    priOut: new THREE.Vector3(position[0] - 1.34, position[1] + 0.3, position[2] + 0.3),
    secIn: new THREE.Vector3(position[0] + 1.34, position[1] + 0.3, position[2] - 0.3),
    secOut: new THREE.Vector3(position[0] + 1.34, position[1] + 0.3, position[2] + 0.3),
    update(acActive: boolean, secondaryScale: number, elapsed: number) {
      secCoil.scale.y = THREE.MathUtils.clamp(0.45 + secondaryScale * 0.7, 0.4, 1.25);
      if (acActive) {
        const wave = Math.sin(elapsed * 8);
        fluxMat.opacity = 0.35 + Math.abs(wave) * 0.55;
        fluxMat.color.setHex(wave >= 0 ? 0x38bdf8 : 0xfbbf24);
      } else {
        fluxMat.opacity = 0;
      }
    },
  };
}

/**
 * Electric Doorbell with electromagnet, oscillating striker hammer, and brass gong.
 */
export function createDoorbell(position: [number, number, number] = [0.45, 0.32, 0]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(3.0, 1.7, 0.004));

  // Grounded cream ABS doorbell baseplate so coil, interrupter, striker, and brass gong are mounted solidly
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.18, 1.62),
    createMatteABS(PALETTE.absWarmWhite),
  );
  base.position.set(0.05, 0.09, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  addInkEdges(base, 26);
  group.add(base);

  // Left-side brass binding posts
  const termIn = createTerminalPost(PALETTE.control, 0.76);
  termIn.position.set(-1.18, 0.18, 0.34);
  const termOut = createTerminalPost(PALETTE.neutral, 0.76);
  termOut.position.set(-1.18, 0.18, -0.34);
  group.add(termIn, termOut);

  // Coil mounting cradle + internal copper lead wires
  const coilBracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.38, 0.46),
    createMetalMaterial('aluminum'),
  );
  coilBracket.position.set(-0.62, 0.36, 0);
  group.add(coilBracket);

  const gongPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.14, 0.52, 16),
    createMetalMaterial('brass'),
  );
  gongPost.position.set(0.95, 0.4, 0);
  group.add(gongPost);

  const gong = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    createMetalMaterial('brass', { color: 0xe3b14f }),
  );
  gong.position.set(0.66, 0.68, 0);
  gong.rotation.z = -Math.PI / 2;
  gong.castShadow = true;
  addOutlineHull(gong, 1.04);
  group.add(gong);

  const coil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.68, 16),
    createMetalMaterial('copper'),
  );
  coil.rotation.z = Math.PI / 2;
  coil.position.set(-0.62, 0.66, 0);
  coil.castShadow = true;
  addOutlineHull(coil, 1.05);
  group.add(coil);

  // Self-interrupting contact screw post facing spring armature
  const contactPost = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.62, 0.18),
    createMetalMaterial('brass'),
  );
  contactPost.position.set(0.06, 0.49, 0.36);
  group.add(contactPost);

  // Internal copper leads from terminals to coil & interrupter contact
  const leadMat = createMetalMaterial('copper');
  const lead1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.03, 0.06),
    leadMat,
  );
  lead1.position.set(-0.9, 0.21, -0.18);
  const lead2 = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.03, 0.06),
    leadMat,
  );
  lead2.position.set(-0.56, 0.21, 0.34);
  group.add(lead1, lead2);

  const hammerPivot = new THREE.Group();
  hammerPivot.position.set(-0.14, 0.22, 0);
  group.add(hammerPivot);

  const pivotBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.16, 0.28),
    createMetalMaterial('darkSteel'),
  );
  hammerPivot.add(pivotBlock);

  const rod = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.92, 0.07),
    createMetalMaterial('steel'),
  );
  rod.position.y = 0.46;
  hammerPivot.add(rod);

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 14),
    createMetalMaterial('brass'),
  );
  ball.position.y = 0.94;
  addOutlineHull(ball, 1.08);
  hammerPivot.add(ball);

  const ringWaveMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0,
  });
  const ringWave = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.03, 8, 28), ringWaveMat);
  ringWave.position.set(0.88, 0.7, 0);
  ringWave.rotation.y = Math.PI / 2;
  group.add(ringWave);

  return {
    group,
    inPos: new THREE.Vector3(position[0] - 1.18, position[1] + 0.34, position[2] + 0.34),
    outPos: new THREE.Vector3(position[0] - 1.18, position[1] + 0.34, position[2] - 0.34),
    update(ringing: boolean, elapsed: number) {
      if (ringing) {
        hammerPivot.rotation.z = -0.32 + Math.sin(elapsed * 42) * 0.24;
        const p = (elapsed * 3.5) % 1;
        ringWave.scale.setScalar(0.8 + p * 0.85);
        ringWaveMat.opacity = (1 - p) * 0.85;
      } else {
        hammerPivot.rotation.z *= 0.85;
        ringWaveMat.opacity = 0;
      }
    },
  };
}

/**
 * Thermal/Toaster/Thermostat cutaway appliance rig with glowing heater coils,
 * bending bimetallic strip, and vertical moving carriage or thermometer column.
 */
export function createThermalRig(options: {
  mode: 'thermostat' | 'toaster' | 'vessel' | 'cooling';
  position?: [number, number, number];
  actionId?: string;
}) {
  const pos = options.position ?? [0.45, 0.32, 0];
  const group = new THREE.Group();
  group.position.set(...pos);

  const heaterMat = createToonMaterial(0x7c2d12, { emissive: 0xff4500, emissiveIntensity: 0 });
  const heaterGlow = createGlowSprite(0xff6b2b, 2.2);
  heaterGlow.position.set(0, 0.85, 0);
  group.add(heaterGlow);

  let movingPart: THREE.Object3D | null = null;
  let leverPart: THREE.Object3D | null = null;
  let bimetallic: THREE.Group | null = null;
  let thermoBar: THREE.Mesh | null = null;
  let compressorFan: THREE.Object3D | null = null;
  let inPos = new THREE.Vector3(pos[0] - 1.35, pos[1] + 0.45, pos[2] - 0.3);
  let outPos = new THREE.Vector3(pos[0] - 1.35, pos[1] + 0.45, pos[2] + 0.3);

  group.add(createContactShadow(2.7, 1.7, 0.004));

  if (options.mode === 'toaster') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.35, 1.35),
      createMatteABS(0xe6e4dc),
    );
    body.position.y = 0.68;
    body.castShadow = true;
    body.receiveShadow = true;
    addInkEdges(body, 26);
    group.add(body);

    // Dark recessed top bread slot
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.05, 0.36),
      createMatteABS(PALETTE.absDark),
    );
    slot.position.set(0, 1.36, 0);
    group.add(slot);

    // Sliding front carriage lever handle
    const leverTrack = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.82, 0.04),
      createMatteABS(PALETTE.absDark),
    );
    leverTrack.position.set(0.78, 0.78, 0.68);
    group.add(leverTrack);

    const leverKnob = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 0.24),
      createMatteABS(PALETTE.live),
    );
    leverKnob.position.set(0.78, 1.08, 0.78);
    leverKnob.castShadow = true;
    group.add(leverKnob);
    leverPart = leverKnob;

    const toast = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.82, 0.22),
      createToonMaterial(0xd69e5c),
    );
    toast.position.set(0, 1.15, 0);
    addInkEdges(toast, 22);
    group.add(toast);
    movingPart = toast;

    const coil = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.6), heaterMat);
    coil.position.set(0, 0.72, 0);
    group.add(coil);

    // Left-side recessed dark terminal strip + brass L/N binding posts
    const tStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.86), createMatteABS(PALETTE.absDark));
    tStrip.position.set(-1.12, 0.48, 0);
    group.add(tStrip);
    const tL = createTerminalPost(PALETTE.live, 0.74);
    tL.rotation.z = Math.PI / 2;
    tL.position.set(-1.14, 0.56, -0.24);
    const tN = createTerminalPost(PALETTE.neutral, 0.74);
    tN.rotation.z = Math.PI / 2;
    tN.position.set(-1.14, 0.4, 0.24);
    group.add(tL, tN);
    inPos = new THREE.Vector3(pos[0] - 1.3, pos[1] + 0.56, pos[2] - 0.24);
    outPos = new THREE.Vector3(pos[0] - 1.3, pos[1] + 0.4, pos[2] + 0.24);

    if (options.actionId) {
      markInteractive(body, options.actionId, '点击按下烤面包机手柄');
      markInteractive(leverKnob, options.actionId, '点击按下烤面包机手柄');
    }
  } else if (options.mode === 'thermostat') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.2, 1.6),
      createToonMaterial(0xdecba8),
    );
    base.position.y = 0.1;
    base.castShadow = true;
    base.receiveShadow = true;
    addInkEdges(base, 22);
    group.add(base);

    // Left-side brass binding posts
    const tL = createTerminalPost(PALETTE.live, 0.76);
    tL.position.set(-1.16, 0.2, -0.38);
    const tN = createTerminalPost(PALETTE.neutral, 0.76);
    tN.position.set(-1.16, 0.2, 0.42);
    group.add(tL, tN);
    inPos = new THREE.Vector3(pos[0] - 1.16, pos[1] + 0.36, pos[2] - 0.38);
    outPos = new THREE.Vector3(pos[0] - 1.16, pos[1] + 0.36, pos[2] + 0.42);

    // Grounded mounting anchor pillar for bimetal strip + right fixed contact screw pillar
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.44), createMetalMaterial('brass'));
    leftPost.position.set(-0.78, 0.44, -0.2);
    const rightContact = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.46, 14), createMetalMaterial('brass'));
    rightContact.position.set(0.68, 0.43, -0.2);
    const contactTip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), createMetalMaterial('copper'));
    contactTip.position.set(0.68, 0.65, -0.2);
    group.add(leftPost, rightContact, contactTip);

    // Internal copper bus bars linking L -> bimetal -> contact -> heater -> N
    const copperMat = createMetalMaterial('copper');
    const bus1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.08), copperMat);
    bus1.position.set(-0.98, 0.22, -0.32);
    const bus2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.66), copperMat);
    bus2.position.set(0.68, 0.22, 0.12);
    const bus3 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.035, 0.08), copperMat);
    bus3.position.set(-0.82, 0.22, 0.42);
    group.add(bus1, bus2, bus3);

    bimetallic = new THREE.Group();
    bimetallic.position.set(-0.78, 0.72, -0.2);
    group.add(bimetallic);

    const brassLayer = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.055, 0.34),
      createMetalMaterial('brass'),
    );
    brassLayer.position.set(0.76, 0.028, 0);
    bimetallic.add(brassLayer);

    const steelLayer = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.055, 0.34),
      createMetalMaterial('steel'),
    );
    steelLayer.position.set(0.76, -0.028, 0);
    bimetallic.add(steelLayer);

    // Heater cradles + glowing resistive heater element
    for (const hx of [-0.52, 0.68]) {
      const hPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.24), createMetalMaterial('brass'));
      hPost.position.set(hx, 0.32, 0.42);
      group.add(hPost);
    }
    const heater = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.24, 14), heaterMat);
    heater.rotation.z = Math.PI / 2;
    heater.position.set(0.08, 0.38, 0.42);
    group.add(heater);
  } else if (options.mode === 'vessel') {
    // Solid cream base plinth + left terminal apron for hot-water tank & incubator
    const basePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.2, 2.05),
      createMatteABS(PALETTE.absWarmWhite),
    );
    basePlinth.position.set(-0.18, 0.1, 0);
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    addInkEdges(basePlinth, 24);
    group.add(basePlinth);

    const tL = createTerminalPost(PALETTE.live, 0.76);
    tL.position.set(-1.26, 0.2, -0.36);
    const tN = createTerminalPost(PALETTE.neutral, 0.76);
    tN.position.set(-1.26, 0.2, 0.36);
    group.add(tL, tN);
    inPos = new THREE.Vector3(pos[0] - 1.26, pos[1] + 0.36, pos[2] - 0.36);
    outPos = new THREE.Vector3(pos[0] - 1.26, pos[1] + 0.36, pos[2] + 0.36);

    // Copper feed-through bars from binding posts to submerged coil
    const copperMat = createMetalMaterial('copper');
    for (const lz of [-0.32, 0.32]) {
      const lead = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.07), copperMat);
      lead.position.set(-0.78, 0.26, lz);
      group.add(lead);
    }

    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 1.88, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0.28,
        roughness: 0.18,
        depthWrite: false,
      }),
    );
    tank.position.y = 1.14;
    addOutlineHull(tank, 1.03);
    group.add(tank);

    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.075, 10, 24), heaterMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.44;
    group.add(coil);

    // Vertical red thermometer column
    const thermoBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.5, 0.12),
      createToonMaterial(0xffffff),
    );
    thermoBack.position.set(1.22, 0.96, 0.3);
    addInkEdges(thermoBack, 22);
    group.add(thermoBack);

    thermoBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.35, 0.14),
      createToonMaterial(PALETTE.faultRed),
    );
    thermoBar.position.set(1.22, 0.88, 0.32);
    group.add(thermoBar);
  } else {
    // Cooling loop (fridge / inverter AC) with grounded base plinth + left compressor terminal box
    const basePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(2.75, 0.18, 1.56),
      createMatteABS(PALETTE.absWarmWhite),
    );
    basePlinth.position.set(-0.14, 0.09, 0);
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    addInkEdges(basePlinth, 24);
    group.add(basePlinth);

    const tL = createTerminalPost(PALETTE.live, 0.76);
    tL.position.set(-1.32, 0.18, -0.34);
    const tN = createTerminalPost(PALETTE.neutral, 0.76);
    tN.position.set(-1.32, 0.18, 0.34);
    group.add(tL, tN);
    inPos = new THREE.Vector3(pos[0] - 1.32, pos[1] + 0.34, pos[2] - 0.34);
    outPos = new THREE.Vector3(pos[0] - 1.32, pos[1] + 0.34, pos[2] + 0.34);

    // Internal power leads from binding posts to compressor
    const copperMat = createMetalMaterial('copper');
    for (const lz of [-0.28, 0.28]) {
      const lead = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.035, 0.06), copperMat);
      lead.position.set(-0.42, 0.2, lz);
      group.add(lead);
    }

    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 1.85, 1.35),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    );
    cab.position.y = 1.1;
    addInkEdges(cab, 22, 0x334155);
    group.add(cab);

    // Cold blue evaporator coil inside
    const evap = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.07, 10, 22),
      createToonMaterial(PALETTE.coolBlue, { emissive: 0x38bdf8, emissiveIntensity: 0.35 }),
    );
    evap.position.set(-0.4, 1.34, 0);
    group.add(evap);

    // Hot orange condenser coil on back
    const cond = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.07, 10, 22), heaterMat);
    cond.position.set(0.55, 1.28, -0.45);
    group.add(cond);

    // Copper refrigerant pipe linking compressor to coils
    const tubeMat = createMetalMaterial('copper');
    const pipe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.65, 10), tubeMat);
    pipe1.position.set(0.55, 0.85, -0.2);
    const pipe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.85, 10), tubeMat);
    pipe2.position.set(0.08, 1.34, -0.2);
    pipe2.rotation.z = Math.PI / 2;
    group.add(pipe1, pipe2);

    // Compressor spinner
    const comp = new THREE.Group();
    comp.position.set(0.55, 0.5, 0.15);
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.48, 16),
      createToonMaterial(PALETTE.charcoal),
    );
    drum.rotation.x = Math.PI / 2;
    comp.add(drum);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.1, 0.08),
      createToonMaterial(PALETTE.coolBlue),
    );
    blade.position.z = 0.28;
    comp.add(blade);
    group.add(comp);
    compressorFan = blade;
  }

  return {
    group,
    inPos,
    outPos,
    update(opts: {
      heating?: number;
      tempNorm?: number;
      carriageDown?: boolean;
      compressorSpeed?: number;
      dt: number;
    }) {
      const h = THREE.MathUtils.clamp(opts.heating ?? 0, 0, 1);
      heaterMat.emissiveIntensity = h * 1.9;
      heaterGlow.material.opacity = h * 0.65;

      if (movingPart) {
        const targetY = opts.carriageDown ? 0.88 : 1.44;
        movingPart.position.y += (targetY - movingPart.position.y) * 0.22;
      }
      if (leverPart) {
        const targetLeverY = opts.carriageDown ? 0.52 : 1.08;
        leverPart.position.y += (targetLeverY - leverPart.position.y) * 0.22;
      }
      if (bimetallic) {
        const bend = THREE.MathUtils.clamp(opts.tempNorm ?? 0, 0, 1) * 0.42;
        bimetallic.rotation.z = bend;
      }
      if (thermoBar) {
        const t = THREE.MathUtils.clamp(opts.tempNorm ?? 0.2, 0.06, 1);
        thermoBar.scale.y = t;
        thermoBar.position.y = 0.25 + (1.35 * t) / 2;
      }
      if (compressorFan && opts.compressorSpeed) {
        compressorFan.rotation.z += opts.dt * opts.compressorSpeed * 12;
      }
    },
  };
}

/**
 * Solar PV Panel + Sun sphere + Battery SOC pillar + Inverter box.
 */
export function createSolarRig(position: [number, number, number] = [0.1, 0.32, -0.1]) {
  const group = new THREE.Group();
  group.position.set(...position);

  // Tilted PV Panel
  const panelGroup = new THREE.Group();
  panelGroup.position.set(-1.55, 1.05, -0.35);
  panelGroup.rotation.x = 0.45;
  group.add(panelGroup);

  const pvFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.95, 0.09, 1.35),
    createToonMaterial(0xdbe3ee),
  );
  addInkEdges(pvFrame, 22);
  panelGroup.add(pvFrame);

  // Solar PV silicon cell grid texture
  const pvTex = createPlateTexture((ctx, cw, ch) => {
    ctx.fillStyle = '#1b3556';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = 'rgba(219, 234, 254, 0.45)';
    ctx.lineWidth = 3;
    for (let x = 0; x <= cw; x += cw / 6) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ch);
      ctx.stroke();
    }
    for (let y = 0; y <= ch; y += ch / 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cw, y);
      ctx.stroke();
    }
  });
  const pvMat = createToonMaterial(0xffffff, { map: pvTex, roughness: 0.22, metalness: 0.18 });
  const pvCells = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.11, 1.22), pvMat);
  pvCells.position.y = 0.01;
  panelGroup.add(pvCells);
  group.add(createContactShadow(4.8, 1.8, 0.004));

  // Sun Orb above panel
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 18), sunMat);
  sun.position.set(-1.55, 2.55, -0.8);
  group.add(sun);

  const sunGlow = createGlowSprite(0xfde047, 2.3);
  sunGlow.position.copy(sun.position);
  group.add(sunGlow);

  // Grounded aluminum PV mounting stand legs + rear junction box with brass +/- posts
  for (const sx of [-2.25, -0.85]) {
    const legBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.24, 0.08), createMetalMaterial('aluminum'));
    legBack.position.set(sx, 0.62, -0.78);
    const legFront = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), createMetalMaterial('aluminum'));
    legFront.position.set(sx, 0.36, 0.12);
    group.add(legBack, legFront);
  }
  const pvJunc = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.72), createMatteABS(PALETTE.absDark));
  pvJunc.position.set(-0.72, 0.46, -0.22);
  group.add(pvJunc);
  const pvPosPost = createTerminalPost(PALETTE.dcPos, 0.64);
  pvPosPost.rotation.z = -Math.PI / 2;
  pvPosPost.position.set(-0.56, 0.56, -0.38);
  const pvNegPost = createTerminalPost(PALETTE.dcNeg, 0.64);
  pvNegPost.rotation.z = -Math.PI / 2;
  pvNegPost.position.set(-0.56, 0.36, -0.06);
  group.add(pvPosPost, pvNegPost);

  // Battery Pillar on solid plinth with dynamic SOC fill bar + left/right brass binding posts
  const battBase = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.8), createMatteABS(PALETTE.absDark));
  battBase.position.set(0.35, 0.07, -0.2);
  group.add(battBase);

  const battShell = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 1.45, 0.72),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );
  battShell.position.set(0.35, 0.86, -0.2);
  addInkEdges(battShell, 22, 0x334155);
  group.add(battShell);

  const socMat = createToonMaterial(PALETTE.earth);
  const socFill = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.25, 0.56), socMat);
  socFill.position.set(0.35, 0.84, -0.2);
  group.add(socFill);

  const makeBoxPost = (x: number, y: number, z: number, side: -1 | 1, color: number) => {
    const p = createTerminalPost(color, 0.64);
    p.rotation.z = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    p.position.set(x, y, z);
    group.add(p);
    return new THREE.Vector3(position[0] + x + side * 0.14, position[1] + y, position[2] + z);
  };
  const batInPos = makeBoxPost(-0.11, 0.56, -0.38, -1, PALETTE.dcPos);
  const batInNeg = makeBoxPost(-0.11, 0.36, -0.06, -1, PALETTE.dcNeg);
  const batOutPos = makeBoxPost(0.81, 0.56, -0.38, 1, PALETTE.dcPos);
  const batOutNeg = makeBoxPost(0.81, 0.36, -0.06, 1, PALETTE.dcNeg);

  // Inverter / Controller Box with printed front status faceplate & brass binding posts
  const invTex = createPlateTexture((ctx, cw, ch) => {
    ctx.fillStyle = '#f2efe8';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#d4d0c5';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, cw - 24, ch - 24);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(34, 42, cw - 68, 110);
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 44px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MPPT · AC', cw / 2, 110);
    ctx.fillStyle = '#5c5a53';
    ctx.font = '700 32px "PingFang SC", sans-serif';
    ctx.fillText('光伏逆变调度', cw / 2, 210);
  }, 384, 256);
  const invMat = createMatteABS(PALETTE.absWarmWhite);
  const inv = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 1.25, 0.7),
    [invMat, invMat, invMat, invMat, createMatteABS(0xffffff, { map: invTex }), invMat],
  );
  inv.position.set(1.85, 0.66, -0.2);
  inv.castShadow = true;
  addInkEdges(inv, 26);
  group.add(inv);

  const invInPos = makeBoxPost(1.27, 0.56, -0.38, -1, PALETTE.dcPos);
  const invInNeg = makeBoxPost(1.27, 0.36, -0.06, -1, PALETTE.dcNeg);
  const invOutL = makeBoxPost(2.43, 0.62, -0.34, 1, PALETTE.live);
  const invOutN = makeBoxPost(2.43, 0.38, 0.02, 1, PALETTE.neutral);

  return {
    group,
    anchors: {
      pvPos: new THREE.Vector3(position[0] - 0.42, position[1] + 0.56, position[2] - 0.38),
      pvNeg: new THREE.Vector3(position[0] - 0.42, position[1] + 0.36, position[2] - 0.06),
      batInPos,
      batInNeg,
      batOutPos,
      batOutNeg,
      invInPos,
      invInNeg,
      invOutL,
      invOutN,
    },
    update(sunPct: number, socPct: number) {
      const s = THREE.MathUtils.clamp(sunPct / 100, 0, 1);
      sun.visible = s > 0.05;
      sun.position.y = 1.85 + s * 0.95;
      sunGlow.position.copy(sun.position);
      sunGlow.material.opacity = s * 0.9;
      pvMat.emissive.setHex(0x38bdf8);
      pvMat.emissiveIntensity = s * 0.35;

      const soc = THREE.MathUtils.clamp(socPct / 100, 0.05, 1);
      socFill.scale.y = soc;
      socFill.position.y = 0.22 + (1.25 * soc) / 2;
      socMat.color.setHex(soc < 0.2 ? PALETTE.faultRed : soc < 0.5 ? PALETTE.warmAmber : PALETTE.earth);
    },
  };
}

/**
 * Backup Generator + Interlock Transfer Switch rig.
 */
export function createGeneratorRig(position: [number, number, number] = [-1.4, 0.32, 0.4]) {
  const group = new THREE.Group();
  group.position.set(...position);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.92, 1.1),
    createToonMaterial(0xdc2626),
  );
  frame.position.y = 0.48;
  frame.castShadow = true;
  addInkEdges(frame, 22);
  group.add(frame);

  const tank = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.26, 0.85),
    createToonMaterial(0xfbbf24),
  );
  tank.position.set(0, 1.06, 0);
  addInkEdges(tank, 22);
  group.add(tank);

  const flywheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.14, 16),
    createToonMaterial(PALETTE.darkSteel),
  );
  flywheel.rotation.x = Math.PI / 2;
  flywheel.position.set(0.45, 0.5, 0.62);
  addOutlineHull(flywheel, 1.08);
  group.add(flywheel);

  const spoke = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.09, 0.18),
    createToonMaterial(PALETTE.ivoryBox),
  );
  flywheel.add(spoke);

  // Right-side dark electrical output panel with brass Live (earth-coded backup) & Neutral binding posts
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 0.76), createMatteABS(PALETTE.absDark));
  panel.position.set(0.89, 0.48, 0);
  group.add(panel);

  const gLive = createTerminalPost(PALETTE.earth, 0.74);
  gLive.rotation.z = -Math.PI / 2;
  gLive.position.set(0.92, 0.58, -0.18);
  const gNeut = createTerminalPost(PALETTE.neutral, 0.74);
  gNeut.rotation.z = -Math.PI / 2;
  gNeut.position.set(0.92, 0.38, 0.18);
  group.add(gLive, gNeut);

  return {
    group,
    livePos: new THREE.Vector3(position[0] + 1.08, position[1] + 0.58, position[2] - 0.18),
    neutralPos: new THREE.Vector3(position[0] + 1.08, position[1] + 0.38, position[2] + 0.18),
    update(running: boolean, dt: number, elapsed: number) {
      if (running) {
        flywheel.rotation.y += dt * 15;
        group.position.y = position[1] + Math.sin(elapsed * 45) * 0.008;
      } else {
        group.position.y = position[1];
      }
    },
  };
}
