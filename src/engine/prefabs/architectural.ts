import * as THREE from 'three';
import {
  PALETTE,
  addInkEdges,
  addOutlineHull,
  createContactShadow,
  createGlassMaterial,
  createGlowSprite,
  createMetalMaterial,
  createPlateTexture,
  createToonMaterial,
  createWoodMaterial,
  markInteractive,
} from '../toonMaterials';
import { createTerminalPost } from './core';
import { createWireTube } from './wiring';

/**
 * 1. REAL ARCHITECTURAL CUTAWAY HOUSE CROSS-SECTION (Lesson 5: follow-power)
 * Matches prototype 00:10: wooden street utility pole + 2-room cutaway house with
 * main fuse/meter, wall distribution board, kitchen pendant & kettle, bedroom pendant,
 * wall switch, and standing pedestal fan — all wired cleanly through wall channels!
 */
export function createCutawayHouse() {
  const group = new THREE.Group();

  // Floor oak deck
  const floorW = 7.4;
  const floorD = 3.2;
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(floorW, 0.22, floorD),
    createWoodMaterial(PALETTE.floorWood),
  );
  floor.position.set(0.75, 0.11, 0);
  floor.castShadow = true;
  floor.receiveShadow = true;
  addInkEdges(floor, 24);
  group.add(floor);

  const wallMat = createToonMaterial(PALETTE.wallPlaster);
  const cutTrimMat = createToonMaterial(PALETTE.wallCut);

  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(floorW, 3.05, 0.18), wallMat);
  backWall.position.set(0.75, 1.65, -floorD / 2 + 0.09);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  addInkEdges(backWall, 24);
  group.add(backWall);

  // Left exterior wall & right exterior wall
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.05, floorD), wallMat);
  leftWall.position.set(0.75 - floorW / 2 + 0.09, 1.65, 0);
  leftWall.castShadow = true;
  addInkEdges(leftWall, 24);
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.05, floorD), wallMat);
  rightWall.position.set(0.75 + floorW / 2 - 0.09, 1.65, 0);
  rightWall.castShadow = true;
  addInkEdges(rightWall, 24);
  group.add(rightWall);

  // Center room partition wall separating Utility/Living from Kitchen
  const midWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.05, 1.85), wallMat);
  midWall.position.set(0.95, 1.65, -0.58);
  midWall.castShadow = true;
  addInkEdges(midWall, 24);
  group.add(midWall);

  // Crisp dark cutaway top cornice rim along cut walls
  const topRim = new THREE.Mesh(new THREE.BoxGeometry(floorW + 0.06, 0.1, 0.24), cutTrimMat);
  topRim.position.set(0.75, 3.18, -floorD / 2 + 0.09);
  group.add(topRim);

  // Exterior Left Wooden Street Utility Pole with cross-arm & porcelain insulators
  const poleGroup = new THREE.Group();
  poleGroup.position.set(-4.35, 0, -0.75);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.17, 4.1, 14),
    createWoodMaterial(0x9a6d42),
  );
  pole.position.y = 2.05;
  pole.castShadow = true;
  poleGroup.add(pole);

  const crossArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.14, 1.25),
    createWoodMaterial(0x885c34),
  );
  crossArm.position.set(0, 3.55, 0);
  addInkEdges(crossArm, 24);
  poleGroup.add(crossArm);

  for (const iz of [-0.42, 0.42]) {
    const ins = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.16, 12),
      createToonMaterial(PALETTE.ceramic),
    );
    ins.position.set(0, 3.68, iz);
    poleGroup.add(ins);
  }
  group.add(poleGroup);

  // Wall-mounted Main Fuse & kWh Meter (left inside wall)
  const meterTex = createPlateTexture((ctx, cw, ch) => {
    ctx.fillStyle = '#f2ebdb';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#1c1a17';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, cw - 16, ch - 16);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(36, 36, cw - 72, 86);
    ctx.fillStyle = '#7ee2bc';
    ctx.font = '700 44px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('230 V~', cw / 2, 94);
    ctx.fillStyle = '#1c1a17';
    ctx.font = '700 34px "PingFang SC", sans-serif';
    ctx.fillText('电表 / 总熔丝', cw / 2, 185);
  }, 320, 224);
  const meterMat = createToonMaterial(PALETTE.absWarmWhite);
  const meterBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.85, 0.34),
    [meterMat, meterMat, meterMat, meterMat, createToonMaterial(0xffffff, { map: meterTex }), meterMat],
  );
  meterBox.position.set(-2.15, 2.08, -1.32);
  addInkEdges(meterBox, 24);
  group.add(meterBox);

  // Wall-mounted Distribution Board (THE BOARD) with 3 clickable levers (main, light, socket)
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-0.72, 1.55, -1.32);
  const dbBox = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.92, 0.32), createToonMaterial(PALETTE.steelBox));
  addInkEdges(dbBox, 24);
  boardGroup.add(dbBox);

  const dbRecess = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.68, 0.08), createToonMaterial(PALETTE.charcoal));
  dbRecess.position.z = 0.14;
  boardGroup.add(dbRecess);

  const makeMiniBreaker = (x: number, color: number, actionId: string, label: string) => {
    const mod = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.54, 0.12), createToonMaterial(PALETTE.ceramic));
    mod.position.set(x, 0, 0.18);
    addInkEdges(mod, 24);
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.04, 0.24);
    const tog = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.16), createToonMaterial(color));
    tog.position.z = 0.06;
    pivot.add(tog);
    markInteractive(mod, actionId, `点击切换 ${label}`);
    markInteractive(tog, actionId, `点击切换 ${label}`);
    boardGroup.add(mod, pivot);
    return { pivot, angle: -0.45 };
  };

  const bMain = makeMiniBreaker(-0.38, PALETTE.faultRed, 'toggle:mainOn', '配电箱总开关');
  const bLight = makeMiniBreaker(0.0, PALETTE.warmAmber, 'toggle:lightOn', '照明空开');
  const bSocket = makeMiniBreaker(0.38, PALETTE.neutral, 'toggle:socketOn', '插座空开');
  group.add(boardGroup);

  // Hanging Pendant Lights helper (Living room & Kitchen, cleanly offset from isometric kettle sightline)
  const makePendant = (x: number, z: number, actionId: string, cordLen = 0.56) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(x, 3.12, z);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, cordLen, 8), createToonMaterial(PALETTE.charcoal));
    cord.position.y = -cordLen / 2;
    cord.userData.noOutline = true;
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.22, 18, 1, true),
      createToonMaterial(0x374151, { side: THREE.DoubleSide }),
    );
    shade.position.y = -cordLen - 0.04;
    const bulbMat = createToonMaterial(0xfff5c0, { emissive: 0xffd75e, emissiveIntensity: 0 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), bulbMat);
    bulb.position.y = -cordLen - 0.16;
    const halo = createGlowSprite(0xffe072, 1.55);
    halo.position.y = -cordLen - 0.16;
    pGroup.add(cord, shade, bulb, halo);
    markInteractive(pGroup, actionId, '点击切换照明支路');
    group.add(pGroup);
    return {
      group: pGroup,
      setLit(on: boolean) {
        bulbMat.emissiveIntensity = on ? 1.8 : 0;
        bulbMat.color.setHex(on ? 0xfff8cc : 0xd8d3c8);
        halo.material.opacity = on ? 0.65 : 0;
      },
    };
  };

  const livingLight = makePendant(-0.65, 0.35, 'toggle:lightOn', 0.52);
  const kitchenLight = makePendant(2.15, 0.55, 'toggle:lightOn', 0.44);

  // Standing Pedestal Fan in living room (spins when socket branch is ON!)
  const fanGroup = new THREE.Group();
  fanGroup.position.set(-0.35, 0.22, 0.55);
  const fanBase = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.08, 18), createToonMaterial(PALETTE.charcoal));
  fanBase.position.y = 0.04;
  const fanPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.15, 12), createMetalMaterial('steel'));
  fanPole.position.y = 0.62;
  const fanMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 14), createToonMaterial(PALETTE.absWarmWhite));
  fanMotor.rotation.x = Math.PI / 2;
  fanMotor.position.set(0, 1.24, 0);
  const fanRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 24), createMetalMaterial('darkSteel'));
  fanRing.position.set(0, 1.24, 0.12);
  const fanBlades = new THREE.Group();
  fanBlades.position.set(0, 1.24, 0.14);
  for (let i = 0; i < 4; i++) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.03), createToonMaterial(0x1f7a72));
    bl.rotation.z = (i * Math.PI) / 2;
    bl.translateY(0.17);
    fanBlades.add(bl);
  }
  fanGroup.add(fanBase, fanPole, fanMotor, fanRing, fanBlades);
  markInteractive(fanGroup, 'toggle:socketOn', '点击切换插座支路');
  group.add(fanGroup);

  // Kitchen counter + Electric Kettle on right room!
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.92, 0.85), createToonMaterial(0xe2d8c5));
  counter.position.set(2.85, 0.68, -1.0);
  addInkEdges(counter, 24);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.09, 0.92), createToonMaterial(0xb49f83));
  counterTop.position.set(2.85, 1.18, -1.0);
  addInkEdges(counterTop, 24);
  group.add(counter, counterTop);

  // Electric Kettle sitting on right half of counter + dedicated kitchen wall socket plate
  const kitchenSock = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.08), createToonMaterial(PALETTE.ceramic));
  kitchenSock.position.set(3.05, 1.55, -1.36);
  addInkEdges(kitchenSock, 24);
  group.add(kitchenSock);

  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(3.05, 1.24, -0.88);
  const kettleBodyMat = createToonMaterial(0x7aa4cc);
  const kettleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.44, 16), kettleBodyMat);
  kettleBody.position.y = 0.22;
  const kettleLid = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 16), createToonMaterial(PALETTE.charcoal));
  kettleLid.position.y = 0.46;
  const kettleHandle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 14, Math.PI), createToonMaterial(PALETTE.charcoal));
  kettleHandle.position.set(0.22, 0.26, 0);
  kettleHandle.rotation.z = -Math.PI / 2;
  const kettleLedMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
  const kettleLed = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), kettleLedMat);
  kettleLed.position.set(0, 0.14, 0.24);
  kettleGroup.add(kettleBody, kettleLid, kettleHandle, kettleLed);
  markInteractive(kettleGroup, 'toggle:socketOn', '点击切换插座支路');
  group.add(kettleGroup);

  // Clean architectural inked wall wiring
  const streetL = createWireTube(
    [
      [-4.35, 3.72, -1.16],
      [-3.55, 3.2, -1.24],
      [-2.85, 2.72, -1.3],
      [-2.45, 2.35, -1.3],
    ],
    'live',
    0.045,
    { clips: false },
  );
  const streetN = createWireTube(
    [
      [-2.45, 2.02, -1.24],
      [-2.9, 2.48, -1.1],
      [-3.6, 3.05, -0.68],
      [-4.35, 3.72, -0.34],
    ],
    'neutral',
    0.045,
    { clips: false },
  );
  const meterToBoardL = createWireTube(
    [
      [-1.7, 2.15, -1.32],
      [-1.52, 2.15, -1.32],
      [-1.42, 1.85, -1.32],
    ],
    'live',
    0.044,
    { clips: false },
  );
  const meterToBoardN = createWireTube(
    [
      [-1.42, 1.52, -1.32],
      [-1.58, 1.52, -1.32],
      [-1.7, 1.82, -1.32],
    ],
    'neutral',
    0.044,
    { clips: false },
  );

  // Lighting branch running up into ceiling channel to both pendant lamps
  const lightBranchL = createWireTube(
    [
      [-0.72, 2.02, -1.3],
      [-0.72, 3.04, -1.3],
      [-0.65, 3.04, 0.35],
      [2.15, 3.04, 0.55],
    ],
    'live',
    0.038,
    { clips: false },
  );
  const lightBranchN = createWireTube(
    [
      [2.15, 2.94, 0.42],
      [-0.55, 2.94, 0.22],
      [-0.58, 2.94, -1.26],
      [-0.58, 1.98, -1.26],
    ],
    'neutral',
    0.038,
    { clips: false },
  );

  // Socket branch running cleanly along lower wall skirting to fan & kitchen wall socket/kettle
  const socketBranchL = createWireTube(
    [
      [-0.34, 1.15, -1.3],
      [-0.34, 0.65, -1.3],
      [1.85, 0.65, -1.3],
      [3.02, 1.48, -1.32],
      [3.02, 1.36, -1.04],
    ],
    'live',
    0.042,
    { clips: false },
  );
  const socketBranchN = createWireTube(
    [
      [3.12, 1.34, -1.04],
      [3.12, 1.44, -1.3],
      [1.92, 0.5, -1.28],
      [-0.22, 0.5, -1.28],
      [-0.22, 1.15, -1.28],
    ],
    'neutral',
    0.042,
    { clips: false },
  );
  const fanTapL = createWireTube(
    [
      [-0.34, 0.65, -1.3],
      [-0.34, 0.34, -0.45],
      [-0.34, 0.34, 0.35],
    ],
    'live',
    0.036,
    { clips: false },
  );

  group.add(
    streetL.group,
    streetN.group,
    meterToBoardL.group,
    meterToBoardN.group,
    lightBranchL.group,
    lightBranchN.group,
    socketBranchL.group,
    socketBranchN.group,
    fanTapL.group,
  );

  return {
    group,
    parts: { pole: poleGroup, meter: meterBox, board: boardGroup, fan: fanGroup, kettle: kettleGroup },
    update(opts: {
      mainOn: boolean;
      lightOn: boolean;
      socketOn: boolean;
      flowTotal: number;
      flowLight: number;
      flowSocket: number;
      elapsed: number;
      dt: number;
    }) {
      const animBreaker = (b: { pivot: THREE.Group; angle: number }, on: boolean) => {
        const target = on ? -0.45 : 0.5;
        b.angle += (target - b.angle) * 0.24;
        b.pivot.rotation.x = b.angle;
      };
      animBreaker(bMain, opts.mainOn);
      animBreaker(bLight, opts.lightOn);
      animBreaker(bSocket, opts.socketOn);

      const lightLive = opts.mainOn && opts.lightOn;
      const sockLive = opts.mainOn && opts.socketOn;
      livingLight.setLit(lightLive);
      kitchenLight.setLit(lightLive);
      if (sockLive) {
        fanBlades.rotation.z -= opts.dt * 12;
      }
      kettleLedMat.color.setHex(sockLive ? 0xef4444 : 0x64748b);
      kettleBodyMat.emissive.setHex(sockLive ? 0xf97316 : 0x000000);
      kettleBodyMat.emissiveIntensity = sockLive ? 0.16 : 0;

      streetL.update({ connected: true, energized: true, flowSpeed: opts.flowTotal, elapsed: opts.elapsed });
      streetN.update({ connected: true, energized: opts.flowTotal > 0, flowSpeed: opts.flowTotal, elapsed: opts.elapsed });
      meterToBoardL.update({ connected: true, energized: true, flowSpeed: opts.flowTotal, elapsed: opts.elapsed });
      meterToBoardN.update({ connected: true, energized: opts.flowTotal > 0, flowSpeed: opts.flowTotal, elapsed: opts.elapsed });
      lightBranchL.update({ connected: true, energized: lightLive, flowSpeed: opts.flowLight, elapsed: opts.elapsed });
      lightBranchN.update({ connected: true, energized: lightLive, flowSpeed: opts.flowLight, elapsed: opts.elapsed });
      socketBranchL.update({ connected: true, energized: sockLive, flowSpeed: opts.flowSocket, elapsed: opts.elapsed });
      socketBranchN.update({ connected: true, energized: sockLive, flowSpeed: opts.flowSocket, elapsed: opts.elapsed });
      fanTapL.update({ connected: true, energized: sockLive, flowSpeed: sockLive ? 0.8 : 0, elapsed: opts.elapsed });
    },
  };
}

