import * as THREE from 'three';
import type { SceneController } from '@/types/lesson';
import {
  createApplianceBlock,
  createIncandescentBulb,
  createPowerSupplyBox,
  createSPDTSwitch,
  createTerminalPost,
  createWallSwitch,
  createWireTube,
  routeBetween,
  routeOrtho,
} from '../prefabs/core';
import {
  createAGMBattery,
  createCutawayStaircase,
  createGooseneckLamp,
  createPowerCutRelayBoard,
  createSolarRoofHouse,
} from '../prefabs/architectural';
import {
  createDCMotor,
  createDoorbell,
  createElectromagnet,
  createGeneratorRig,
  createSlidingGate,
  createThermalRig,
  createTransformer,
  createWaterTank,
} from '../prefabs/electromech';
import { createChokeSpeedRegulator, createMiniatureDeskFan } from '../prefabs/fanRig';
import {
  PALETTE,
  addInkEdges,
  createContactShadow,
  createGlowSprite,
  createMatteABS,
  createMetalMaterial,
  createPlateTexture,
  createToonMaterial,
  markInteractive,
} from '../toonMaterials';

const num = (v: unknown, fallback = 0): number => (typeof v === 'number' ? v : fallback);
const bool = (v: unknown, fallback = false): boolean => (typeof v === 'boolean' ? v : fallback);