/**
 * 2. REAL OPEN HINGED-DOOR METAL DISTRIBUTION BOARD (DB) (Lessons 9 & 15)
 * Matches prototype frame_008 1:1!
 * Wall-mounted brushed steel box, open left-hinged door with lightning diamond + "配电箱 (DB)",
 * clickable DIN-rail breakers (MAIN SWITCH, RCD, B6/B16/B20/B32), internal color-coded top/bottom
 * cable harnesses, and exposed brass Neutral Bar & Earth Bar with screw heads!
 */
export function createOpenDistributionBoard(options: {
  circuits: Array<{
    id: string;
    label: string;
    rating: string;
    kind?: 'main' | 'rcd' | 'mcb';
    actionId?: string;
  }>;
}) {
  const group = new THREE.Group();
  const count = options.circuits.length;
  const pitch = 0.72;
  const innerW = Math.max(4.1, count * pitch + 1.15);
  const boxH = 3.05;
  const boxD = 0.72;

  // Backing plaster wall panel behind DB (matching prototype frame_008!)
  const wallPanel = new THREE.Mesh(
    new THREE.BoxGeometry(innerW + 1.25, boxH + 0.9, 0.16),
    createToonMaterial(PALETTE.wallPlaster),
  );
  wallPanel.position.set(0.15, boxH / 2 + 0.32, -boxD / 2 - 0.12);
  wallPanel.receiveShadow = true;
  addInkEdges(wallPanel, 24);
  group.add(wallPanel);

  // Outer brushed-steel enclosure frame
  const steelMat = createToonMaterial(PALETTE.steelBox);
  const backBox = new THREE.Mesh(new THREE.BoxGeometry(innerW + 0.36, boxH, boxD), steelMat);
  backBox.position.set(0, boxH / 2 + 0.25, 0);
  backBox.castShadow = true;
  addInkEdges(backBox, 24);
  group.add(backBox);

  // Recessed interior metal wiring cavity
  const cavity = new THREE.Mesh(
    new THREE.BoxGeometry(innerW - 0.06, boxH - 0.34, 0.18),
    createToonMaterial(0x4b5360),
  );
  cavity.position.set(0, boxH / 2 + 0.25, boxD / 2 - 0.04);
  addInkEdges(cavity, 24);
  group.add(cavity);

  // Open Left-Hinged Metal Enclosure Door (swung open cleanly at ~128 degrees!)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-(innerW + 0.36) / 2, boxH / 2 + 0.25, boxD / 2);
  doorPivot.rotation.y = -2.25;
  group.add(doorPivot);

  const doorTex = createPlateTexture((ctx, cw, ch) => {
    ctx.fillStyle = '#cfd6de';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#1c1a17';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, cw - 36, ch - 36);

    // Warning lightning diamond
    const cx = cw / 2;
    const cy = ch * 0.26;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 68);
    ctx.lineTo(cx + 68, cy);
    ctx.lineTo(cx, cy + 68);
    ctx.lineTo(cx - 68, cy);
    ctx.closePath();
    ctx.fillStyle = '#e5e9ef';
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#1c1a17';
    ctx.stroke();

    ctx.fillStyle = '#1c1a17';
    ctx.beginPath();
    ctx.moveTo(cx + 6, cy - 36);
    ctx.lineTo(cx - 22, cy + 6);
    ctx.lineTo(cx - 2, cy + 6);
    ctx.lineTo(cx - 8, cy + 38);
    ctx.lineTo(cx + 22, cy - 6);
    ctx.lineTo(cx + 2, cy - 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1c1a17';
    ctx.font = '800 44px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('户内配电箱', cw / 2, ch * 0.54);
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('(DB · 230 V)', cw / 2, ch * 0.65);

    // Bottom cooling louvre slots on door
    ctx.fillStyle = '#262a33';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.roundRect(cw * 0.16, ch * (0.74 + i * 0.055), cw * 0.68, 12, 6);
      ctx.fill();
    }
  }, 384, 512);

  const doorBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, boxH - 0.16, 0.12),
    [steelMat, steelMat, steelMat, steelMat, steelMat, createToonMaterial(0xffffff, { map: doorTex })],
  );
  doorBody.position.set(1.08, 0, 0.06);
  doorBody.castShadow = true;
  addInkEdges(doorBody, 24);
  doorPivot.add(doorBody);

  // Two metal door hinges
  for (const hy of [-0.88, 0.88]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 12), createMetalMaterial('darkSteel'));
    hinge.position.set(0, hy, 0.04);
    doorPivot.add(hinge);
  }

  // Brushed aluminum horizontal DIN rail inside cavity
  const dinRail = new THREE.Mesh(
    new THREE.BoxGeometry(innerW - 0.34, 0.24, 0.08),
    createMetalMaterial('aluminum'),
  );
  dinRail.position.set(0, 1.88, boxD / 2 + 0.06);
  addInkEdges(dinRail, 24);
  group.add(dinRail);

  // Bottom Brass Neutral Bar (left) & Earth Bar (right) with screw heads!
  const nBar = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 0.16), createMetalMaterial('brass'));
  nBar.position.set(-0.92, 0.72, boxD / 2 + 0.09);
  addInkEdges(nBar, 24);
  const nBadge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.18), createToonMaterial(PALETTE.neutral));
  nBadge.position.set(-1.74, 0.72, boxD / 2 + 0.09);
  addInkEdges(nBadge, 24);
  group.add(nBar, nBadge);

  const peBar = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 0.16), createMetalMaterial('brass'));
  peBar.position.set(1.05, 0.72, boxD / 2 + 0.09);
  addInkEdges(peBar, 24);
  const peBadge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.18), createToonMaterial(PALETTE.earth));
  peBadge.position.set(0.23, 0.72, boxD / 2 + 0.09);
  addInkEdges(peBadge, 24);
  group.add(peBar, peBadge);

  for (let s = 0; s < 5; s++) {
    const sn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 10), createMetalMaterial('steel'));
    sn.rotation.x = Math.PI / 2;
    sn.position.set(-1.42 + s * 0.25, 0.72, boxD / 2 + 0.18);
    sn.userData.noOutline = true;
    const sp = sn.clone();
    sp.position.x = 0.55 + s * 0.25;
    group.add(sn, sp);
  }

  // Build DIN-rail Breaker Modules + Internal Animated Wires
  const levers: Record<string, { pivot: THREE.Group; flag: THREE.MeshToonMaterial; angle: number; wire?: ReturnType<typeof createWireTube> }> = {};
  const startX = -((count - 1) * pitch) / 2;

  // Incoming main orange & blue cables entering top-left into breaker 0
  const incomingL = createWireTube(
    [
      [startX - 0.65, 0.45, boxD / 2 + 0.08],
      [startX - 0.65, 2.92, boxD / 2 + 0.08],
      [startX - 0.1, 2.92, boxD / 2 + 0.08],
      [startX - 0.1, 2.48, boxD / 2 + 0.14],
    ],
    'live',
    0.048,
    { clips: false },
  );
  const incomingN = createWireTube(
    [
      [startX + 0.12, 2.48, boxD / 2 + 0.14],
      [startX + 0.12, 2.86, boxD / 2 + 0.12],
      [startX - 0.52, 2.86, boxD / 2 + 0.12],
      [startX - 0.52, 0.52, boxD / 2 + 0.1],
    ],
    'neutral',
    0.046,
    { clips: false },
  );
  const rcdToNBar = createWireTube(
    [
      [startX + pitch, 1.34, boxD / 2 + 0.14],
      [startX + pitch, 0.98, boxD / 2 + 0.12],
      [-0.92, 0.84, boxD / 2 + 0.12],
    ],
    'neutral',
    0.044,
    { clips: false },
  );
  const busLinkL = createWireTube(
    [
      [startX, 2.48, boxD / 2 + 0.16],
      [startX + pitch * 0.5, 2.66, boxD / 2 + 0.16],
      [startX + (count - 1) * pitch, 2.66, boxD / 2 + 0.16],
      [startX + (count - 1) * pitch, 2.48, boxD / 2 + 0.16],
    ],
    'live',
    0.046,
    { clips: false },
  );
  const mainEarth = createWireTube(
    [
      [1.75, 0.72, boxD / 2 + 0.12],
      [innerW / 2 - 0.25, 0.72, boxD / 2 + 0.12],
      [innerW / 2 - 0.25, 0.45, boxD / 2 + 0.1],
    ],
    'earth',
    0.042,
    { clips: false },
  );
  group.add(incomingL.group, incomingN.group, rcdToNBar.group, busLinkL.group, mainEarth.group);

  options.circuits.forEach((c, i) => {
    const x = startX + i * pitch;
    const isMain = c.kind === 'main' || i === 0;
    const isRcd = c.kind === 'rcd' || (i === 1 && c.rating.includes('mA'));

    const modTex = createPlateTexture((ctx, cw, ch) => {
      ctx.fillStyle = '#f8f5ec';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = '#1c1a17';
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, cw - 12, ch - 12);
      ctx.fillStyle = '#1c1a17';
      ctx.font = '800 52px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(c.rating, cw / 2, 74);
      ctx.fillStyle = '#5c5347';
      ctx.font = '700 38px "PingFang SC", sans-serif';
      ctx.fillText(c.label, cw / 2, ch - 36);
    }, 224, 384);

    const modMat = createToonMaterial(PALETTE.ceramic);
    const mod = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 1.24, 0.34),
      [modMat, modMat, modMat, modMat, createToonMaterial(0xffffff, { map: modTex }), modMat],
    );
    mod.position.set(x, 1.88, boxD / 2 + 0.18);
    mod.castShadow = true;
    addInkEdges(mod, 24);
    group.add(mod);

    // Yellow RCD Test button 'T' if RCD module
    if (isRcd) {
      const tBtn = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.1), createToonMaterial(0xf5c23b));
      tBtn.position.set(x - 0.16, 2.02, boxD / 2 + 0.37);
      addInkEdges(tBtn, 24);
      group.add(tBtn);
    }

    const pivot = new THREE.Group();
    pivot.position.set(x, 1.82, boxD / 2 + 0.35);
    group.add(pivot);

    const leverColor = isMain ? PALETTE.faultRed : isRcd ? PALETTE.charcoal : PALETTE.charcoal;
    const lever = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.14, 0.24),
      createToonMaterial(leverColor),
    );
    lever.position.z = 0.1;
    addInkEdges(lever, 24);
    pivot.add(lever);

    const flagMat = createToonMaterial(0xd93838);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.04), flagMat);
    flag.position.set(x, 1.56, boxD / 2 + 0.36);
    flag.userData.noOutline = true;
    group.add(flag);

    if (c.actionId) {
      markInteractive(mod, c.actionId, `点击切换 ${c.label} (${c.rating})`);
      markInteractive(lever, c.actionId, `点击切换 ${c.label} (${c.rating})`);
    }

    // Outgoing colored branch wire leaving bottom of each branch MCB neatly to lower channel
    let branchWire: ReturnType<typeof createWireTube> | undefined;
    if (!isMain && !isRcd) {
      branchWire = createWireTube(
        [
          [x, 1.26, boxD / 2 + 0.14],
          [x, 0.96, boxD / 2 + 0.14],
          [x + 0.22, 0.52, boxD / 2 + 0.14],
        ],
        'live',
        0.04,
        { clips: false },
      );
      group.add(branchWire.group);
    }

    levers[c.id] = { pivot, flag: flagMat, angle: -0.45, wire: branchWire };
  });

  return {
    group,
    update(opts: {
      states: Record<string, boolean>;
      branchFlows?: Record<string, number>;
      faultId?: string | null;
      totalFlow: number;
      elapsed: number;
    }) {
      for (const [id, on] of Object.entries(opts.states)) {
        const entry = levers[id];
        if (!entry) continue;
        const target = on ? -0.46 : 0.54;
        entry.angle += (target - entry.angle) * 0.24;
        entry.pivot.rotation.x = entry.angle;
        entry.flag.color.setHex(on ? 0xd93838 : 0x23865c);

        if (entry.wire) {
          const bf = opts.branchFlows?.[id] ?? 0;
          const isFault = opts.faultId === id && on;
          entry.wire.update({
            connected: true,
            energized: bf > 0 || isFault,
            fault: isFault,
            flowSpeed: bf,
            elapsed: opts.elapsed,
          });
        }
      }
      incomingL.update({ connected: true, energized: true, flowSpeed: opts.totalFlow, elapsed: opts.elapsed });
      incomingN.update({ connected: true, energized: opts.totalFlow > 0, flowSpeed: opts.totalFlow, elapsed: opts.elapsed });
      busLinkL.update({ connected: true, energized: opts.totalFlow >= 0, flowSpeed: opts.totalFlow, elapsed: opts.elapsed });
      rcdToNBar.update({ connected: true, energized: opts.totalFlow > 0, flowSpeed: opts.totalFlow, elapsed: opts.elapsed });
      mainEarth.update({ connected: true, energized: true, flowSpeed: 0, elapsed: opts.elapsed });
    },
  };
}

/**
 * 3. REAL 2-STORY ARCHITECTURAL CUTAWAY STAIRCASE (Lessons 16 & 17)
 * Matches prototype 00:16 1:1!
 * Cutaway stairwell walls, 10 oak stair steps, handrail & balusters, downstairs supply box,
 * clickable downstairs / mid-landing / upstairs switches, hanging ceiling stairwell lamp,
 * and parallel inked traveler wires visibly running up along the stair wall!
 */
export function createCutawayStaircase(options?: { threeWay?: boolean }) {
  const threeWay = options?.threeWay ?? false;
  const group = new THREE.Group();

  const wallMat = createToonMaterial(PALETTE.wallPlaster);
  const trimMat = createToonMaterial(PALETTE.wallCut);
  const woodMat = createWoodMaterial(PALETTE.floorWood);

  // Downstairs floor & upstairs landing deck
  const baseFloor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 2.7), woodMat);
  baseFloor.position.set(0, 0.1, 0);
  baseFloor.receiveShadow = true;
  addInkEdges(baseFloor, 24);
  group.add(baseFloor);

  // Back cutaway wall & left/right end walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.8, 0.18), wallMat);
  backWall.position.set(0, 2.0, -1.26);
  backWall.receiveShadow = true;
  addInkEdges(backWall, 24);
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.8, 2.7), wallMat);
  leftWall.position.set(-3.31, 2.0, 0);
  addInkEdges(leftWall, 24);
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.8, 2.7), wallMat);
  rightWall.position.set(3.31, 2.0, 0);
  addInkEdges(rightWall, 24);
  group.add(rightWall);

  // Dark cutaway top trim along walls
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(6.84, 0.1, 0.22), trimMat);
  topTrim.position.set(0, 3.92, -1.26);
  group.add(topTrim);

  // 10 warm oak staircase steps ascending from x = -1.65 to x = +2.35
  const stepCount = 10;
  const stepW = 0.42;
  const stepH = 0.22;
  for (let i = 0; i < stepCount; i++) {
    const h = (i + 1) * stepH;
    const step = new THREE.Mesh(new THREE.BoxGeometry(stepW, h, 1.38), woodMat);
    step.position.set(-1.55 + i * stepW, 0.2 + h / 2, -0.45);
    step.castShadow = true;
    step.receiveShadow = true;
    addInkEdges(step, 24);
    group.add(step);

    // Steel handrail baluster every 2nd step
    if (i % 2 === 0 || i === stepCount - 1) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.92, 0.06),
        createMetalMaterial('darkSteel'),
      );
      post.position.set(-1.55 + i * stepW, 0.2 + h + 0.46, 0.16);
      group.add(post);
    }
  }

  // Upstairs landing platform
  const landing = new THREE.Mesh(new THREE.BoxGeometry(1.15, stepCount * stepH, 1.38), woodMat);
  landing.position.set(2.8, 0.2 + (stepCount * stepH) / 2, -0.45);
  addInkEdges(landing, 24);
  group.add(landing);

  // Sloped wooden handrail bar along stair flight
  const railLen = Math.hypot(stepCount * stepW, stepCount * stepH);
  const railAng = Math.atan2(stepCount * stepH, stepCount * stepW);
  const handrail = new THREE.Mesh(new THREE.BoxGeometry(railLen + 0.25, 0.09, 0.11), createWoodMaterial(0x8e5d32));
  handrail.position.set(0.35, 2.22, 0.16);
  handrail.rotation.z = railAng;
  addInkEdges(handrail, 24);
  group.add(handrail);

  // Wall Supply Box on downstairs left wall
  const supBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.28), createToonMaterial(PALETTE.absWarmWhite));
  supBox.position.set(-2.75, 1.55, -1.04);
  addInkEdges(supBox, 24);
  const supDot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16), createToonMaterial(0xf5c23b));
  supDot.rotation.x = Math.PI / 2;
  supDot.position.set(-2.75, 1.55, -0.89);
  group.add(supBox, supDot);

  // Wall Switch Plate builder (clickable rocker switch mounted flush on stairwell wall!)
  const makeWallPlateSwitch = (x: number, y: number, actionId: string, label: string, isCross = false) => {
    const g = new THREE.Group();
    g.position.set(x, y, -1.12);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(isCross ? 0.62 : 0.48, 0.56, 0.1),
      createToonMaterial(PALETTE.ceramic),
    );
    addInkEdges(plate, 24);
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, 0.06);
    const rocker = new THREE.Mesh(
      new THREE.BoxGeometry(isCross ? 0.34 : 0.22, 0.28, 0.1),
      createToonMaterial(isCross ? PALETTE.live : PALETTE.absPanel),
    );
    addInkEdges(rocker, 24);
    pivot.add(rocker);
    g.add(plate, pivot);
    markInteractive(g, actionId, label);
    group.add(g);
    return {
      group: g,
      setPos(b: boolean) {
        pivot.rotation.x = b ? 0.34 : -0.34;
      },
    };
  };

  const swDown = makeWallPlateSwitch(-1.95, 1.55, 'toggle:sw1', '点击切换楼下双控开关 (A/B)');
  const swMid = threeWay
    ? makeWallPlateSwitch(0.25, 2.38, 'toggle:swMid', '点击切换二楼中途交叉开关 (= / ×)', true)
    : null;
  const swUp = makeWallPlateSwitch(2.55, 3.12, threeWay ? 'toggle:sw3' : 'toggle:sw2', '点击切换楼上双控开关 (A/B)');

  // Hanging Ceiling Stairwell Pendant Lamp
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.25, 3.72, -0.35);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.58, 8), createToonMaterial(PALETTE.charcoal));
  cord.position.y = -0.29;
  cord.userData.noOutline = true;
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.22, 18),
    createToonMaterial(PALETTE.charcoal),
  );
  shade.position.y = -0.62;
  const bulbMat = createToonMaterial(0xfff5c0, { emissive: 0xffd75e, emissiveIntensity: 0 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), bulbMat);
  bulb.position.y = -0.82;
  const halo = createGlowSprite(0xffe072, 1.85);
  halo.position.y = -0.82;
  lampGroup.add(cord, shade, bulb, halo);
  group.add(lampGroup);

  // Visible Wall-Channel Wiring!
  const wSupply = createWireTube(
    [
      [-2.42, 1.62, -1.12],
      [-2.18, 1.62, -1.12],
    ],
    'live',
    0.044,
    { clips: false },
  );

  // Twin parallel traveler wires running cleanly up along the staircase back wall!
  const wTravA1 = createWireTube(
    threeWay
      ? [
          [-1.72, 1.68, -1.12],
          [-1.05, 1.68, -1.12],
          [-0.06, 2.52, -1.12],
        ]
      : [
          [-1.72, 1.68, -1.12],
          [-0.85, 1.68, -1.12],
          [1.65, 3.24, -1.12],
          [2.32, 3.24, -1.12],
        ],
    'live',
    0.044,
    { clips: false },
  );
  const wTravB1 = createWireTube(
    threeWay
      ? [
          [-1.72, 1.44, -1.12],
          [-0.95, 1.44, -1.12],
          [-0.06, 2.26, -1.12],
        ]
      : [
          [-1.72, 1.44, -1.12],
          [-0.75, 1.44, -1.12],
          [1.75, 3.0, -1.12],
          [2.32, 3.0, -1.12],
        ],
    'control',
    0.044,
    { clips: false },
  );

  const wTravA2 = threeWay
    ? createWireTube(
        [
          [0.56, 2.52, -1.12],
          [1.55, 3.24, -1.12],
          [2.32, 3.24, -1.12],
        ],
        'live',
        0.044,
        { clips: false },
      )
    : null;
  const wTravB2 = threeWay
    ? createWireTube(
        [
          [0.56, 2.26, -1.12],
          [1.65, 3.0, -1.12],
          [2.32, 3.0, -1.12],
        ],
        'control',
        0.044,
        { clips: false },
      )
    : null;

  // Switched live from upstairs switch across top ceiling to pendant lamp + Neutral return to supply!
  const wToLamp = createWireTube(
    [
      [2.55, 3.4, -1.12],
      [2.55, 3.68, -1.12],
      [-0.25, 3.68, -1.12],
      [-0.25, 3.68, -0.35],
    ],
    'live',
    0.044,
    { clips: false },
  );
  const wNeutral = createWireTube(
    [
      [-0.38, 3.62, -0.35],
      [-0.38, 3.55, -1.1],
      [-2.75, 3.55, -1.1],
      [-2.75, 1.92, -1.1],
    ],
    'neutral',
    0.044,
    { clips: false },
  );

  group.add(wSupply.group, wTravA1.group, wTravB1.group, wToLamp.group, wNeutral.group);
  if (wTravA2) group.add(wTravA2.group);
  if (wTravB2) group.add(wTravB2.group);

  return {
    group,
    parts: { sw1: swDown.group, swMid: swMid?.group, swUp: swUp.group, lamp: lampGroup },
    update(opts: {
      s1: boolean;
      sMid?: boolean;
      sUp: boolean;
      lit: boolean;
      flow: number;
      elapsed: number;
    }) {
      swDown.setPos(opts.s1);
      swMid?.setPos(Boolean(opts.sMid));
      swUp.setPos(opts.sUp);

      bulbMat.emissiveIntensity = opts.lit ? 2.0 : 0;
      bulbMat.color.setHex(opts.lit ? 0xfff8cc : 0xd8d3c8);
      halo.material.opacity = opts.lit ? 0.72 : 0;

      const afterMidUpper = threeWay && opts.sMid ? opts.s1 : !opts.s1;
      wSupply.update({ connected: true, energized: true, flowSpeed: opts.flow, elapsed: opts.elapsed });
      wTravA1.update({ connected: true, energized: !opts.s1, flowSpeed: !opts.s1 && opts.lit ? opts.flow : 0, elapsed: opts.elapsed });
      wTravB1.update({ connected: true, energized: opts.s1, flowSpeed: opts.s1 && opts.lit ? opts.flow : 0, elapsed: opts.elapsed });
      wTravA2?.update({ connected: true, energized: afterMidUpper, flowSpeed: afterMidUpper && opts.lit ? opts.flow : 0, elapsed: opts.elapsed });
      wTravB2?.update({ connected: true, energized: !afterMidUpper, flowSpeed: !afterMidUpper && opts.lit ? opts.flow : 0, elapsed: opts.elapsed });
      wToLamp.update({ connected: true, energized: opts.lit, flowSpeed: opts.flow, elapsed: opts.elapsed });
      wNeutral.update({ connected: true, energized: opts.lit, flowSpeed: opts.flow, elapsed: opts.elapsed });
    },
  };
}