export function buildCh4to7Scene(sceneType: string): SceneController | null {
  switch (sceneType) {
    /* 16. 楼上楼下双控灯 — 1:1 对标原型 00:16：真实两层剖面楼梯间 + 双联线沿墙走线 */
    case 'two-way': {
      const stair = createCutawayStaircase({ threeWay: false });
      const lampBadge = {
        id: 'badge-stair',
        label: '楼梯灯熄灭',
        kind: 'badge' as const,
        partId: 'lamp',
        position: [-0.25, 2.72, -0.35] as [number, number, number],
        tone: 'accent' as const,
      };

      return {
        group: stair.group,
        cameraDir: [0.3, 0.36, 0.88],
        partMap: {
          sw1: stair.parts.sw1,
          sw2: stair.parts.swUp,
          lamp: stair.parts.lamp,
        },
        annotations: [
          { id: 'sup', label: '230 V 电源箱', position: [-2.75, 2.05, -1.04], offsetY: -42, tone: 'accent' },
          { id: 'sw1', label: '楼下双控开关 (可点击)', partId: 'sw1', position: [-1.95, 1.55, -1.12], offsetY: 56, tone: 'live' },
          { id: 'tr', label: '两根平行双控联线 (A/B)', position: [0.45, 2.38, -1.12], offsetY: -44, tone: 'live' },
          { id: 'sw2', label: '楼上双控开关 (可点击)', partId: 'sw2', position: [2.55, 3.45, -1.12], offsetY: -40, tone: 'live' },
          { id: 'lamp', label: '楼梯间吊灯', partId: 'lamp', position: [-0.25, 3.85, -0.35], offsetY: -36, tone: 'accent' },
          lampBadge,
        ],
        update(state, elapsed) {
          const s1 = bool(state.sw1);
          const s2 = bool(state.sw2);
          const lit = bool(state.lit);
          const flow = num(state.flowSpeed);
          lampBadge.label = lit ? '✓ 0.26 A · 60 W 亮灯' : '联线错开 · 熄灭';
          stair.update({ s1, sUp: s2, lit, flow, elapsed });
        },
      };
    }

    /* 17. 三个开关控制一盏灯 — 两层剖面楼梯间 + 二楼中段中途交叉开关 */
    case 'three-switches': {
      const stair = createCutawayStaircase({ threeWay: true });
      const lampBadge = {
        id: 'badge-stair3',
        label: '三控楼梯灯',
        kind: 'badge' as const,
        partId: 'lamp',
        position: [-0.25, 2.72, -0.35] as [number, number, number],
        tone: 'accent' as const,
      };

      return {
        group: stair.group,
        cameraDir: [0.3, 0.36, 0.88],
        partMap: {
          sw1: stair.parts.sw1,
          swMid: stair.parts.swMid!,
          sw3: stair.parts.swUp,
          lamp: stair.parts.lamp,
        },
        annotations: [
          { id: 's1', label: '一楼双控开关 (可点击)', partId: 'sw1', position: [-1.95, 1.55, -1.12], offsetY: 56, tone: 'accent' },
          { id: 'sm', label: '二楼中途交叉开关 (= / ×)', partId: 'swMid', position: [0.45, 2.55, -1.12], offsetY: -44, tone: 'live' },
          { id: 's3', label: '三楼双控开关 (可点击)', partId: 'sw3', position: [2.55, 3.45, -1.12], offsetY: -40, tone: 'accent' },
          { id: 'l', label: '三控楼梯吊灯', partId: 'lamp', position: [-0.25, 3.85, -0.35], offsetY: -36, tone: 'accent' },
          lampBadge,
        ],
        update(state, elapsed) {
          const s1 = bool(state.sw1);
          const sm = bool(state.swMid);
          const s3 = bool(state.sw3);
          const lit = bool(state.lit);
          const flow = num(state.flowSpeed);
          lampBadge.label = lit ? `✓ 亮灯 (${sm ? '交叉 ×' : '直通 ='})` : `熄灭 (${sm ? '交叉 ×' : '直通 ='})`;
          stair.update({ s1, sMid: sm, sUp: s3, lit, flow, elapsed });
        },
      };
    }

    /* 18. 会自动熄灭的灯 */
    case 'timer-switch': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-2.55, 0, -0.5] });
      const lamp = createIncandescentBulb({ position: [2.45, 0, 0.25] });

      const timerGroup = new THREE.Group();
      timerGroup.position.set(0.05, 0, -0.35);
      timerGroup.add(createContactShadow(1.45, 1.2, 0.004));
      const timerBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.44, 1.15), createMatteABS(PALETTE.absWarmWhite));
      timerBase.position.y = 0.22;
      timerBase.castShadow = true;
      addInkEdges(timerBase, 24);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.14, 24), createMetalMaterial('aluminum'));
      collar.position.y = 0.48;

      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.42, 20), createMatteABS(PALETTE.live));
      piston.position.y = 0.72;
      piston.castShadow = true;

      const tIn = createTerminalPost(PALETTE.live, 0.72);
      tIn.rotation.z = Math.PI / 2;
      tIn.position.set(-0.7, 0.24, 0);
      const tOut = createTerminalPost(PALETTE.control, 0.72);
      tOut.rotation.z = -Math.PI / 2;
      tOut.position.set(0.7, 0.24, 0);

      timerGroup.add(timerBase, collar, piston, tIn, tOut);
      markInteractive(timerGroup, 'action:pressTimer', '点击按下气动延时开关');
      group.add(pwr.group, lamp.group, timerGroup);

      const timerInPos = new THREE.Vector3(0.05 - 0.86, 0.24, -0.35);
      const timerOutPos = new THREE.Vector3(0.05 + 0.86, 0.24, -0.35);
      const w1 = createWireTube(routeBetween(pwr.terminals.live, timerInPos, { liftY: 0.14 }), 'live');
      const w2 = createWireTube(routeBetween(timerOutPos, lamp.inPos, { liftY: 0.14 }), 'control');
      const wN = createWireTube(routeOrtho(lamp.outPos, pwr.terminals.neutral, { floorY: 0.08, trackZ: 1.48 }), 'neutral', 0.056, { clips: true });
      group.add(w1.group, w2.group, wN.group);

      const timerBadge = {
        id: 'badge-timer',
        label: '待机 0 W',
        kind: 'badge' as const,
        position: [0.05, 1.15, -0.35] as [number, number, number],
        tone: 'live' as const,
      };

      return {
        group,
        annotations: [
          { id: 'btn', label: '气动延时按钮 (可点击)', position: [0.05, 1.48, -0.35], tone: 'live' },
          { id: 'lamp', label: '楼道延时灯', position: [2.45, 1.65, 0.25], tone: 'accent' },
          timerBadge,
        ],
        update(state, elapsed) {
          const ratio = num(state.timerRatio);
          const lit = bool(state.lit);
          const flow = num(state.flowSpeed);
          timerBadge.label = lit ? `倒计时 ${Math.round(ratio * 100)}% · 60 W` : '活塞复位 · 0 W';
          piston.position.y = 0.52 + (1 - ratio) * 0.22;
          lamp.update({ brightness: lit ? 1 : 0, installed: true });
          w1.update({ connected: true, energized: true, flowSpeed: flow, elapsed });
          w2.update({ connected: true, energized: lit, flowSpeed: flow, elapsed });
          wN.update({ connected: true, energized: lit, flowSpeed: flow, elapsed });
        },
      };
    }

    /* 19. 人来自动亮的灯 */
    case 'sensor-light': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-2.65, 0, -0.45] });
      const lamp = createIncandescentBulb({ position: [2.55, 0, -0.25] });

      const pirGroup = new THREE.Group();
      pirGroup.position.set(0.05, 0, -0.65);
      pirGroup.add(createContactShadow(1.22, 0.86, 0.004));

      const pirBody = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.74, 0.78), createMatteABS(PALETTE.absWarmWhite));
      pirBody.position.y = 0.37;
      pirBody.castShadow = true;
      addInkEdges(pirBody, 24);

      const domeMat = createMatteABS(0xf7f5ef);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), domeMat);
      dome.position.set(0, 0.4, 0.4);

      const pirIn = createTerminalPost(PALETTE.live, 0.72);
      pirIn.rotation.z = Math.PI / 2;
      pirIn.position.set(-0.58, 0.36, 0);
      const pirOut = createTerminalPost(PALETTE.control, 0.72);
      pirOut.rotation.z = -Math.PI / 2;
      pirOut.position.set(0.58, 0.36, 0);
      pirGroup.add(pirBody, dome, pirIn, pirOut);
      markInteractive(pirGroup, 'toggle:motionDetected', '点击模拟人体经过');

      const coneMat = new THREE.MeshBasicMaterial({ color: 0xdf922b, transparent: true, opacity: 0.16, depthWrite: false });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.65, 20), coneMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(0.05, 0.38, 0.65);
      cone.userData.noOutline = true;

      const person = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.72, 16), createMatteABS(0x1f7a72));
      torso.position.y = 0.36;
      torso.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 16), createMatteABS(0xe8c49b));
      head.position.y = 0.88;
      head.castShadow = true;
      person.add(torso, head);
      person.position.set(0.05, 0, 1.85);
      markInteractive(person, 'toggle:motionDetected', '点击模拟人员进出');

      group.add(pwr.group, lamp.group, pirGroup, cone, person);

      const pirInPos = new THREE.Vector3(0.05 - 0.74, 0.36, -0.65);
      const pirOutPos = new THREE.Vector3(0.05 + 0.74, 0.36, -0.65);
      const w1 = createWireTube(routeBetween(pwr.terminals.live, pirInPos, { liftY: 0.14 }), 'live');
      const w2 = createWireTube(routeBetween(pirOutPos, lamp.inPos, { liftY: 0.14 }), 'control');
      const wN = createWireTube(routeOrtho(lamp.outPos, pwr.terminals.neutral, { floorY: 0.08, trackZ: -1.65 }), 'neutral', 0.054, { clips: true });
      group.add(w1.group, w2.group, wN.group);

      return {
        group,
        annotations: [
          { id: 'pir', label: 'PIR 红外感应头', position: [0.05, 1.08, -0.65], tone: 'live' },
          { id: 'person', label: '人体热辐射源 (可点击)', position: [0.05, 1.4, 1.85], tone: 'earth' },
          { id: 'lamp', label: '玄关感应灯', position: [2.55, 1.65, -0.25], tone: 'accent' },
        ],
        update(state, elapsed) {
          const motion = bool(state.motionDetected);
          const lit = bool(state.lit);
          const flow = num(state.flowSpeed);
          const targetZ = motion ? 1.15 : 2.05;
          person.position.z += (targetZ - person.position.z) * 0.16;
          coneMat.opacity = motion ? 0.28 : 0.08;
          coneMat.color.setHex(lit ? 0xdf922b : 0x64748b);
          domeMat.emissive.setHex(0xdf922b);
          domeMat.emissiveIntensity = lit ? 0.5 : 0;
          lamp.update({ brightness: lit ? 1 : 0, installed: true });
          w1.update({ connected: true, energized: true, flowSpeed: flow, elapsed });
          w2.update({ connected: true, energized: lit, flowSpeed: flow, elapsed });
          wN.update({ connected: true, energized: lit, flowSpeed: flow, elapsed });
        },
      };
    }

    /* 20. 调节灯光亮度 */
    case 'dimmer': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-2.65, 0, -0.45] });
      const lamp = createIncandescentBulb({ position: [2.45, 0, 0.22] });

      const dimGroup = new THREE.Group();
      dimGroup.position.set(0, 0, -0.45);
      dimGroup.add(createContactShadow(1.6, 1.55, 0.004));

      const dimBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.56, 1.2), createMatteABS(PALETTE.absWarmWhite));
      dimBox.position.y = 0.28;
      dimBox.castShadow = true;
      addInkEdges(dimBox, 24);

      const knob = new THREE.Group();
      knob.position.set(0, 0.64, 0.08);
      const knobCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.24, 24), createMetalMaterial('darkSteel'));
      const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.22), createMatteABS(PALETTE.warmAmber));
      pointer.position.z = -0.15;
      knob.add(knobCyl, pointer);

      const sinkMat = createMetalMaterial('aluminum', { emissive: 0xdc2626, emissiveIntensity: 0 });
      const sinkBase = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.56, 0.14), sinkMat);
      sinkBase.position.set(0, 0.42, -0.66);
      dimGroup.add(sinkBase);
      for (let i = -3; i <= 3; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.66, 0.28), sinkMat);
        fin.position.set(i * 0.17, 0.46, -0.78);
        fin.castShadow = true;
        dimGroup.add(fin);
      }

      const dimIn = createTerminalPost(PALETTE.live, 0.72);
      dimIn.rotation.z = Math.PI / 2;
      dimIn.position.set(-0.75, 0.3, 0);
      const dimOut = createTerminalPost(PALETTE.control, 0.72);
      dimOut.rotation.z = -Math.PI / 2;
      dimOut.position.set(0.75, 0.3, 0);
      dimGroup.add(dimBox, knob, dimIn, dimOut);

      group.add(pwr.group, lamp.group, dimGroup);

      const dimInPos = new THREE.Vector3(-0.91, 0.3, -0.45);
      const dimOutPos = new THREE.Vector3(0.91, 0.3, -0.45);
      const w1 = createWireTube(routeBetween(pwr.terminals.live, dimInPos, { liftY: 0.14 }), 'live');
      const w2 = createWireTube(routeBetween(dimOutPos, lamp.inPos, { liftY: 0.14 }), 'control');
      const wN = createWireTube(routeOrtho(lamp.outPos, pwr.terminals.neutral, { floorY: 0.08, trackZ: 1.48 }), 'neutral', 0.056, { clips: true });
      group.add(w1.group, w2.group, wN.group);

      const dimBadge = {
        id: 'badge-dim',
        label: '亮度 50%',
        kind: 'badge' as const,
        position: [0, 1.15, -0.25] as [number, number, number],
        tone: 'accent' as const,
      };

      return {
        group,
        annotations: [
          { id: 'dim', label: '旋转调光器', position: [0, 1.45, -0.32], tone: 'accent' },
          { id: 'heat', label: '铝散热片 (电阻模式发烫)', position: [0, 1.05, -1.25], tone: 'danger' },
          { id: 'lamp', label: '可调光灯泡', position: [2.45, 1.65, 0.22], tone: 'live' },
          dimBadge,
        ],
        update(state, elapsed) {
          const level = num(state.level);
          const wasteHeat = num(state.wasteHeatNorm);
          const flow = num(state.flowSpeed);
          dimBadge.label = wasteHeat > 0.35 ? `亮度 ${Math.round(level)}% · 🔥发热浪费` : `亮度 ${Math.round(level)}% · 高效斩波`;
          knob.rotation.y = 1.9 - (level / 100) * 3.8;
          sinkMat.emissiveIntensity = wasteHeat * 1.4;
          lamp.update({ brightness: num(state.brightness), installed: true });
          w1.update({ connected: true, energized: true, flowSpeed: flow, elapsed });
          w2.update({ connected: true, energized: level > 0, flowSpeed: flow, elapsed });
          wN.update({ connected: true, energized: flow > 0, flowSpeed: flow, elapsed });
        },
      };
    }

    /* 21. 用电制造磁铁 */
    case 'magnet': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-2.55, 0, -0.2], title: '12 V DC', subtitle: '直流低压电源', showEarth: false });
      const mag = createElectromagnet([1.0, 0, 0]);
      group.add(pwr.group, mag.group);
      const w1 = createWireTube(routeBetween(pwr.terminals.live, mag.inPos, { liftY: 0.16 }), 'dcPos');
      const w2 = createWireTube(routeBetween(mag.outPos, pwr.terminals.neutral, { liftY: 0.12 }), 'dcNeg');
      group.add(w1.group, w2.group);

      return {
        group,
        annotations: [
          { id: 'coil', label: '电磁铁线圈 + 铁芯', position: [0.8, 1.25, 0], tone: 'live' },
          { id: 'arm', label: '被磁力吸合的衔铁', position: [2.05, 1.15, 0], tone: 'neutral' },
        ],
        update(state, elapsed) {
          const strength = num(state.strength);
          const hasCore = bool(state.ironCore);
          const flow = num(state.flowSpeed);
          mag.update(strength, hasCore, elapsed);
          w1.update({ connected: true, energized: flow > 0, flowSpeed: flow, elapsed });
          w2.update({ connected: true, energized: flow > 0, flowSpeed: flow, elapsed });
        },
      };
    }

    /* 22. 电动机如何旋转 */
    case 'motor': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-2.75, 0, -0.2], title: '12 V DC', subtitle: '可换向直流源', showEarth: false });
      const motor = createDCMotor([0.95, 0, 0]);
      group.add(pwr.group, motor.group);
      const w1 = createWireTube(routeBetween(pwr.terminals.live, motor.inPos, { liftY: 0.16 }), 'dcPos');
      const w2 = createWireTube(routeBetween(motor.outPos, pwr.terminals.neutral, { liftY: 0.12 }), 'dcNeg');
      group.add(w1.group, w2.group);

      const rpmBadge = {
        id: 'badge-rpm',
        label: '900 RPM ↻',
        kind: 'badge' as const,
        partId: 'motor',
        position: [2.15, 1.38, 0.35] as [number, number, number],
        tone: 'earth' as const,
      };

      return {
        group,
        partMap: { power: pwr.group, motor: motor.group },
        annotations: [
          { id: 'stator', label: 'N/S 定子磁极', partId: 'motor', position: [0.95, 1.48, -0.78], tone: 'danger' },
          { id: 'comm', label: '裂环换向器 + 碳刷', partId: 'motor', position: [0.15, 1.25, 0], tone: 'live' },
          { id: 'blade', label: '旋转输出轴', partId: 'motor', position: [2.15, 1.65, 0], tone: 'earth' },
          rpmBadge,
        ],
        update(state, elapsed, dt) {
          const rpmNorm = num(state.rpmNorm);
          const dir = num(state.direction, 1) >= 0 ? 1 : -1;
          const flow = num(state.flowSpeed);
          rpmBadge.label = rpmNorm > 0.02 ? `${Math.round(rpmNorm * 1800)} RPM ${dir > 0 ? '↻ 正转' : '↺ 反转'}` : '0 RPM 停转';
          motor.update(rpmNorm, dir, dt);
          w1.update({ connected: true, energized: flow > 0, flowSpeed: flow, reverse: dir < 0, elapsed });
          w2.update({ connected: true, energized: flow > 0, flowSpeed: flow, reverse: dir < 0, elapsed });
        },
      };
    }

    /* 23. 电风扇调速原理 — 赛璐璐墨线精品机械样板课 */
    case 'fan-speed': {
      const group = new THREE.Group();

      const pwr = createPowerSupplyBox({ position: [-2.9, 0, -0.35], showEarth: true });
      const regulator = createChokeSpeedRegulator([-0.15, 0, 0.15]);
      const fan = createMiniatureDeskFan([2.45, 0, -0.05]);
      group.add(pwr.group, regulator.group, fan.group);

      const wLiveIn = createWireTube(routeBetween(pwr.terminals.live, regulator.inPos, { liftY: 0.14 }), 'live');
      const wCtrlOut = createWireTube(routeBetween(regulator.outPos, fan.inPos, { liftY: 0.16, bendZ: -0.14 }), 'control');
      const wNeutral = createWireTube(routeOrtho(fan.outPos, pwr.terminals.neutral, { floorY: 0.08, trackZ: 1.72 }), 'neutral', 0.054, { clips: true });
      const wEarth = createWireTube(routeOrtho(pwr.terminals.earth, fan.earthPos, { floorY: 0.07, trackZ: -1.62 }), 'earth', 0.044, { clips: true });
      group.add(wLiveIn.group, wCtrlOut.group, wNeutral.group, wEarth.group);

      const fanBadge = {
        id: 'badge-fan',
        label: '0 档 · 停转',
        kind: 'badge' as const,
        partId: 'fan',
        position: [2.45, 2.22, 0.35] as [number, number, number],
        tone: 'accent' as const,
      };

      return {
        group,
        supportsCutaway: true,
        partMap: {
          power: pwr.group,
          regulator: regulator.group,
          fan: fan.group,
        },
        annotations: [
          { id: 'pwr', label: '230 V 市电', detail: '50 Hz AC 交流电源', partId: 'power', position: [-2.9, 1.28, -0.35], tone: 'accent' },
          { id: 'reg', label: '抽头电感调速器 (可点琴键)', detail: '1 档全绕组 · 2 档半绕组 · 3 档直通', partId: 'regulator', position: [-0.15, 1.05, -0.15], tone: 'live' },
          { id: 'fan', label: '交流风扇电机 (点击聚焦)', detail: '曲面四叶风轮 · 可开启剖视模式', partId: 'fan', position: [2.45, 2.52, -0.05], tone: 'neutral' },
          fanBadge,
        ],
        update(state, elapsed, dt, opts) {
          const gear = num(state.gear);
          const rpmNorm = num(state.rpmNorm);
          const flow = num(state.flowSpeed);
          const cutaway = Boolean(opts?.cutaway);
          const hp = opts?.highlightedPart;
          const hw = opts?.highlightedWire;
          const rm = opts?.reducedMotion;

          const gearLabels = ['0 档 · 0 W', '1 档微风 · 150 V', '2 档中风 · 185 V', '3 档直通 · 230 V'];
          fanBadge.label = gearLabels[gear] ?? gearLabels[0];

          pwr.setEnergized(true, false, hp === 'power');
          regulator.update({ gear, cutaway, highlighted: hp === 'regulator' });
          fan.update({
            targetRpmNorm: rpmNorm,
            cutaway,
            highlighted: hp === 'fan',
            reducedMotion: rm,
            dt,
          });

          wLiveIn.update({ connected: true, energized: true, flowSpeed: flow, highlighted: hw === 'live', reducedMotion: rm, elapsed });
          wCtrlOut.update({ connected: true, energized: gear > 0, flowSpeed: flow, highlighted: hw === 'live', reducedMotion: rm, elapsed });
          wNeutral.update({ connected: true, energized: gear > 0, flowSpeed: flow, highlighted: hw === 'neutral', reducedMotion: rm, elapsed });
          wEarth.update({ connected: true, energized: true, flowSpeed: 0, highlighted: hw === 'earth', reducedMotion: rm, elapsed });
        },
      };
    }

    /* 24. 会自动补水的水箱 */
    case 'water-tank': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-2.85, 0, -0.45] });
      const tank = createWaterTank([1.45, 0, 0]);
      group.add(pwr.group, tank.group);
      const wLiveToSw = createWireTube(
        [
          [pwr.terminals.live.x, pwr.terminals.live.y, pwr.terminals.live.z],
          [-1.05, 1.25, -0.82],
          [tank.swIn.x, tank.swIn.y, tank.swIn.z],
        ],
        'live',
      );
      const wSwToPump = createWireTube(
        [
          [tank.swOut.x, tank.swOut.y, tank.swOut.z],
          [-0.45, 1.52, -0.05],
          [tank.pumpIn.x, tank.pumpIn.y, tank.pumpIn.z],
        ],
        'control',
      );
      const wN = createWireTube(routeBetween(tank.pumpOut, pwr.terminals.neutral, { liftY: 0.12, bendZ: 0.32 }), 'neutral');
      group.add(wLiveToSw.group, wSwToPump.group, wN.group);

      const levelBadge = {
        id: 'badge-level',
        label: '水位 50%',
        kind: 'badge' as const,
        position: [1.45, 1.38, 0.72] as [number, number, number],
        tone: 'neutral' as const,
      };

      return {
        group,
        supportsCutaway: true,
        annotations: [
          { id: 'pump', label: '抽水电机泵', position: [-0.27, 1.25, 0.42], tone: 'earth' },
          { id: 'float', label: '双限位浮球开关', position: [1.35, 2.22, -0.15], tone: 'live' },
          { id: 'tank', label: '储水箱', position: [1.45, 2.32, 0.55], tone: 'neutral' },
          levelBadge,
        ],
        update(state, elapsed, dt) {
          const level = num(state.levelPct, 50);
          const pumpOn = bool(state.pumpOn);
          levelBadge.label = `水位 ${Math.round(level)}% · ${pumpOn ? '补水中' : '停泵'}`;
          tank.update(level, pumpOn, dt);
          wLiveToSw.update({ connected: true, energized: true, flowSpeed: pumpOn ? 1.2 : 0, elapsed });
          wSwToPump.update({ connected: true, energized: pumpOn, flowSpeed: pumpOn ? 1.2 : 0, elapsed });
          wN.update({ connected: true, energized: pumpOn, flowSpeed: pumpOn ? 1.2 : 0, elapsed });
        },
      };
    }

    /* 25. 自动开关的电动门 */
    case 'gate': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-3.15, 0, -1.25] });
      const gate = createSlidingGate([0.65, 0, 0.68]);
      group.add(pwr.group, gate.group);
      const w1 = createWireTube(routeBetween(pwr.terminals.live, gate.inPos, { liftY: 0.14 }), 'live');
      const wN = createWireTube(routeBetween(gate.outPos, pwr.terminals.neutral, { liftY: 0.1, bendZ: 0.18 }), 'neutral');
      group.add(w1.group, wN.group);

      return {
        group,
        annotations: [
          { id: 'lsw', label: '关门限位开关', position: [-1.45, 0.85, 0.95], tone: 'danger' },
          { id: 'gate', label: '齿轮驱动滑行门', position: [0.65, 1.55, 0.68], tone: 'accent' },
          { id: 'rsw', label: '开门限位开关', position: [2.75, 0.85, 0.95], tone: 'danger' },
        ],
        update(state, elapsed, dt) {
          const posPct = num(state.posPct);
          const movingDir = num(state.movingDir);
          gate.update(posPct, movingDir, dt);
          w1.update({ connected: true, energized: true, flowSpeed: Math.abs(movingDir), elapsed });
          wN.update({ connected: true, energized: movingDir !== 0, flowSpeed: Math.abs(movingDir), elapsed });
        },
      };
    }

    /* 26. 变压器的工作原理 */
    case 'transformer': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-3.15, 0, -0.2] });
      const xfmr = createTransformer([-0.05, 0, -0.15]);
      const lamp = createIncandescentBulb({ position: [2.95, 0, 0.18], scale: 0.9 });
      group.add(pwr.group, xfmr.group, lamp.group);

      const priL = createWireTube(routeBetween(pwr.terminals.live, xfmr.priIn, { liftY: 0.14 }), 'live');
      const priN = createWireTube(routeBetween(xfmr.priOut, pwr.terminals.neutral, { liftY: 0.1 }), 'neutral');
      const secL = createWireTube(routeBetween(xfmr.secIn, lamp.inPos, { liftY: 0.14 }), 'neutral');
      const secN = createWireTube(routeBetween(lamp.outPos, xfmr.secOut, { liftY: 0.1 }), 'control');
      group.add(priL.group, priN.group, secL.group, secN.group);

      const secBadge = {
        id: 'badge-sec',
        label: '115 V AC',
        kind: 'badge' as const,
        position: [2.95, 1.52, 0.18] as [number, number, number],
        tone: 'neutral' as const,
      };

      return {
        group,
        annotations: [
          { id: 'pri', label: '原边线圈 N₁', position: [-0.97, 1.98, -0.15], tone: 'live' },
          { id: 'core', label: '硅钢铁芯 (电气隔离)', position: [-0.05, 2.22, -0.15], tone: 'accent' },
          { id: 'sec', label: '副边线圈 N₂', position: [0.87, 1.98, -0.15], tone: 'neutral' },
          secBadge,
        ],
        update(state, elapsed) {
          const ac = bool(state.acMode);
          const ratio = num(state.turnsRatio, 0.5);
          const bright = num(state.brightness);
          secBadge.label = ac ? `副边 ${Math.round(230 * ratio)} V AC` : 'DC 稳恒磁场 · 0 V';
          xfmr.update(ac, ratio, elapsed);
          lamp.update({ brightness: bright, installed: true });
          priL.update({ connected: true, energized: true, flowSpeed: num(state.flowPri), elapsed });
          priN.update({ connected: true, energized: true, flowSpeed: num(state.flowPri), elapsed });
          secL.update({ connected: true, energized: bright > 0.05, flowSpeed: num(state.flowSec), elapsed });
          secN.update({ connected: true, energized: bright > 0.05, flowSpeed: num(state.flowSec), elapsed });
        },
      };
    }

    /* 27. 电门铃如何叮当作响 */
    case 'doorbell': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-2.85, 0, -0.45], title: '12 V~', subtitle: '门铃安全低压', showEarth: false });
      const push = createWallSwitch({ position: [-0.75, 0, 1.05], actionId: 'toggle:buttonPressed', label: '点击按住/松开门铃按钮' });
      const bell = createDoorbell([1.85, 0, -0.1]);
      group.add(pwr.group, push.group, bell.group);

      const w1 = createWireTube(routeBetween(pwr.terminals.live, push.inPos, { liftY: 0.14 }), 'live');
      const w2 = createWireTube(routeBetween(push.outPos, bell.inPos, { liftY: 0.14 }), 'control');
      const wN = createWireTube(routeOrtho(bell.outPos, pwr.terminals.neutral, { floorY: 0.08, trackZ: -1.42 }), 'neutral', 0.052, { clips: true });
      group.add(w1.group, w2.group, wN.group);

      return {
        group,
        annotations: [
          { id: 'btn', label: '门口按钮 (可点击)', position: [-0.75, 0.96, 1.05], tone: 'accent' },
          { id: 'bell', label: '自断触点电磁振铃', position: [1.95, 1.32, -0.1], tone: 'live' },
        ],
        update(state, elapsed) {
          const pressed = bool(state.buttonPressed);
          const ringing = bool(state.ringing);
          push.setClosed(pressed);
          bell.update(ringing, elapsed);
          w1.update({ connected: true, energized: true, flowSpeed: ringing ? 1.4 : 0, elapsed });
          w2.update({ connected: true, energized: ringing, flowSpeed: ringing ? 1.4 : 0, elapsed });
          wN.update({ connected: true, energized: ringing, flowSpeed: ringing ? 1.4 : 0, elapsed });
        },
      };
    }

    /* 28–33. 第 6 章 电热与温控器 */
    case 'thermostat':
    case 'toaster':
    case 'hot-water':
    case 'incubator':
    case 'fridge':
    case 'aircon': {
      const modeMap = {
        thermostat: 'thermostat',
        toaster: 'toaster',
        'hot-water': 'vessel',
        incubator: 'vessel',
        fridge: 'cooling',
        aircon: 'cooling',
      } as const;
      const mode = modeMap[sceneType];
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-2.85, 0, -0.25] });
      const rig = createThermalRig({
        mode,
        position: [1.25, 0, 0],
        actionId: sceneType === 'toaster' ? 'action:pushDown' : undefined,
      });
      group.add(pwr.group, rig.group);

      const w1 = createWireTube(routeBetween(pwr.terminals.live, rig.inPos, { liftY: 0.16 }), 'live');
      const wN = createWireTube(routeBetween(rig.outPos, pwr.terminals.neutral, { liftY: 0.12 }), 'neutral');
      group.add(w1.group, wN.group);

      const titleMap: Record<string, string> = {
        thermostat: '双金属片热弯曲触点',
        toaster: '电磁吸合烤面包机 (点击按下)',
        'hot-water': '定时 + 温控串联储水箱',
        incubator: '37 °C 占空比恒温孵化箱',
        fridge: '冰箱反作用温控压缩循环',
        aircon: '空调压缩机与热交换系统',
      };

      const thermalBadge = {
        id: 'badge-thermal',
        label: '工作中',
        kind: 'badge' as const,
        position: [1.25, 1.72, 0.35] as [number, number, number],
        tone: 'live' as const,
      };

      return {
        group,
        supportsCutaway: sceneType === 'fridge' || sceneType === 'aircon',
        annotations: [
          { id: 'pwr', label: '230 V 市电输入', position: [-2.85, 1.25, -0.25], tone: 'accent' },
          { id: 'rig', label: titleMap[sceneType], position: [1.25, 2.08, 0], tone: 'live' },
          thermalBadge,
        ],
        update(state, elapsed, dt) {
          const flow = num(state.flowSpeed);
          const heating = num(state.heating);
          const tempNorm = num(state.tempNorm);
          const carriageDown = bool(state.carriageDown);
          const compSpeed = num(state.compressorSpeed);

          if (sceneType === 'toaster') {
            thermalBadge.label = carriageDown ? '🔥 电磁吸合烘烤中' : '吐司已弹出 · 0 W';
          } else if (sceneType === 'fridge' || sceneType === 'aircon') {
            thermalBadge.label = compSpeed > 0.05 ? `❄ 压缩机制冷中 (${Math.round(compSpeed * 100)}%)` : '已达设定温度 · 休眠';
          } else {
            thermalBadge.label = heating > 0.05 ? `🔥 加热中 · 热度 ${Math.round(tempNorm * 100)}%` : `恒温待机 · 热度 ${Math.round(tempNorm * 100)}%`;
          }

          rig.update({
            heating,
            tempNorm,
            carriageDown,
            compressorSpeed: compSpeed,
            dt,
          });
          w1.update({ connected: true, energized: true, flowSpeed: flow, elapsed });
          wN.update({ connected: true, energized: flow > 0, flowSpeed: flow, elapsed });
        },
      };
    }

    /* 34. 太阳能庭院灯 — 1:1 对标原型 00:11：斜支架光伏板 + AGM 电池 + 防反充二极管 + 弯臂路灯 */
    case 'solar-lamp': {
      const group = new THREE.Group();

      // Tilted Blue Solar Panel on aluminum A-frame legs (left)
      const pvGroup = new THREE.Group();
      pvGroup.position.set(-2.55, 0, 0.25);
      pvGroup.add(createContactShadow(2.2, 1.5, 0.004));
      for (const sx of [-0.72, 0.72]) {
        const legBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.08), createMetalMaterial('aluminum'));
        legBack.position.set(sx, 0.62, -0.45);
        const legFront = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.08), createMetalMaterial('aluminum'));
        legFront.position.set(sx, 0.34, 0.45);
        pvGroup.add(legBack, legFront);
      }
      const panelTilted = new THREE.Group();
      panelTilted.position.set(0, 0.98, 0);
      panelTilted.rotation.x = 0.46;
      const pvFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.1, 1.45), createToonMaterial(0xdbe3ee));
      addInkEdges(pvFrame, 24);
      const pvTex = createPlateTexture((ctx, cw, ch) => {
        ctx.fillStyle = '#1e4273';
        ctx.fillRect(0, 0, cw, ch);
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
        ctx.lineWidth = 4;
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
      const pvMat = createToonMaterial(0xffffff, { map: pvTex });
      const pvCells = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 1.32), pvMat);
      pvCells.position.y = 0.01;
      panelTilted.add(pvFrame, pvCells);
      pvGroup.add(panelTilted);

      const sunMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const sun = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), sunMat);
      sun.position.set(-2.55, 2.75, -0.35);
      const sunGlow = createGlowSprite(0xfde047, 2.2);
      sunGlow.position.copy(sun.position);
      group.add(pvGroup, sun, sunGlow);

      // AGM Battery at top-center (matching prototype 00:11!)
      const battery = createAGMBattery([0.35, 0, -1.15]);
      // Visible blocking Diode cylinder (black body + silver cathode ring) + Photocell control switch on oak plinth
      const ctrlPlinth = new THREE.Group();
      ctrlPlinth.position.set(0.35, 0, 0.85);
      const ctrlWood = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.18, 1.05), createToonMaterial(PALETTE.woodPlinth));
      ctrlWood.position.y = 0.09;
      addInkEdges(ctrlWood, 24);
      ctrlPlinth.add(ctrlWood);

      // Cylindrical Blocking Diode with visible brass terminal leads & silver cathode band
      const diodePostL = createTerminalPost(PALETTE.dcPos, 0.58);
      diodePostL.position.set(-0.88, 0.18, 0);
      const diodePostR = createTerminalPost(PALETTE.dcPos, 0.58);
      diodePostR.position.set(-0.22, 0.18, 0);
      const diodeLead = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.68, 10), createMetalMaterial('aluminum'));
      diodeLead.rotation.z = Math.PI / 2;
      diodeLead.position.set(-0.55, 0.34, 0);
      const diodeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.44, 14), createToonMaterial(PALETTE.charcoal));
      diodeBody.rotation.z = Math.PI / 2;
      diodeBody.position.set(-0.55, 0.34, 0);
      const diodeBand = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.116, 0.085, 14), createMetalMaterial('aluminum'));
      diodeBand.rotation.z = Math.PI / 2;
      diodeBand.position.set(-0.4, 0.34, 0);
      // Night-auto switch blade
      const swBaseL = createTerminalPost(PALETTE.live, 0.66);
      swBaseL.position.set(0.22, 0.18, 0);
      const swBaseR = createTerminalPost(PALETTE.control, 0.66);
      swBaseR.position.set(0.92, 0.18, 0);
      const swBlade = new THREE.Group();
      swBlade.position.set(0.22, 0.34, 0);
      const swBar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.08), createMetalMaterial('copper'));
      swBar.position.x = 0.36;
      swBlade.add(swBar);
      ctrlPlinth.add(diodePostL, diodePostR, diodeLead, diodeBody, diodeBand, swBaseL, swBaseR, swBlade);

      const lamp = createGooseneckLamp([2.85, 0, 0.55]);
      group.add(battery.group, ctrlPlinth, lamp.group);

      const pvPosAnchor = new THREE.Vector3(-1.52, 0.52, 0.12);
      const pvNegAnchor = new THREE.Vector3(-1.52, 0.36, 0.48);
      const diodeIn = new THREE.Vector3(0.35 - 0.88, 0.34, 0.85);
      const diodeOut = new THREE.Vector3(0.35 - 0.22, 0.34, 0.85);
      const swInAnchor = new THREE.Vector3(0.35 + 0.22, 0.34, 0.85);
      const swOutAnchor = new THREE.Vector3(0.35 + 0.92, 0.34, 0.85);

      const wPvToDiode = createWireTube(routeOrtho(pvPosAnchor, diodeIn, { floorY: 0.09, trackZ: 0.85 }), 'dcPos', 0.048, { clips: true });
      const wDiodeToBat = createWireTube(
        [
          [diodeOut.x, diodeOut.y, diodeOut.z],
          [diodeOut.x, 0.14, 0.15],
          [battery.posAnchor.x, 0.14, 0.15],
          [battery.posAnchor.x, battery.posAnchor.y, battery.posAnchor.z],
        ],
        'dcPos',
        0.048,
        { clips: false },
      );
      const wBatToSw = createWireTube(
        [
          [battery.posAnchor.x, battery.posAnchor.y, battery.posAnchor.z],
          [swInAnchor.x, 0.14, 0.05],
          [swInAnchor.x, swInAnchor.y, swInAnchor.z],
        ],
        'live',
        0.044,
        { clips: false },
      );
      const wPvNeg = createWireTube(routeOrtho(battery.negAnchor, pvNegAnchor, { floorY: 0.08, trackZ: -0.25 }), 'dcNeg', 0.046, { clips: true });
      const wBatToLamp = createWireTube(routeBetween(swOutAnchor, lamp.inPos, { liftY: 0.14 }), 'live', 0.048);
      const wLampNeg = createWireTube(routeOrtho(lamp.outPos, battery.negAnchor, { floorY: 0.08, trackZ: -0.05 }), 'neutral', 0.046, { clips: true });
      group.add(wPvToDiode.group, wDiodeToBat.group, wBatToSw.group, wPvNeg.group, wBatToLamp.group, wLampNeg.group);

      const pvBadge = {
        id: 'badge-pv',
        label: '日照充电中',
        kind: 'badge' as const,
        position: [-2.55, 1.82, 0.25] as [number, number, number],
        tone: 'accent' as const,
      };
      const socBadge = {
        id: 'badge-soc',
        label: '59%',
        kind: 'badge' as const,
        position: [0.35, 1.48, -1.15] as [number, number, number],
        tone: 'earth' as const,
      };

      return {
        group,
        annotations: [
          { id: 'pv', label: '光伏太阳能板', position: [-2.55, 2.25, 0.25], tone: 'neutral' },
          { id: 'bat', label: '储能蓄电池', position: [0.35, 1.85, -1.15], tone: 'earth' },
          { id: 'diode', label: '防反充二极管 + 光敏开关', position: [0.35, 0.82, 0.85], tone: 'live' },
          { id: 'ld', label: '庭院弯臂 LED 灯', position: [2.85, 2.25, 0.55], tone: 'accent' },
          pvBadge,
          socBadge,
        ],
        update(state, elapsed) {
          const sunPct = num(state.sunPct);
          const socPct = num(state.socPct);
          const bright = num(state.brightness);
          const pvFlow = num(state.pvFlow);
          const loadFlow = num(state.loadFlow);

          const s = THREE.MathUtils.clamp(sunPct / 100, 0, 1);
          sun.visible = s > 0.05;
          sun.position.y = 2.0 + s * 0.9;
          sunGlow.position.copy(sun.position);
          sunGlow.material.opacity = s * 0.9;
          pvMat.emissive.setHex(0x38bdf8);
          pvMat.emissiveIntensity = s * 0.35;

          swBlade.rotation.z = bright > 0.1 ? 0 : 0.65;
          pvBadge.label = sunPct > 15 ? `日照 ${Math.round(sunPct)}% · 充电中` : '夜晚模式 · 自动亮灯';
          socBadge.label = `${Math.round(socPct)}%`;

          battery.update(socPct);
          lamp.update(bright);
          wPvToDiode.update({ connected: true, energized: sunPct > 10, flowSpeed: pvFlow, elapsed });
          wDiodeToBat.update({ connected: true, energized: sunPct > 10, flowSpeed: pvFlow, elapsed });
          wBatToSw.update({ connected: true, energized: socPct > 5, flowSpeed: loadFlow, elapsed });
          wPvNeg.update({ connected: true, energized: sunPct > 10, flowSpeed: pvFlow, elapsed });
          wBatToLamp.update({ connected: true, energized: bright > 0.05, flowSpeed: loadFlow, elapsed });
          wLampNeg.update({ connected: true, energized: bright > 0.05, flowSpeed: loadFlow, elapsed });
        },
      };
    }

    /* 35. 屋顶光伏发电 — 1:1 对标原型 frame_007 缩略图：斜坡屋顶光伏小屋 + 储能电池 + 并网电杆 */
    case 'solar-roof': {
      const group = new THREE.Group();
      const house = createSolarRoofHouse([-0.45, 0, -0.25]);
      const homeBat = createAGMBattery([-2.85, 0, 1.35]);
      group.add(house.group, homeBat.group);

      const pvToInv = createWireTube(routeBetween(house.anchors.pvOut, house.anchors.invTop, { liftY: 0.08 }), 'dcPos', 0.046);
      const batToInv = createWireTube(
        routeOrtho(homeBat.posAnchor, house.anchors.invBottom, { floorY: 0.09, trackZ: 1.78 }),
        'dcPos',
        0.046,
        { clips: true },
      );
      // Twin realistic catenary-sagged overhead utility drop cables (Live + Neutral)
      const gridLinkL = createWireTube(
        [
          [house.anchors.invRight.x, house.anchors.invRight.y, house.anchors.invRight.z],
          [1.65, 1.62, 0.72],
          [2.32, 2.08, 0.12],
          [house.anchors.gridTop.x, house.anchors.gridTop.y, house.anchors.gridTop.z],
        ],
        'live',
        0.046,
        { clips: false },
      );
      const gridLinkN = createWireTube(
        [
          [house.anchors.invRightN.x, house.anchors.invRightN.y, house.anchors.invRightN.z],
          [1.72, 1.42, 0.92],
          [2.38, 1.92, 0.42],
          [house.anchors.gridTopN.x, house.anchors.gridTopN.y, house.anchors.gridTopN.z],
        ],
        'neutral',
        0.044,
        { clips: false },
      );
      group.add(pvToInv.group, batToInv.group, gridLinkL.group, gridLinkN.group);

      const gridBadge = {
        id: 'badge-roof',
        label: '光伏并网平衡',
        kind: 'badge' as const,
        position: [1.85, 2.55, 0.35] as [number, number, number],
        tone: 'earth' as const,
      };
      const socBadge = {
        id: 'badge-homebat',
        label: '75%',
        kind: 'badge' as const,
        position: [-2.85, 1.48, 1.35] as [number, number, number],
        tone: 'earth' as const,
      };

      return {
        group,
        cameraDir: [0.36, 0.42, 0.84],
        annotations: [
          { id: 'pv', label: '屋顶光伏组件 (4 kW)', position: [-0.45, 3.32, 0.45], tone: 'neutral' },
          { id: 'bat', label: '户用储能电池', position: [-2.85, 1.88, 1.35], tone: 'earth' },
          { id: 'inv', label: '混合并网逆变器', position: [0.85, 1.88, 1.05], tone: 'accent' },
          { id: 'grid', label: '公共电网电杆', position: [3.0, 3.15, -0.4], tone: 'live' },
          gridBadge,
          socBadge,
        ],
        update(state, elapsed) {
          const sunPct = num(state.sunPct);
          const socPct = num(state.socPct);
          const exporting = bool(state.exporting);
          const pvF = num(state.pvFlow);
          const ldF = num(state.loadFlow);

          socBadge.label = `${Math.round(socPct)}%`;
          gridBadge.label = exporting ? '↗ 余电上网卖电中!' : sunPct < 15 ? '↙ 电网/电池联合补电' : '✓ 绿电自发自用';

          house.update(sunPct, num(state.brightness, 0.8));
          homeBat.update(socPct);
          pvToInv.update({ connected: true, energized: sunPct > 5, flowSpeed: pvF, elapsed });
          batToInv.update({ connected: true, energized: socPct > 5, flowSpeed: Math.max(0.25, ldF * 0.6), reverse: !exporting && sunPct < 20, elapsed });
          gridLinkL.update({ connected: true, energized: true, flowSpeed: Math.max(0.3, ldF), reverse: !exporting, elapsed });
          gridLinkN.update({ connected: true, energized: true, flowSpeed: Math.max(0.3, ldF), reverse: exporting, elapsed });
        },
      };
    }

    /* 36. 停电时依然亮灯 — 1:1 对标原型 frame_007：市电 + 充电器 + 电磁铁摆臂继电器 + AGM 电池 + 逆变器 + 鹅颈台灯 */
    case 'power-cut': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-3.15, 0, -0.25], title: '230 V~', subtitle: '市政电网' });
      const relayBoard = createPowerCutRelayBoard([0.1, 0, 0.55]);
      const battery = createAGMBattery([0.75, 0, -1.65]);
      const lamp = createGooseneckLamp([3.15, 0, 0.65]);
      group.add(pwr.group, relayBoard.group, battery.group, lamp.group);

      const a = relayBoard.anchors;
      const wMainsL = createWireTube(routeBetween(pwr.terminals.live, a.mainsInL, { liftY: 0.14 }), 'live');
      const wMainsN = createWireTube(routeBetween(a.mainsInN, pwr.terminals.neutral, { liftY: 0.1 }), 'neutral');
      const wChg = createWireTube(routeBetween(a.chgOutPos, battery.posAnchor, { liftY: 0.14 }), 'dcPos', 0.048);
      const wInvBat = createWireTube(routeBetween(battery.negAnchor, a.invInNeg, { liftY: 0.12 }), 'dcNeg', 0.046);
      const wLoadL = createWireTube(routeBetween(a.loadOutL, lamp.inPos, { liftY: 0.14 }), 'control');
      const wLoadN = createWireTube(routeBetween(lamp.outPos, a.loadOutN, { liftY: 0.1 }), 'neutral');
      group.add(wMainsL.group, wMainsN.group, wChg.group, wInvBat.group, wLoadL.group, wLoadN.group);

      const batBadge = {
        id: 'badge-ups-soc',
        label: '96%',
        kind: 'badge' as const,
        position: [0.75, 1.48, -1.65] as [number, number, number],
        tone: 'earth' as const,
      };
      const modeBadge = {
        id: 'badge-ups-mode',
        label: '市电直供',
        kind: 'badge' as const,
        position: [3.15, 1.65, 0.65] as [number, number, number],
        tone: 'accent' as const,
      };

      return {
        group,
        annotations: [
          { id: 'grid', label: '市政电网 (点击切换停电)', position: [-3.15, 1.25, -0.25], offsetY: -44, tone: 'live' },
          { id: 'chg', label: '浮充充电器', position: [-0.55, 0.92, 0.03], offsetY: -54, tone: 'accent' },
          { id: 'em', label: '电磁铁 + 切换衔铁 (可点击)', position: [0.18, 0.45, 1.15], offsetY: 56, tone: 'live' },
          { id: 'ups', label: '备用蓄电池', position: [0.75, 1.88, -1.65], offsetY: -38, tone: 'earth' },
          { id: 'inv', label: 'DC→AC 逆变器', position: [1.22, 0.92, 0.1], offsetY: -50, tone: 'accent' },
          { id: 'lamp', label: '重要照明负载', position: [3.15, 2.25, 0.65], offsetY: -36, tone: 'accent' },
          batBadge,
          modeBadge,
        ],
        update(state, elapsed) {
          const mainsOn = bool(state.mainsOn);
          const backupOn = bool(state.backupActive);
          const lit = bool(state.lit);
          const socPct = num(state.socPct, 94);

          batBadge.label = `${Math.round(socPct)}%`;
          modeBadge.label = mainsOn ? '市电直供' : backupOn ? '⚡ 电池逆变备电' : '双路断电';

          pwr.setEnergized(mainsOn, !mainsOn);
          relayBoard.update(mainsOn, backupOn);
          battery.update(socPct);
          lamp.update(lit ? 1 : 0);

          wMainsL.update({ connected: true, energized: mainsOn, flowSpeed: mainsOn && lit ? 1 : 0, elapsed });
          wMainsN.update({ connected: true, energized: mainsOn && lit, flowSpeed: mainsOn && lit ? 1 : 0, elapsed });
          wChg.update({ connected: true, energized: mainsOn || backupOn, flowSpeed: mainsOn ? 0.55 : backupOn ? 1.0 : 0, reverse: !mainsOn && backupOn, elapsed });
          wInvBat.update({ connected: true, energized: mainsOn || backupOn, flowSpeed: backupOn ? 1.0 : mainsOn ? 0.45 : 0, elapsed });
          wLoadL.update({ connected: true, energized: lit, flowSpeed: lit ? 1 : 0, elapsed });
          wLoadN.update({ connected: true, energized: lit, flowSpeed: lit ? 1 : 0, elapsed });
        },
      };
    }

    /* 37. 家用备用发电机 (真实 1-0-2 三位置机械互锁双投开关) */
    case 'generator': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-3.0, 0, -1.2] });
      const gen = createGeneratorRig([-2.7, 0, 1.25]);
      const interlock = createSPDTSwitch({ position: [0.2, 0, -0.05], flipped: true });
      const house = createApplianceBlock({ position: [2.7, 0, 0], name: '全屋总配电', wattsText: '2200 W', color: 0xf4dca8, size: [1.4, 1.1, 1.2] });
      const nBus = createTerminalPost(PALETTE.neutral, 0.9);
      nBus.position.set(0.2, 0, 1.5);
      const nBusPos = new THREE.Vector3(0.2, 0.24, 1.5);
      group.add(pwr.group, gen.group, interlock.group, house.group, nBus);

      const wGrid = createWireTube(routeBetween(pwr.terminals.live, interlock.posA, { liftY: 0.14 }), 'live');
      const wGen = createWireTube(routeBetween(gen.livePos, interlock.posB, { liftY: 0.14 }), 'earth');
      const wHouse = createWireTube(routeBetween(interlock.comPos, house.inPos, { liftY: 0.14 }), 'control');
      const wHouseN = createWireTube(routeBetween(house.outPos, nBusPos, { liftY: 0.1, bendZ: 0.16 }), 'neutral');
      const wGridN = createWireTube(routeBetween(nBusPos, pwr.terminals.neutral, { liftY: 0.1 }), 'neutral');
      const wGenN = createWireTube(routeBetween(nBusPos, gen.neutralPos, { liftY: 0.08 }), 'neutral');
      group.add(wGrid.group, wGen.group, wHouse.group, wHouseN.group, wGridN.group, wGenN.group);

      const lockBadge = {
        id: 'badge-gen',
        label: '1-0-2 机械互锁',
        kind: 'badge' as const,
        position: [0.2, 0.85, -0.05] as [number, number, number],
        tone: 'accent' as const,
      };

      return {
        group,
        annotations: [
          { id: 'grid', label: '外线电网 (检修须完全隔离)', position: [-3.0, 1.25, -1.2], tone: 'live' },
          { id: 'gen', label: '燃油备用发电机', position: [-2.7, 1.42, 1.25], tone: 'danger' },
          { id: 'lock', label: '1-0-2 机械互锁双投开关', position: [0.2, 1.15, -0.05], tone: 'accent' },
          { id: 'house', label: '家庭总负荷', position: [2.7, 1.38, 0], tone: 'earth' },
          lockBadge,
        ],
        update(state, elapsed, dt) {
          const source = String(state.source ?? 'grid');
          const genRunning = bool(state.genRunning);
          const housePowered = bool(state.housePowered);
          const backfeed = bool(state.backfeedDanger);
          const gridUp = bool(state.gridUp);

          lockBadge.label = backfeed
            ? '⚠ 致命反送电向电网!'
            : source === 'off'
              ? '0 位 · 双路安全隔离'
              : source === 'generator'
                ? '2 位 · 发电机独立供电'
                : '1 位 · 市政电网供电';

          pwr.setEnergized(gridUp, backfeed);
          gen.update(genRunning, dt, elapsed);
          interlock.setPosition(source === 'grid' ? 'A' : source === 'generator' ? 'B' : 'off');
          house.setActive(housePowered, { fault: backfeed });

          wGrid.update({ connected: true, energized: gridUp || backfeed, fault: backfeed, flowSpeed: source === 'grid' && gridUp ? 1.1 : backfeed ? 1.4 : 0, reverse: backfeed, elapsed });
          wGen.update({ connected: true, energized: genRunning, flowSpeed: source === 'generator' && genRunning ? 1.1 : 0, elapsed });
          wHouse.update({ connected: true, energized: housePowered, flowSpeed: housePowered ? 1.1 : 0, elapsed });
          wHouseN.update({ connected: true, energized: housePowered, flowSpeed: housePowered ? 1.1 : 0, elapsed });
          wGridN.update({ connected: true, energized: source === 'grid' && gridUp, flowSpeed: source === 'grid' && gridUp ? 1.1 : 0, elapsed });
          wGenN.update({ connected: true, energized: source === 'generator' && genRunning, flowSpeed: source === 'generator' && genRunning ? 1.1 : 0, elapsed });
        },
      };
    }

    default:
      return null;
  }
}