/**
 * 4. PROTOTYPE AGM BATTERY WITH 5-BAR GLOWING GREEN SOC METER (Lessons 34, 35, 36)
 * Matches prototype frame_007 & 00:11 1:1!
 */
export function createAGMBattery(position: [number, number, number] = [0.6, 0, -1.2]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(1.65, 1.15, 0.004));

  const basePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.14, 1.18),
    createToonMaterial(0x9a8f7e),
  );
  basePlinth.position.y = 0.07;
  addInkEdges(basePlinth, 24);
  group.add(basePlinth);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.96, 0.86),
    createToonMaterial(PALETTE.absWarmWhite),
  );
  body.position.y = 0.62;
  body.castShadow = true;
  addInkEdges(body, 24);
  group.add(body);

  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(1.44, 0.24, 0.94),
    createToonMaterial(PALETTE.charcoal),
  );
  lid.position.y = 1.22;
  lid.castShadow = true;
  addInkEdges(lid, 24);
  group.add(lid);

  // Recessed dark SOC bar window on front face with 5 glowing green LED segments!
  const meterBg = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.28, 0.05),
    createToonMaterial(PALETTE.charcoal),
  );
  meterBg.position.set(0, 0.68, 0.43);
  addInkEdges(meterBg, 24);
  group.add(meterBg);

  const segMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.04), m);
    seg.position.set(-0.3 + i * 0.15, 0.68, 0.455);
    seg.userData.noOutline = true;
    group.add(seg);
    segMats.push(m);
  }

  // Front-lower red (+) & black (-) binding posts on plinth apron
  const posTerm = createTerminalPost(PALETTE.dcPos, 0.78);
  posTerm.position.set(-0.46, 0.14, 0.48);
  const negTerm = createTerminalPost(PALETTE.dcNeg, 0.78);
  negTerm.position.set(0.46, 0.14, 0.48);
  group.add(posTerm, negTerm);

  return {
    group,
    posAnchor: new THREE.Vector3(position[0] - 0.46, position[1] + 0.32, position[2] + 0.48),
    negAnchor: new THREE.Vector3(position[0] + 0.46, position[1] + 0.32, position[2] + 0.48),
    update(socPct: number) {
      const litBars = Math.round((THREE.MathUtils.clamp(socPct, 0, 100) / 100) * 5);
      segMats.forEach((m, idx) => {
        if (idx < litBars) {
          m.color.setHex(socPct < 25 ? 0xef4444 : socPct < 50 ? 0xf59e0b : 0x22c55e);
        } else {
          m.color.setHex(0x2e3542);
        }
      });
    },
  };
}

/**
 * 5. VINTAGE CURVED GOOSENECK GARDEN / DESK LAMP (Lessons 34 & 36)
 * Matches prototype frame_007 & 00:11 1:1!
 */
export function createGooseneckLamp(position: [number, number, number] = [2.6, 0, 0.95]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(1.3, 1.3, 0.004));

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.18, 1.18),
    createToonMaterial(0x6b7280),
  );
  base.position.y = 0.09;
  base.castShadow = true;
  addInkEdges(base, 24);
  group.add(base);

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.08, 1.65, 14),
    createMetalMaterial('brass'),
  );
  post.position.set(0.22, 0.92, 0);
  post.castShadow = true;
  group.add(post);

  // Curved gooseneck top arm
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, 1.72, 0),
    new THREE.Vector3(0.18, 2.04, 0),
    new THREE.Vector3(-0.14, 2.08, 0),
    new THREE.Vector3(-0.28, 1.88, 0),
  ]);
  const arm = new THREE.Mesh(
    new THREE.TubeGeometry(armCurve, 16, 0.055, 10, false),
    createMetalMaterial('darkSteel'),
  );
  addOutlineHull(arm, 0.018);
  group.add(arm);

  // Vintage enamel dome hood shade
  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    createToonMaterial(PALETTE.charcoal, { side: THREE.DoubleSide }),
  );
  hood.position.set(-0.28, 1.65, 0);
  addOutlineHull(hood, 0.02);
  group.add(hood);

  // Glowing vintage incandescent bulb under hood
  const bulbMat = createGlassMaterial({
    color: 0xfff8d0,
    emissive: 0xffd75e,
    emissiveIntensity: 0,
    opacity: 0.65,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 16), bulbMat);
  bulb.position.set(-0.28, 1.48, 0);
  bulb.userData.noOutline = true;
  const bulbInk = new THREE.Mesh(
    new THREE.SphereGeometry(0.278, 18, 16),
    new THREE.MeshBasicMaterial({ color: PALETTE.ink, side: THREE.BackSide }),
  );
  bulbInk.position.copy(bulb.position);
  bulbInk.userData.isInkOutline = true;
  bulbInk.userData.noOutline = true;
  bulbInk.raycast = () => {};
  const halo = createGlowSprite(0xffe072, 1.9);
  halo.position.copy(bulb.position);
  group.add(bulb, bulbInk, halo);

  // Left-side terminal posts on base
  const tL = createTerminalPost(PALETTE.live, 0.72);
  tL.position.set(-0.46, 0.18, -0.26);
  const tN = createTerminalPost(PALETTE.neutral, 0.72);
  tN.position.set(-0.46, 0.18, 0.26);
  group.add(tL, tN);

  return {
    group,
    inPos: new THREE.Vector3(position[0] - 0.46, position[1] + 0.34, position[2] - 0.26),
    outPos: new THREE.Vector3(position[0] - 0.46, position[1] + 0.34, position[2] + 0.26),
    update(brightness: number) {
      const b = THREE.MathUtils.clamp(brightness, 0, 1.2);
      bulbMat.emissiveIntensity = b * 2.2;
      bulbMat.opacity = 0.38 + b * 0.52;
      halo.material.opacity = b * 0.75;
    },
  };
}

/**
 * 6. PROTOTYPE ELECTROMAGNET TRANSFER RELAY + CHARGER + INVERTER BOARD (Lesson 36: power-cut)
 * Matches prototype frame_007 1:1!
 */
export function createPowerCutRelayBoard(position: [number, number, number] = [0.2, 0, 0.45]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(3.7, 2.2, 0.004));

  // Cream insulated relay assembly baseplate
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.16, 2.1),
    createToonMaterial(PALETTE.absWarmWhite),
  );
  board.position.y = 0.08;
  board.castShadow = true;
  board.receiveShadow = true;
  addInkEdges(board, 24);
  group.add(board);

  // CHARGER module (top-left of relay board)
  const makeMiniBox = (x: number, z: number, label: string) => {
    const tex = createPlateTexture((ctx, cw, ch) => {
      ctx.fillStyle = '#f2ebdb';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = '#1c1a17';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, cw - 16, ch - 16);
      ctx.fillStyle = '#1c1a17';
      ctx.font = '800 44px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, cw / 2, ch * 0.58);
    }, 256, 160);
    const m = createToonMaterial(PALETTE.absWarmWhite);
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.54, 0.68),
      [m, m, createToonMaterial(0xffffff, { map: tex }), m, m, m],
    );
    b.position.set(x, 0.43, z);
    b.castShadow = true;
    addInkEdges(b, 24);
    group.add(b);
    return b;
  };
  makeMiniBox(-0.65, -0.52, '充电器');
  makeMiniBox(1.12, -0.45, '逆变器');

  // Exposed Copper ELECTROMAGNET Coil + Steel Pole Frame (front-center of relay board!)
  const emFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.48, 0.56),
    createMetalMaterial('darkSteel'),
  );
  emFrame.position.set(-0.28, 0.4, 0.55);
  addInkEdges(emFrame, 24);
  group.add(emFrame);

  const emCoilMat = createMetalMaterial('copper');
  const emCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.48, 18), emCoilMat);
  emCoil.rotation.z = Math.PI / 2;
  emCoil.position.set(0.08, 0.42, 0.55);
  emCoil.castShadow = true;
  group.add(emCoil);

  // Pivoting brass transfer BLADE snapping mechanically between Mains contact and Battery/Inverter contact!
  const bladePivot = new THREE.Group();
  bladePivot.position.set(0.95, 0.34, 0.28);
  group.add(bladePivot);

  const pivotPost = createTerminalPost(PALETTE.control, 0.72);
  pivotPost.position.set(0.95, 0.16, 0.28);
  const mainsContact = createTerminalPost(PALETTE.live, 0.72);
  mainsContact.position.set(-0.25, 0.16, 0.08);
  const invContact = createTerminalPost(PALETTE.earth, 0.72);
  invContact.position.set(0.38, 0.16, -0.18);
  group.add(pivotPost, mainsContact, invContact);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.07, 0.12), createMetalMaterial('brass'));
  blade.position.set(-0.6, 0.04, 0);
  addInkEdges(blade, 24);
  bladePivot.add(blade);

  // External connection binding posts around perimeter of relay board
  const mainsInL = createTerminalPost(PALETTE.live, 0.72);
  mainsInL.position.set(-1.55, 0.16, -0.2);
  const mainsInN = createTerminalPost(PALETTE.neutral, 0.72);
  mainsInN.position.set(-1.55, 0.16, 0.32);
  const chgOutPos = createTerminalPost(PALETTE.dcPos, 0.68);
  chgOutPos.position.set(-0.4, 0.16, -0.92);
  const invInNeg = createTerminalPost(PALETTE.dcNeg, 0.68);
  invInNeg.position.set(0.95, 0.16, -0.92);
  const loadOutL = createTerminalPost(PALETTE.control, 0.72);
  loadOutL.position.set(1.58, 0.16, 0.22);
  const loadOutN = createTerminalPost(PALETTE.neutral, 0.72);
  loadOutN.position.set(1.58, 0.16, 0.62);
  group.add(mainsInL, mainsInN, chgOutPos, invInNeg, loadOutL, loadOutN);

  markInteractive(group, 'toggle:mainsOn', '点击模拟市电停电 / 恢复');

  let curYaw = 0.18;

  return {
    group,
    anchors: {
      mainsInL: new THREE.Vector3(position[0] - 1.55, position[1] + 0.34, position[2] - 0.2),
      mainsInN: new THREE.Vector3(position[0] - 1.55, position[1] + 0.34, position[2] + 0.32),
      chgOutPos: new THREE.Vector3(position[0] - 0.4, position[1] + 0.34, position[2] - 0.92),
      invInNeg: new THREE.Vector3(position[0] + 0.95, position[1] + 0.34, position[2] - 0.92),
      loadOutL: new THREE.Vector3(position[0] + 1.58, position[1] + 0.34, position[2] + 0.22),
      loadOutN: new THREE.Vector3(position[0] + 1.58, position[1] + 0.34, position[2] + 0.62),
    },
    update(mainsOn: boolean, backupActive: boolean) {
      // When Mains is energized, electromagnet pulls blade toward Mains contact; when Mains fails, blade releases to Inverter!
      const targetYaw = mainsOn ? 0.16 : backupActive ? -0.42 : -0.12;
      curYaw += (targetYaw - curYaw) * 0.22;
      bladePivot.rotation.y = curYaw;
      emCoilMat.emissive.setHex(0xe8832a);
      emCoilMat.emissiveIntensity = mainsOn ? 0.42 : 0;
    },
  };
}

/**
 * 7. PITCHED-ROOF CUTAWAY SOLAR HOUSE (Lesson 35: solar-roof)
 * Matches prototype thumbnail in frame_007 bottom strip!
 */
export function createSolarRoofHouse(position: [number, number, number] = [-0.2, 0, -0.1]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(createContactShadow(4.8, 3.2, 0.004));

  // Foundation slab & cutaway walls
  const slab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 2.7), createToonMaterial(0xbeb5a4));
  slab.position.y = 0.11;
  addInkEdges(slab, 24);
  group.add(slab);

  const wallMat = createToonMaterial(PALETTE.wallPlaster);
  const houseBody = new THREE.Mesh(new THREE.BoxGeometry(3.85, 1.85, 2.3), wallMat);
  houseBody.position.y = 1.14;
  houseBody.castShadow = true;
  addInkEdges(houseBody, 24);
  group.add(houseBody);

  // Glowing front house windows (dim/bright based on household load)
  const winMat = createToonMaterial(0xfff3b8, { emissive: 0xffd25a, emissiveIntensity: 0.4 });
  for (const wx of [-1.05, 0.15]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.62, 0.08), createToonMaterial(PALETTE.charcoal));
    winFrame.position.set(wx, 1.25, 1.15);
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.5, 0.1), winMat);
    winPane.position.set(wx, 1.25, 1.16);
    winPane.userData.noOutline = true;
    group.add(winFrame, winPane);
  }

  // Pitched Slate Roof (two angled slopes)
  const roofMat = createToonMaterial(0x646e7a);
  const frontSlope = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.14, 1.75), roofMat);
  frontSlope.position.set(0, 2.52, 0.65);
  frontSlope.rotation.x = 0.56;
  frontSlope.castShadow = true;
  addInkEdges(frontSlope, 24);
  const backSlope = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.14, 1.75), roofMat);
  backSlope.position.set(0, 2.52, -0.65);
  backSlope.rotation.x = -0.56;
  addInkEdges(backSlope, 24);
  group.add(frontSlope, backSlope);

  // Rooftop Solar PV Panel Array mounted cleanly on front roof slope!
  const pvTex = createPlateTexture((ctx, cw, ch) => {
    ctx.fillStyle = '#1e4273';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.lineWidth = 4;
    for (let x = 0; x <= cw; x += cw / 8) {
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
  const pvMat = createToonMaterial(0xffffff, { map: pvTex });
  const pvPanel = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.09, 1.25), pvMat);
  pvPanel.position.set(0, 2.66, 0.72);
  pvPanel.rotation.x = 0.56;
  addInkEdges(pvPanel, 24);
  group.add(pvPanel);

  // Glowing Sun Orb above roof
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), sunMat);
  sun.position.set(-1.85, 3.85, -0.4);
  const sunGlow = createGlowSprite(0xfde047, 2.4);
  sunGlow.position.copy(sun.position);
  group.add(sun, sunGlow);

  // Side Wall-Mounted Hybrid Inverter + Home Battery Pack
  const invTex = createPlateTexture((ctx, cw, ch) => {
    ctx.fillStyle = '#f2ebdb';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#1c1a17';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, cw - 16, ch - 16);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(28, 30, cw - 56, 86);
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 42px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MPPT', cw / 2, 86);
    ctx.fillStyle = '#1c1a17';
    ctx.font = '700 32px "PingFang SC", sans-serif';
    ctx.fillText('混合逆变器', cw / 2, 178);
  }, 256, 224);
  const invM = createToonMaterial(PALETTE.absWarmWhite);
  const invBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.86, 0.34),
    [invM, invM, invM, invM, createToonMaterial(0xffffff, { map: invTex }), invM],
  );
  invBox.position.set(1.28, 1.32, 1.28);
  addInkEdges(invBox, 24);
  const invBottomCollar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.22), createToonMaterial(PALETTE.charcoal));
  invBottomCollar.position.set(1.28, 0.85, 1.28);
  group.add(invBox, invBottomCollar);

  // Exterior Utility Grid Pole on far right (shows selling surplus green power back to grid!)
  const gridPole = new THREE.Group();
  gridPole.position.set(3.45, 0, -0.15);
  const gPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.2, 12), createWoodMaterial(0x9a6d42));
  gPost.position.y = 1.6;
  const gArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.95), createWoodMaterial(0x885c34));
  gArm.position.y = 2.85;
  addInkEdges(gArm, 24);
  for (const iz of [-0.34, 0.34]) {
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.14, 10), createToonMaterial(PALETTE.ceramic));
    ins.position.set(0, 2.96, iz);
    gridPole.add(ins);
  }
  gridPole.add(gPost, gArm);
  group.add(gridPole);

  return {
    group,
    anchors: {
      pvOut: new THREE.Vector3(position[0] + 1.28, position[1] + 2.25, position[2] + 1.15),
      invTop: new THREE.Vector3(position[0] + 1.28, position[1] + 1.75, position[2] + 1.28),
      invBottom: new THREE.Vector3(position[0] + 1.28, position[1] + 0.84, position[2] + 1.28),
      invRight: new THREE.Vector3(position[0] + 1.66, position[1] + 1.38, position[2] + 1.28),
      invRightN: new THREE.Vector3(position[0] + 1.66, position[1] + 1.14, position[2] + 1.28),
      gridTop: new THREE.Vector3(position[0] + 3.45, position[1] + 2.94, position[2] - 0.49),
      gridTopN: new THREE.Vector3(position[0] + 3.45, position[1] + 2.94, position[2] + 0.19),
    },
    update(sunPct: number, loadBrightness: number) {
      const s = THREE.MathUtils.clamp(sunPct / 100, 0, 1);
      sun.visible = s > 0.05;
      sun.position.y = 3.25 + s * 0.85;
      sunGlow.position.copy(sun.position);
      sunGlow.material.opacity = s * 0.9;
      pvMat.emissive.setHex(0x38bdf8);
      pvMat.emissiveIntensity = s * 0.35;
      winMat.emissiveIntensity = THREE.MathUtils.clamp(loadBrightness, 0, 1) * 1.1;
    },
  };
}
