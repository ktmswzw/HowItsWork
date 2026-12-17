import * as THREE from 'three';
import type { SceneController } from '@/types/lesson';
import {
  createApplianceBlock,
  createIncandescentBulb,
  createPowerSupplyBox,
  createTerminalPost,
  createWallSwitch,
  createWireTube,
  routeBetween,
  routeOrtho,
} from '../prefabs/core';
import {
  createCutawayHouse,
  createOpenDistributionBoard,
} from '../prefabs/architectural';
import {
  createCutawayFuse,
  createCutawayMCB,
  createCutawayRCD,
  createEarthRod,
  createEnergyMeter,
  createThreePinPlug,
} from '../prefabs/devices';
import { PALETTE, addInkEdges, createContactShadow, createMatteABS } from '../toonMaterials';

const num = (v: unknown, fallback = 0): number => (typeof v === 'number' ? v : fallback);
const bool = (v: unknown, fallback = false): boolean => (typeof v === 'boolean' ? v : fallback);

export function buildCh1to3Scene(sceneType: string): SceneController | null {
  switch (sceneType) {
    /* 1. 点亮一盏灯 — 1:1 对标原型等轴测图纸 + 实木底座 + 贴元件实时数值气泡 */
    case 'light-a-lamp': {
      const group = new THREE.Group();

      const pwr = createPowerSupplyBox({ position: [-2.65, 0, -0.55] });
      const sw = createWallSwitch({
        position: [0.15, 0, -0.68],
        actionId: 'toggle:switchClosed',
        label: '点击拨动墙壁开关',
        partId: 'switch',
      });
      const bulb = createIncandescentBulb({
        position: [2.55, 0, 0.45],
        partId: 'bulb',
      });
      group.add(pwr.group, sw.group, bulb.group);

      const live1 = createWireTube(routeBetween(pwr.terminals.live, sw.inPos, { liftY: 0.14, bendZ: -0.14 }), 'live');
      const live2 = createWireTube(routeBetween(sw.outPos, bulb.inPos, { liftY: 0.14, bendZ: -0.1 }), 'live');
      const neutral = createWireTube(
        routeOrtho(bulb.outPos, pwr.terminals.neutral, { floorY: 0.08, trackZ: 1.55 }),
        'neutral',
        0.056,
        { clips: true },
      );
      group.add(live1.group, live2.group, neutral.group);

      const lampBadge = {
        id: 'badge-lamp',
        label: '0.00 A · 0 W',
        kind: 'badge' as const,
        partId: 'bulb',
        position: [2.55, 1.58, 0.45] as [number, number, number],
        tone: 'accent' as const,
      };

      const annotations = [
        { id: 'pwr', label: '230 V 市电电源', detail: '50 Hz 单相交流电源', partId: 'power', position: [-2.65, 1.25, -0.55] as [number, number, number], tone: 'accent' as const },
        { id: 'live', label: '棕色火线 (L)', detail: '始终串联开关控电', priority: 'secondary' as const, position: [-1.05, 0.72, -0.92] as [number, number, number], tone: 'live' as const },
        { id: 'sw', label: '墙壁开关', detail: '点击 3D 拨片切换通断', partId: 'switch', position: [0.15, 0.96, -0.82] as [number, number, number], tone: 'accent' as const },
        { id: 'neut', label: '蓝色零线 (N)', detail: '电流返回回路', priority: 'secondary' as const, position: [-0.1, 0.25, 1.55] as [number, number, number], tone: 'neutral' as const },
        { id: 'lamp', label: '60 W 灯泡', detail: '热态电阻 ≈ 882 Ω', partId: 'bulb', position: [2.55, 1.88, 0.45] as [number, number, number], tone: 'accent' as const },
        lampBadge,
      ];

      return {
        group,
        partMap: { power: pwr.group, switch: sw.group, bulb: bulb.group },
        annotations,
        update(state, elapsed, _dt, opts) {
          const liveOn = bool(state.liveConnected);
          const neutOn = bool(state.neutralConnected);
          const closed = bool(state.switchClosed);
          const flow = num(state.flowSpeed);
          const brightness = num(state.brightness);
          const hw = opts?.highlightedWire;
          const hp = opts?.highlightedPart;

          lampBadge.label = brightness > 0.1 ? '0.26 A · 60 W' : '0.00 A · 0 W';
          pwr.setEnergized(true, false, hp === 'power');
          sw.setClosed(closed, hp === 'switch');
          bulb.update({ brightness, installed: true, highlighted: hp === 'bulb' });

          live1.update({ connected: liveOn, energized: liveOn, flowSpeed: flow, highlighted: hw === 'live', reducedMotion: opts?.reducedMotion, elapsed });
          live2.update({ connected: liveOn, energized: liveOn && closed, flowSpeed: flow, highlighted: hw === 'live', reducedMotion: opts?.reducedMotion, elapsed });
          neutral.update({ connected: neutOn, energized: neutOn && flow > 0, flowSpeed: flow, highlighted: hw === 'neutral', reducedMotion: opts?.reducedMotion, elapsed });
        },
      };
    }

    /* 2. 再加一盏灯 — 1:1 对标原型双实木灯座 + 双实时读数胶囊 + 等轴测折线走线 */
    case 'second-lamp': {
      const group = new THREE.Group();

      const pwr = createPowerSupplyBox({ position: [-2.85, 0, -0.45] });
      const bulbA = createIncandescentBulb({
        position: [0.22, 0, -0.45],
        actionId: 'toggle:bulbA',
        label: '点击旋下或装回灯泡 A',
        partId: 'bulbA',
        scale: 0.96,
      });
      const bulbB = createIncandescentBulb({
        position: [2.62, 0, 0.55],
        actionId: 'toggle:bulbB',
        label: '点击旋下或装回灯泡 B',
        partId: 'bulbB',
        scale: 0.96,
      });

      const junctionL = createTerminalPost(PALETTE.live, 0.88);
      junctionL.position.set(-1.18, 0, -0.92);
      const junctionN = createTerminalPost(PALETTE.neutral, 0.88);
      junctionN.position.set(-1.18, 0, 1.15);
      group.add(pwr.group, bulbA.group, bulbB.group, junctionL, junctionN);

      const jLPos = new THREE.Vector3(-1.18, 0.24, -0.92);
      const jNPos = new THREE.Vector3(-1.18, 0.24, 1.15);

      const sLive1 = createWireTube(routeBetween(pwr.terminals.live, jLPos, { liftY: 0.14 }), 'live');
      const sLive2 = createWireTube(routeBetween(jLPos, bulbA.inPos, { liftY: 0.14 }), 'live');
      const sMid = createWireTube(routeBetween(bulbA.outPos, bulbB.inPos, { liftY: 0.16, bendZ: 0.18 }), 'control');
      const sNeut1 = createWireTube(routeOrtho(bulbB.outPos, jNPos, { floorY: 0.08, trackZ: 1.72 }), 'neutral', 0.054, { clips: true });
      const sNeut2 = createWireTube(routeBetween(jNPos, pwr.terminals.neutral, { liftY: 0.12 }), 'neutral');

      const pLiveMain = createWireTube(routeBetween(pwr.terminals.live, jLPos, { liftY: 0.14 }), 'live');
      const pLiveA = createWireTube(routeBetween(jLPos, bulbA.inPos, { liftY: 0.14 }), 'live');
      const pLiveB = createWireTube(routeOrtho(jLPos, bulbB.inPos, { floorY: 0.09, trackZ: -1.62 }), 'live', 0.054, { clips: true });
      const pNeutA = createWireTube(routeBetween(bulbA.outPos, jNPos, { liftY: 0.1, bendZ: 0.14 }), 'neutral');
      const pNeutB = createWireTube(routeOrtho(bulbB.outPos, jNPos, { floorY: 0.08, trackZ: 1.72 }), 'neutral', 0.054, { clips: true });
      const pNeutMain = createWireTube(routeBetween(jNPos, pwr.terminals.neutral, { liftY: 0.12 }), 'neutral');

      group.add(
        sLive1.group,
        sLive2.group,
        sMid.group,
        sNeut1.group,
        sNeut2.group,
        pLiveMain.group,
        pLiveA.group,
        pLiveB.group,
        pNeutA.group,
        pNeutB.group,
        pNeutMain.group,
      );

      const badgeA = {
        id: 'badge-a',
        label: '115 V · 0.13 A',
        kind: 'badge' as const,
        partId: 'bulbA',
        position: [0.22, 1.56, -0.45] as [number, number, number],
        tone: 'accent' as const,
      };
      const badgeB = {
        id: 'badge-b',
        label: '115 V · 0.13 A',
        kind: 'badge' as const,
        partId: 'bulbB',
        position: [2.62, 1.56, 0.55] as [number, number, number],
        tone: 'accent' as const,
      };

      const annotations = [
        { id: 'pwr', label: '230 V 市电', detail: '50 Hz AC 标称电源', partId: 'power', position: [-2.85, 1.25, -0.45] as [number, number, number], tone: 'accent' as const },
        { id: 'a', label: '第一盏灯 (可点击旋下)', detail: '60 W · 点击模拟拧下/装回', partId: 'bulbA', position: [0.22, 1.95, -0.45] as [number, number, number], tone: 'accent' as const },
        { id: 'b', label: '第二盏灯 (可点击旋下)', detail: '60 W · 点击模拟拧下/装回', partId: 'bulbB', position: [2.62, 1.95, 0.55] as [number, number, number], tone: 'accent' as const },
        badgeA,
        badgeB,
      ];

      return {
        group,
        partMap: { power: pwr.group, bulbA: bulbA.group, bulbB: bulbB.group },
        annotations,
        update(state, elapsed, _dt, opts) {
          const isParallel = state.topology === 'parallel';
          const instA = bool(state.bulbA, true);
          const instB = bool(state.bulbB, true);
          const brightA = num(state.brightA);
          const brightB = num(state.brightB);
          const flowA = num(state.flowA);
          const flowB = num(state.flowB);
          const flowTotal = num(state.flowTotal);
          const hp = opts?.highlightedPart;
          const hw = opts?.highlightedWire;
          const rm = opts?.reducedMotion;

          const vA = isParallel ? (instA ? 230 : 0) : instA && instB ? 115 : 0;
          const vB = isParallel ? (instB ? 230 : 0) : instA && instB ? 115 : 0;
          const iA = isParallel ? (instA ? '0.26 A' : '0 A') : instA && instB ? '0.13 A' : '0 A';
          const iB = isParallel ? (instB ? '0.26 A' : '0 A') : instA && instB ? '0.13 A' : '0 A';
          badgeA.label = instA ? `${vA} V · ${iA}` : '已旋下 · 断路';
          badgeB.label = instB ? `${vB} V · ${iB}` : '已旋下 · 断路';

          pwr.setEnergized(true, false, hp === 'power');
          bulbA.update({ brightness: brightA, installed: instA, highlighted: hp === 'bulbA' });
          bulbB.update({ brightness: brightB, installed: instB, highlighted: hp === 'bulbB' });

          sLive1.update({ connected: !isParallel, energized: true, flowSpeed: flowTotal, highlighted: hw === 'live', reducedMotion: rm, elapsed });
          sLive2.update({ connected: !isParallel, energized: true, flowSpeed: flowTotal, highlighted: hw === 'live', reducedMotion: rm, elapsed });
          sMid.update({ connected: !isParallel, energized: instA, flowSpeed: flowTotal, highlighted: hw === 'live', reducedMotion: rm, elapsed });
          sNeut1.update({ connected: !isParallel, energized: flowTotal > 0, flowSpeed: flowTotal, highlighted: hw === 'neutral', reducedMotion: rm, elapsed });
          sNeut2.update({ connected: !isParallel, energized: flowTotal > 0, flowSpeed: flowTotal, highlighted: hw === 'neutral', reducedMotion: rm, elapsed });

          pLiveMain.update({ connected: isParallel, energized: true, flowSpeed: flowTotal, highlighted: hw === 'live', reducedMotion: rm, elapsed });
          pLiveA.update({ connected: isParallel, energized: true, flowSpeed: flowA, highlighted: hw === 'live', reducedMotion: rm, elapsed });
          pLiveB.update({ connected: isParallel, energized: true, flowSpeed: flowB, highlighted: hw === 'live', reducedMotion: rm, elapsed });
          pNeutA.update({ connected: isParallel, energized: flowA > 0, flowSpeed: flowA, highlighted: hw === 'neutral', reducedMotion: rm, elapsed });
          pNeutB.update({ connected: isParallel, energized: flowB > 0, flowSpeed: flowB, highlighted: hw === 'neutral', reducedMotion: rm, elapsed });
          pNeutMain.update({ connected: isParallel, energized: flowTotal > 0, flowSpeed: flowTotal, highlighted: hw === 'neutral', reducedMotion: rm, elapsed });
        },
      };
    }

    /* 3. 给插头接线 */
    case 'wire-a-plug': {
      const group = new THREE.Group();

      const pwr = createPowerSupplyBox({ position: [-3.2, 0, 0.65], title: '230 V~', subtitle: '三芯进线源' });
      const plug = createThreePinPlug([-0.2, 0, -0.35]);
      const lamp = createIncandescentBulb({ position: [3.15, 0, -0.2], scale: 0.92, partId: 'lamp' });
      group.add(pwr.group, plug.group, lamp.group);

      const inL = createWireTube(routeBetween(pwr.terminals.live, plug.anchors.mainsInL, { liftY: 0.14, bendZ: 0.2 }), 'live', 0.048);
      const inN = createWireTube(routeBetween(plug.anchors.mainsInN, pwr.terminals.neutral, { liftY: 0.08, bendZ: 0.32 }), 'neutral', 0.048);
      const inE = createWireTube(routeBetween(pwr.terminals.earth, plug.anchors.mainsInE, { liftY: 0.1, bendZ: 0.1 }), 'earth', 0.044);

      const liveOk = createWireTube(
        [
          [plug.anchors.gripL.x, plug.anchors.gripL.y, plug.anchors.gripL.z],
          [plug.anchors.gripL.x + 0.35, plug.anchors.gripL.y + 0.04, plug.anchors.gripL.z - 0.12],
          [plug.anchors.pinL.x, plug.anchors.pinL.y, plug.anchors.pinL.z],
        ],
        'live',
        0.044,
        { clips: false },
      );
      const liveSwap = createWireTube(
        [
          [plug.anchors.gripL.x, plug.anchors.gripL.y, plug.anchors.gripL.z],
          [plug.anchors.gripL.x - 0.35, plug.anchors.gripL.y + 0.08, plug.anchors.gripL.z - 0.32],
          [plug.anchors.pinN.x, plug.anchors.pinN.y, plug.anchors.pinN.z],
        ],
        'live',
        0.044,
        { clips: false },
      );
      const neutOk = createWireTube(
        [
          [plug.anchors.gripN.x, plug.anchors.gripN.y, plug.anchors.gripN.z],
          [plug.anchors.gripN.x - 0.38, plug.anchors.gripN.y + 0.04, plug.anchors.gripN.z - 0.25],
          [plug.anchors.pinN.x, plug.anchors.pinN.y, plug.anchors.pinN.z],
        ],
        'neutral',
        0.044,
        { clips: false },
      );
      const neutSwap = createWireTube(
        [
          [plug.anchors.gripN.x, plug.anchors.gripN.y, plug.anchors.gripN.z],
          [plug.anchors.gripN.x + 0.45, plug.anchors.gripN.y + 0.04, plug.anchors.gripN.z - 0.18],
          [plug.anchors.pinL.x, plug.anchors.pinL.y, plug.anchors.pinL.z],
        ],
        'neutral',
        0.044,
        { clips: false },
      );
      const earthWire = createWireTube(
        [
          [plug.anchors.gripE.x, plug.anchors.gripE.y, plug.anchors.gripE.z],
          [plug.anchors.gripE.x, plug.anchors.gripE.y + 0.08, plug.anchors.gripE.z - 0.65],
          [plug.anchors.pinE.x, plug.anchors.pinE.y, plug.anchors.pinE.z],
        ],
        'earth',
        0.044,
        { clips: false },
      );

      const outLive = createWireTube(routeBetween(plug.anchors.outLive, lamp.inPos, { liftY: 0.14 }), 'live');
      const outNeut = createWireTube(routeBetween(lamp.outPos, plug.anchors.outNeutral, { liftY: 0.1, bendZ: 0.16 }), 'neutral');
      group.add(
        inL.group,
        inN.group,
        inE.group,
        liveOk.group,
        liveSwap.group,
        neutOk.group,
        neutSwap.group,
        earthWire.group,
        outLive.group,
        outNeut.group,
      );

      const plugBadge = {
        id: 'badge-plug',
        label: '13 A · 左零右火上接地',
        kind: 'badge' as const,
        partId: 'plug',
        position: [-0.2, 0.25, 0.92] as [number, number, number],
        tone: 'accent' as const,
      };

      return {
        group,
        supportsCutaway: true,
        partMap: { power: pwr.group, plug: plug.group, lamp: lamp.group },
        annotations: [
          { id: 'pwr', label: '230 V 三芯进线', partId: 'power', position: [-3.2, 1.25, 0.65], tone: 'accent' },
          { id: 'e', label: 'E 地线插脚 (最长)', partId: 'plug', position: [-0.2, 1.05, -1.03], offsetY: -44, tone: 'earth' },
          { id: 'n', label: 'N 零线 (左·蓝)', priority: 'secondary', position: [-0.94, 0.92, -0.27], offsetY: -44, tone: 'neutral' },
          { id: 'l', label: 'L 火线 + 13 A 保险管', partId: 'plug', position: [0.54, 0.92, 0.05], offsetY: -40, tone: 'live' },
          { id: 'load', label: '负载测试灯', partId: 'lamp', position: [3.15, 1.56, -0.2], tone: 'accent' },
          plugBadge,
        ],
        update(state, elapsed, _dt, opts) {
          const swapped = bool(state.swapped);
          const earthOk = bool(state.earthConnected);
          const fuseOk = bool(state.fuseInstalled);
          const flow = num(state.flowSpeed);

          plugBadge.label = swapped ? '⚠ 火零反接极性错误' : !fuseOk ? '13 A 保险管缺失' : earthOk ? '✓ 接线规范安全' : '⚠ 缺黄绿保护地线';
          pwr.setEnergized(true, swapped);
          plug.setFuseInstalled(fuseOk, false);
          lamp.update({ brightness: num(state.brightness), installed: true, highlighted: opts?.highlightedPart === 'lamp' });

          inL.update({ connected: true, energized: true, flowSpeed: flow, elapsed });
          inN.update({ connected: true, energized: flow > 0, flowSpeed: flow, elapsed });
          inE.update({ connected: earthOk, energized: earthOk, elapsed });

          liveOk.update({ connected: !swapped, energized: true, flowSpeed: flow, elapsed });
          liveSwap.update({ connected: swapped, energized: true, fault: true, flowSpeed: flow, elapsed });
          neutOk.update({ connected: !swapped, energized: flow > 0, flowSpeed: flow, elapsed });
          neutSwap.update({ connected: swapped, energized: flow > 0, fault: true, flowSpeed: flow, elapsed });
          earthWire.update({ connected: earthOk, energized: earthOk, flowSpeed: 0, elapsed });
          outLive.update({ connected: true, energized: fuseOk, fault: swapped, flowSpeed: flow, elapsed });
          outNeut.update({ connected: true, energized: flow > 0, flowSpeed: flow, elapsed });
        },
      };
    }

    /* 4. 插线板带得动吗？ */
    case 'lead-load': {
      const group = new THREE.Group();

      const pwr = createPowerSupplyBox({ position: [-3.0, 0, -0.35], title: '13 A 限流', subtitle: '230 V · 2990 W' });
      const stripGroup = new THREE.Group();
      stripGroup.position.set(1.05, 0, 1.15);
      stripGroup.add(createContactShadow(4.8, 1.2, 0.004));

      const strip = new THREE.Mesh(new THREE.BoxGeometry(4.75, 0.28, 1.12), createMatteABS(PALETTE.absWarmWhite));
      strip.position.y = 0.14;
      strip.castShadow = true;
      strip.receiveShadow = true;
      addInkEdges(strip, 24);
      stripGroup.add(strip);

      const entryCollar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.72), createMatteABS(PALETTE.absDark));
      entryCollar.position.set(-2.42, 0.16, 0);
      stripGroup.add(entryCollar);
      const stripInL = createTerminalPost(PALETTE.live, 0.72);
      stripInL.rotation.z = Math.PI / 2;
      stripInL.position.set(-2.48, 0.18, -0.2);
      const stripInN = createTerminalPost(PALETTE.neutral, 0.72);
      stripInN.rotation.z = Math.PI / 2;
      stripInN.position.set(-2.48, 0.18, 0.2);
      stripGroup.add(stripInL, stripInN);

      const masterMat = createMatteABS(PALETTE.faultRed, { emissive: PALETTE.faultRed, emissiveIntensity: 0.4 });
      const masterSw = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.44), masterMat);
      masterSw.position.set(-1.95, 0.32, 0);
      masterSw.rotation.z = 0.16;
      stripGroup.add(masterSw);

      const sockXOffsets = [-1.2, 0.3, 1.8];
      const sockTerminals = sockXOffsets.map((sx) => {
        const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 0.78), createMatteABS(PALETTE.absPanel));
        bezel.position.set(sx, 0.3, 0);
        stripGroup.add(bezel);
        const slotMat = createMatteABS(PALETTE.absDark);
        for (const [ox, oz] of [[0, 0.2], [-0.2, 0.06], [0.2, 0.06]]) {
          const sl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.06), slotMat);
          sl.position.set(sx + ox, 0.33, oz);
          stripGroup.add(sl);
        }
        const postL = createTerminalPost(PALETTE.live, 0.64);
        postL.position.set(sx - 0.2, 0.32, -0.22);
        const postN = createTerminalPost(PALETTE.neutral, 0.64);
        postN.position.set(sx + 0.2, 0.32, -0.22);
        stripGroup.add(postL, postN);
        return {
          live: new THREE.Vector3(1.05 + sx - 0.2, 0.46, 1.15 - 0.22),
          neutral: new THREE.Vector3(1.05 + sx + 0.2, 0.46, 1.15 - 0.22),
        };
      });
      group.add(pwr.group, stripGroup);

      const kettle = createApplianceBlock({ position: [-0.15, 0, -0.92], name: '电水壶', wattsText: '2000 W', color: 0xcbdcf0, terminalsSide: 'front', actionId: 'toggle:kettle', partId: 'kettle' });
      const heater = createApplianceBlock({ position: [1.35, 0, -0.92], name: '暖风机', wattsText: '2200 W', color: 0xf4dca8, terminalsSide: 'front', actionId: 'toggle:heater', partId: 'heater' });
      const toaster = createApplianceBlock({ position: [2.85, 0, -0.92], name: '烤面包机', wattsText: '1000 W', color: 0xf0cfd4, terminalsSide: 'front', actionId: 'toggle:toaster', partId: 'toaster' });
      group.add(kettle.group, heater.group, toaster.group);

      const stripEntryL = new THREE.Vector3(1.05 - 2.64, 0.18, 1.15 - 0.2);
      const stripEntryN = new THREE.Vector3(1.05 - 2.64, 0.18, 1.15 + 0.2);
      const mainCordL = createWireTube(routeBetween(pwr.terminals.live, stripEntryL, { liftY: 0.16 }), 'live', 0.068);
      const mainCordN = createWireTube(routeBetween(stripEntryN, pwr.terminals.neutral, { liftY: 0.1, bendZ: 0.22 }), 'neutral', 0.068);
      const w1L = createWireTube(routeBetween(sockTerminals[0].live, kettle.inPos, { liftY: 0.14 }), 'live', 0.045);
      const w1N = createWireTube(routeBetween(kettle.outPos, sockTerminals[0].neutral, { liftY: 0.09 }), 'neutral', 0.045);
      const w2L = createWireTube(routeBetween(sockTerminals[1].live, heater.inPos, { liftY: 0.14 }), 'live', 0.045);
      const w2N = createWireTube(routeBetween(heater.outPos, sockTerminals[1].neutral, { liftY: 0.09 }), 'neutral', 0.045);
      const w3L = createWireTube(routeBetween(sockTerminals[2].live, toaster.inPos, { liftY: 0.14 }), 'live', 0.045);
      const w3N = createWireTube(routeBetween(toaster.outPos, sockTerminals[2].neutral, { liftY: 0.09 }), 'neutral', 0.045);
      group.add(mainCordL.group, mainCordN.group, w1L.group, w1N.group, w2L.group, w2N.group, w3L.group, w3N.group);

      const loadBadge = {
        id: 'badge-strip',
        label: '8.7 A / 13 A',
        kind: 'badge' as const,
        partId: 'strip',
        position: [1.05, 0.52, 1.65] as [number, number, number],
        tone: 'accent' as const,
      };

      return {
        group,
        partMap: { power: pwr.group, strip: stripGroup, kettle: kettle.group, heater: heater.group, toaster: toaster.group },
        annotations: [
          { id: 'plug', label: '13 A 墙插主源', partId: 'power', position: [-3.0, 1.25, -0.35], tone: 'live' },
          { id: 'strip', label: '多孔插线板总电流汇聚', partId: 'strip', position: [1.05, 0.56, 1.15], tone: 'accent' },
          { id: 'k', label: '电水壶 2000 W', partId: 'kettle', position: [-0.15, 1.05, -0.92], tone: 'neutral' },
          { id: 'h', label: '暖风机 2200 W', partId: 'heater', position: [1.35, 1.05, -0.92], tone: 'live' },
          { id: 't', label: '烤面包机 1000 W', partId: 'toaster', position: [2.85, 1.05, -0.92], tone: 'accent' },
          loadBadge,
        ],
        update(state, elapsed) {
          const onK = bool(state.kettle);
          const onH = bool(state.heater);
          const onT = bool(state.toaster);
          const tripped = bool(state.tripped);
          const overheat = num(state.overheat);
          const flow = num(state.flowSpeed);

          const totalW = (onK ? 2000 : 0) + (onH ? 2200 : 0) + (onT ? 1000 : 0);
          loadBadge.label = tripped ? '⚡ 13 A 熔断保护!' : `${(totalW / 230).toFixed(1)} A · ${totalW} W`;
          pwr.setEnergized(!tripped, tripped || overheat > 0.7);
          masterMat.emissiveIntensity = tripped ? 0 : 0.45;
          kettle.setActive(onK && !tripped);
          heater.setActive(onH && !tripped);
          toaster.setActive(onT && !tripped);

          mainCordL.update({ connected: true, energized: !tripped, fault: tripped, overheat, flowSpeed: flow, elapsed });
          mainCordN.update({ connected: true, energized: !tripped && flow > 0, fault: tripped, overheat, flowSpeed: flow, elapsed });
          w1L.update({ connected: true, energized: onK && !tripped, flowSpeed: onK && !tripped ? 0.9 : 0, elapsed });
          w1N.update({ connected: true, energized: onK && !tripped, flowSpeed: onK && !tripped ? 0.9 : 0, elapsed });
          w2L.update({ connected: true, energized: onH && !tripped, flowSpeed: onH && !tripped ? 1.0 : 0, elapsed });
          w2N.update({ connected: true, energized: onH && !tripped, flowSpeed: onH && !tripped ? 1.0 : 0, elapsed });
          w3L.update({ connected: true, energized: onT && !tripped, flowSpeed: onT && !tripped ? 0.5 : 0, elapsed });
          w3N.update({ connected: true, energized: onT && !tripped, flowSpeed: onT && !tripped ? 0.5 : 0, elapsed });
        },
      };
    }

    /* 5. 追踪家庭电流 — 1:1 对标原型 00:10：街道电线杆 + 两室剖面小屋 + 吊灯/风扇/水壶 */
    case 'follow-power': {
      const house = createCutawayHouse();
      const powerBadge = {
        id: 'badge-house',
        label: '⚡ 0.26 A · 60 W',
        kind: 'badge' as const,
        partId: 'meter',
        position: [-2.15, 2.75, -1.32] as [number, number, number],
        tone: 'accent' as const,
      };

      return {
        group: house.group,
        cameraDir: [0.34, 0.42, 0.84],
        partMap: {
          power: house.parts.pole,
          board: house.parts.board,
          light: house.parts.meter,
          socket: house.parts.fan,
        },
        annotations: [
          { id: 'street', label: '街道架空进户线', partId: 'power', position: [-4.35, 3.95, -0.75], tone: 'live' },
          { id: 'meter', label: '总熔丝与电度表', partId: 'light', position: [-2.15, 2.35, -1.32], offsetY: -64, tone: 'accent' },
          { id: 'board', label: '户内配电箱 (点击空开)', partId: 'board', position: [-0.72, 2.15, -1.32], offsetY: -44, tone: 'accent' },
          { id: 'fan', label: '客厅风扇 (插座支路)', partId: 'socket', position: [-0.35, 1.55, 0.55], offsetY: 54, tone: 'neutral' },
          { id: 'kettle', label: '厨房电水壶 (1200 W)', partId: 'socket', position: [3.05, 1.75, -0.88], tone: 'live' },
          powerBadge,
        ],
        update(state, elapsed, dt) {
          const mainOn = bool(state.mainOn);
          const lightOn = bool(state.lightOn);
          const socketOn = bool(state.socketOn);
          const flowTotal = num(state.flowTotal);
          const flowLight = num(state.flowLight);
          const flowSocket = num(state.flowSocket);

          const totalW = mainOn ? (lightOn ? 60 : 0) + (socketOn ? 1200 : 0) : 0;
          powerBadge.label = `⚡ ${(totalW / 230).toFixed(2)} A · ${totalW} W`;

          house.update({ mainOn, lightOn, socketOn, flowTotal, flowLight, flowSocket, elapsed, dt });
        },
      };
    }

    /* 6. 给房间灯接线 */
    case 'room-light': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-2.65, 0, -0.65] });

      const roseGroup = new THREE.Group();
      roseGroup.position.set(0.15, 0, -0.75);
      roseGroup.add(createContactShadow(1.45, 1.45, 0.004));
      const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.22, 28), createMatteABS(PALETTE.absWarmWhite));
      rose.position.y = 0.11;
      rose.castShadow = true;
      rose.receiveShadow = true;
      roseGroup.add(rose);

      const roseLPost = createTerminalPost(PALETTE.live, 0.72);
      roseLPost.position.set(-0.34, 0.22, 0.12);
      const roseSwPost = createTerminalPost(PALETTE.control, 0.72);
      roseSwPost.position.set(0.34, 0.22, 0.12);
      const roseNPost = createTerminalPost(PALETTE.neutral, 0.72);
      roseNPost.position.set(0, 0.22, -0.34);
      roseGroup.add(roseLPost, roseSwPost, roseNPost);
      group.add(pwr.group, roseGroup);

      const roseL = new THREE.Vector3(0.15 - 0.34, 0.36, -0.75 + 0.12);
      const roseSw = new THREE.Vector3(0.15 + 0.34, 0.36, -0.75 + 0.12);
      const roseN = new THREE.Vector3(0.15, 0.36, -0.75 - 0.34);

      const sw = createWallSwitch({ position: [0.15, 0, 1.32], actionId: 'toggle:wallSwitch', label: '点击墙壁开关', partId: 'switch' });
      const lamp = createIncandescentBulb({ position: [2.55, 0, -0.45], scale: 0.94, partId: 'lamp' });
      group.add(sw.group, lamp.group);

      const feedL = createWireTube(routeBetween(pwr.terminals.live, roseL, { liftY: 0.14 }), 'live');
      const dropDown = createWireTube(routeBetween(roseL, sw.inPos, { liftY: 0.14, bendX: -0.22 }), 'live');
      const switchReturn = createWireTube(routeBetween(sw.outPos, roseSw, { liftY: 0.14, bendX: 0.22 }), 'control');
      const roseToLamp = createWireTube(routeBetween(roseSw, lamp.inPos, { liftY: 0.14 }), 'control');
      const lampNeutral1 = createWireTube(
        [
          [lamp.outPos.x, lamp.outPos.y, lamp.outPos.z],
          [1.62, 0.14, -1.55],
          [roseN.x, roseN.y, roseN.z],
        ],
        'neutral',
      );
      const lampNeutral2 = createWireTube(
        [
          [roseN.x, roseN.y, roseN.z],
          [-0.95, 0.14, -1.55],
          [-1.32, 0.32, -1.05],
          [pwr.terminals.neutral.x, pwr.terminals.neutral.y, pwr.terminals.neutral.z],
        ],
        'neutral',
      );
      group.add(feedL.group, dropDown.group, switchReturn.group, roseToLamp.group, lampNeutral1.group, lampNeutral2.group);

      return {
        group,
        partMap: { power: pwr.group, rose: roseGroup, switch: sw.group, lamp: lamp.group },
        annotations: [
          { id: 'rose', label: '吸顶灯接线盒 (L/控制/N)', partId: 'rose', position: [0.15, 0.72, -0.75], tone: 'accent' },
          { id: 'drop', label: '常带电火线下墙', priority: 'secondary', position: [-0.55, 0.56, 0.38], tone: 'live' },
          { id: 'ret', label: '受控开关回线', priority: 'secondary', position: [0.95, 0.56, 0.38], tone: 'live' },
          { id: 'sw', label: '墙壁开关', partId: 'switch', position: [0.15, 0.96, 1.32], tone: 'accent' },
          { id: 'lamp', label: '房间吸顶灯', partId: 'lamp', position: [2.55, 1.68, -0.45], tone: 'accent' },
        ],
        update(state, elapsed) {
          const closed = bool(state.wallSwitch);
          const flow = num(state.flowSpeed);
          const wired = bool(state.switchDropWired);

          pwr.setEnergized(true);
          sw.setClosed(closed);
          lamp.update({ brightness: num(state.brightness), installed: true });

          feedL.update({ connected: true, energized: true, flowSpeed: flow, elapsed });
          dropDown.update({ connected: wired, energized: wired, flowSpeed: flow, elapsed });
          switchReturn.update({ connected: wired, energized: wired && closed, flowSpeed: flow, elapsed });
          roseToLamp.update({ connected: true, energized: wired && closed, flowSpeed: flow, elapsed });
          lampNeutral1.update({ connected: true, energized: flow > 0, flowSpeed: flow, elapsed });
          lampNeutral2.update({ connected: true, energized: flow > 0, flowSpeed: flow, elapsed });
        },
      };
    }

    /* 7. 扩展一个插座 */
    case 'add-socket': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-3.0, 0, -0.95] });

      const makeSocketBox = (x: number, z = -1.05) => {
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        g.add(createContactShadow(1.4, 0.72, 0.004));
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.86, 0.62), createMatteABS(PALETTE.absWarmWhite));
        box.position.y = 0.43;
        box.castShadow = true;
        box.receiveShadow = true;
        addInkEdges(box, 24);
        g.add(box);
        const slotMat = createMatteABS(PALETTE.absDark);
        for (const [sx, sy] of [[0, 0.68], [-0.24, 0.5], [0.24, 0.5]]) {
          const slot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.04), slotMat);
          slot.position.set(sx, sy, 0.31);
          g.add(slot);
        }
        const makeSide = (side: -1 | 1, y: number, color: number) => {
          const p = createTerminalPost(color, 0.62);
          p.rotation.z = side === -1 ? Math.PI / 2 : -Math.PI / 2;
          p.position.set(side * 0.65, y, 0);
          g.add(p);
          return new THREE.Vector3(x + side * 0.79, y, z);
        };
        const fL = createTerminalPost(PALETTE.live, 0.62);
        fL.rotation.x = Math.PI / 2;
        fL.position.set(-0.22, 0.24, 0.31);
        const fN = createTerminalPost(PALETTE.neutral, 0.62);
        fN.rotation.x = Math.PI / 2;
        fN.position.set(0.22, 0.24, 0.31);
        g.add(fL, fN);

        return {
          group: g,
          inL: makeSide(-1, 0.64, PALETTE.live),
          inN: makeSide(-1, 0.42, PALETTE.neutral),
          inE: makeSide(-1, 0.2, PALETTE.earth),
          outL: makeSide(1, 0.64, PALETTE.live),
          outN: makeSide(1, 0.42, PALETTE.neutral),
          outE: makeSide(1, 0.2, PALETTE.earth),
          plugL: new THREE.Vector3(x - 0.22, 0.24, z + 0.45),
          plugN: new THREE.Vector3(x + 0.22, 0.24, z + 0.45),
        };
      };
      const sock1 = makeSocketBox(-0.4, -1.05);
      const sock2 = makeSocketBox(2.25, -1.05);
      const app1 = createApplianceBlock({ position: [-0.4, 0, 1.32], name: '原有插座电器', wattsText: '600 W', color: 0xcbdcf0, terminalsSide: 'back', actionId: 'toggle:load1' });
      const app2 = createApplianceBlock({ position: [2.25, 0, 1.32], name: '新扩展插座电器', wattsText: '1000 W', color: 0xf4dca8, terminalsSide: 'back', actionId: 'toggle:load2' });
      group.add(pwr.group, sock1.group, sock2.group, app1.group, app2.group);

      const l1 = createWireTube(routeBetween(pwr.terminals.live, sock1.inL, { liftY: 0.12 }), 'live');
      const n1 = createWireTube(routeBetween(sock1.inN, pwr.terminals.neutral, { liftY: 0.08 }), 'neutral');
      const e1 = createWireTube(routeBetween(pwr.terminals.earth, sock1.inE, { liftY: 0.05 }), 'earth');
      const spurL = createWireTube(routeBetween(sock1.outL, sock2.inL, { liftY: 0.12 }), 'live');
      const spurN = createWireTube(routeBetween(sock1.outN, sock2.inN, { liftY: 0.08 }), 'neutral');
      const spurE = createWireTube(routeBetween(sock1.outE, sock2.inE, { liftY: 0.05 }), 'earth');
      const c1L = createWireTube(routeBetween(sock1.plugL, app1.inPos, { liftY: 0.12 }), 'live', 0.044);
      const c1N = createWireTube(routeBetween(app1.outPos, sock1.plugN, { liftY: 0.08 }), 'neutral', 0.044);
      const c2L = createWireTube(routeBetween(sock2.plugL, app2.inPos, { liftY: 0.12 }), 'live', 0.044);
      const c2N = createWireTube(routeBetween(app2.outPos, sock2.plugN, { liftY: 0.08 }), 'neutral', 0.044);
      group.add(l1.group, n1.group, e1.group, spurL.group, spurN.group, spurE.group, c1L.group, c1N.group, c2L.group, c2N.group);

      return {
        group,
        partMap: { power: pwr.group, sock1: sock1.group, sock2: sock2.group },
        annotations: [
          { id: 's1', label: '原有墙插', partId: 'sock1', position: [-0.4, 1.12, -1.05], tone: 'accent' },
          { id: 's2', label: '并接新插座 (L-L/N-N/E-E)', partId: 'sock2', position: [2.25, 1.12, -1.05], tone: 'live' },
          { id: 'pe', label: '连续地线 (PE)', priority: 'secondary', position: [0.92, 0.56, -0.78], tone: 'earth' },
        ],
        update(state, elapsed) {
          const spurOn = bool(state.spurWired);
          const earthOk = bool(state.earthWired);
          const flow1 = num(state.flow1);
          const flow2 = num(state.flow2);
          const reversed = bool(state.reversed);
          const load1On = bool(state.load1);
          const load2On = bool(state.load2) && spurOn;

          pwr.setEnergized(true, reversed);
          app1.setActive(load1On);
          app2.setActive(load2On, { fault: reversed });

          l1.update({ connected: true, energized: true, flowSpeed: flow1 + flow2, elapsed });
          n1.update({ connected: true, energized: flow1 + flow2 > 0, flowSpeed: flow1 + flow2, elapsed });
          e1.update({ connected: true, energized: true, elapsed });
          spurL.update({ connected: spurOn, energized: spurOn, fault: reversed, flowSpeed: flow2, elapsed });
          spurN.update({ connected: spurOn, energized: flow2 > 0, fault: reversed, flowSpeed: flow2, elapsed });
          spurE.update({ connected: spurOn && earthOk, energized: earthOk, elapsed });
          c1L.update({ connected: true, energized: load1On, flowSpeed: flow1, elapsed });
          c1N.update({ connected: true, energized: load1On, flowSpeed: flow1, elapsed });
          c2L.update({ connected: spurOn, energized: load2On, fault: reversed, flowSpeed: flow2, elapsed });
          c2N.update({ connected: spurOn, energized: load2On, fault: reversed, flowSpeed: flow2, elapsed });
        },
      };
    }

    /* 8. 看懂电度表 */
    case 'read-meter': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-3.1, 0, -0.35] });
      const meter = createEnergyMeter([-0.3, 0, -0.55]);
      const kettle = createApplianceBlock({ position: [2.75, 0, -0.85], name: '电水壶', wattsText: '2000 W', color: 0xf4dca8, actionId: 'toggle:kettle' });
      const lamp = createIncandescentBulb({ position: [1.65, 0, 1.28], actionId: 'toggle:lamp', scale: 0.86 });
      group.add(pwr.group, meter.group, kettle.group, lamp.group);

      const inL = createWireTube(routeBetween(pwr.terminals.live, meter.inL, { liftY: 0.14 }), 'live');
      const inN = createWireTube(routeBetween(meter.inN, pwr.terminals.neutral, { liftY: 0.1 }), 'neutral');
      const outL = createWireTube(routeBetween(meter.outL, kettle.inPos, { liftY: 0.14 }), 'live');
      const outLampL = createWireTube(routeBetween(meter.outL, lamp.inPos, { liftY: 0.16, bendZ: 0.25 }), 'live');
      const kettleN = createWireTube(routeBetween(kettle.outPos, meter.outN, { liftY: 0.08 }), 'neutral');
      const outN = createWireTube(
        [
          [lamp.outPos.x, lamp.outPos.y, lamp.outPos.z],
          [0.55, 0.2, 1.25],
          [meter.outN.x, meter.outN.y, meter.outN.z],
        ],
        'neutral',
      );
      group.add(inL.group, inN.group, outL.group, outLampL.group, outN.group, kettleN.group);

      const kwhBadge = {
        id: 'badge-kwh',
        label: '0.000 kWh · 60 W',
        kind: 'badge' as const,
        partId: 'meter',
        position: [-0.3, 2.38, -0.2] as [number, number, number],
        tone: 'accent' as const,
      };

      return {
        group,
        partMap: { power: pwr.group, meter: meter.group, kettle: kettle.group, lamp: lamp.group },
        annotations: [
          { id: 'meter', label: '旋转铝盘电度表', partId: 'meter', position: [-0.3, 2.68, -0.55], tone: 'accent' },
          { id: 'k', label: '电水壶 2000 W (快转)', partId: 'kettle', position: [2.75, 1.12, -0.85], tone: 'live' },
          { id: 'l', label: '台灯 60 W (慢转)', partId: 'lamp', position: [1.65, 1.65, 1.28], tone: 'neutral' },
          kwhBadge,
        ],
        update(state, elapsed, dt) {
          const kwh = num(state.kwh);
          const powerW = num(state.powerW);
          const flow = num(state.flowSpeed);
          const kOn = bool(state.kettle);
          const lOn = bool(state.lamp);
          kwhBadge.label = `${kwh.toFixed(3)} kWh · ${Math.round(powerW)} W`;
          pwr.setEnergized(true);
          meter.update(kwh, powerW, dt);
          kettle.setActive(kOn);
          lamp.update({ brightness: lOn ? 1 : 0, installed: true });
          inL.update({ connected: true, energized: true, flowSpeed: flow, elapsed });
          inN.update({ connected: true, energized: flow > 0, flowSpeed: flow, elapsed });
          outL.update({ connected: true, energized: true, flowSpeed: kOn ? 1.4 : 0, elapsed });
          kettleN.update({ connected: true, energized: kOn, flowSpeed: kOn ? 1.4 : 0, elapsed });
          outLampL.update({ connected: true, energized: true, flowSpeed: lOn ? 0.45 : 0, elapsed });
          outN.update({ connected: true, energized: lOn, flowSpeed: lOn ? 0.45 : 0, elapsed });
        },
      };
    }

    /* 9. 配电箱内部结构 — 1:1 对标原型 frame_008：真实金属开门配电箱内部特写 */
    case 'board-tour': {
      const db = createOpenDistributionBoard({
        circuits: [
          { id: 'main', label: '总开关', rating: '63A', kind: 'main', actionId: 'toggle:mainSw' },
          { id: 'rcd', label: '漏保', rating: '30mA', kind: 'rcd', actionId: 'toggle:rcdSw' },
          { id: 'b20', label: '厨房', rating: 'B20', kind: 'mcb', actionId: 'toggle:kitchenMcb' },
          { id: 'b16', label: '插座', rating: 'B16', kind: 'mcb', actionId: 'toggle:socketMcb' },
          { id: 'b6', label: '照明', rating: 'B6', kind: 'mcb', actionId: 'toggle:lightMcb' },
        ],
      });

      const dbBadge = {
        id: 'badge-db',
        label: '⚡ 3.7 A · 860 W',
        kind: 'badge' as const,
        position: [0.35, 3.45, 0.35] as [number, number, number],
        tone: 'accent' as const,
      };

      return {
        group: db.group,
        cameraDir: [0.22, 0.24, 0.94],
        partMap: { board: db.group },
        annotations: [
          { id: 'main', label: '总隔离开关 (63 A)', position: [-1.44, 2.7, 0.5], offsetY: -46, tone: 'live' },
          { id: 'rcd', label: '漏电保护器 (30 mA)', position: [-0.72, 2.7, 0.5], offsetY: -78, tone: 'accent' },
          { id: 'mcbs', label: '分路空气开关 (点击拨柄)', position: [0.85, 2.7, 0.5], offsetY: -46, tone: 'live' },
          { id: 'nbar', label: '零线汇总排 (N-BAR)', position: [-0.95, 0.62, 0.55], offsetY: 54, tone: 'neutral' },
          { id: 'pebar', label: '保护接地排 (PE-BAR)', position: [1.05, 0.62, 0.55], offsetY: 54, tone: 'earth' },
          dbBadge,
        ],
        update(state, elapsed) {
          const mainSw = bool(state.mainSw);
          const rcdSw = bool(state.rcdSw);
          const lOn = bool(state.lightMcb);
          const sOn = bool(state.socketMcb);
          const kOn = bool(state.kitchenMcb);
          const alive = mainSw && rcdSw;
          const totalW = alive ? (lOn ? 60 : 0) + (sOn ? 800 : 0) + (kOn ? 2400 : 0) : 0;
          dbBadge.label = `⚡ ${(totalW / 230).toFixed(1)} A · ${totalW >= 1000 ? `${(totalW / 1000).toFixed(1)} kW` : `${totalW} W`}`;
          db.update({
            states: { main: mainSw, rcd: rcdSw, b6: lOn, b16: sOn, b20: kOn },
            branchFlows: {
              b6: alive && lOn ? 0.5 : 0,
              b16: alive && sOn ? 0.95 : 0,
              b20: alive && kOn ? 1.45 : 0,
            },
            totalFlow: num(state.flowSpeed),
            elapsed,
          });
        },
      };
    }

    /* 10. 电路会出什么故障 */
    case 'faults': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-3.35, 0, -0.55] });
      const mcb = createCutawayMCB({ position: [-1.0, 0, -0.82], actionId: 'action:reset' });
      const rcd = createCutawayRCD({ position: [1.45, 0, -0.82], tripActionId: 'action:reset' });
      const app = createApplianceBlock({ position: [3.2, 0, 1.08], name: '金属外壳家电', wattsText: '1200 W', color: 0xdce2e8, showEarth: true });
      const earth = createEarthRod([0.35, 0, 1.55]);
      group.add(pwr.group, mcb.group, rcd.group, app.group, earth.group);

      const wLive1 = createWireTube(routeBetween(pwr.terminals.live, mcb.inPos, { liftY: 0.14 }), 'live');
      const wLive2 = createWireTube(routeBetween(mcb.outPos, rcd.inL, { liftY: 0.12 }), 'live');
      const wLive3 = createWireTube(routeBetween(rcd.outL, app.inPos, { liftY: 0.16 }), 'live');
      const wNeut1 = createWireTube(routeBetween(app.outPos, rcd.outN, { liftY: 0.1 }), 'neutral');
      const wNeut2 = createWireTube(
        [
          [rcd.inN.x, rcd.inN.y, rcd.inN.z],
          [0.05, 0.2, 0.38],
          [-1.75, 0.2, 0.38],
          [pwr.terminals.neutral.x, pwr.terminals.neutral.y, pwr.terminals.neutral.z],
        ],
        'neutral',
      );
      const wEarth = createWireTube(routeBetween(app.earthPos, earth.topPos, { liftY: 0.14 }), 'earth');
      group.add(wLive1.group, wLive2.group, wLive3.group, wNeut1.group, wNeut2.group, wEarth.group);

      return {
        group,
        partMap: { mcb: mcb.group, rcd: rcd.group, app: app.group, earth: earth.group },
        annotations: [
          { id: 'mcb', label: '空开 MCB (防过载/短路)', partId: 'mcb', position: [-1.0, 2.38, -0.82], tone: 'live' },
          { id: 'rcd', label: '漏保 RCD (防 30 mA 漏电)', partId: 'rcd', position: [1.45, 2.22, -0.82], tone: 'neutral' },
          { id: 'app', label: '测试家电负荷', partId: 'app', position: [3.2, 1.15, 1.08], tone: 'accent' },
          { id: 'e', label: '接地泄流通道', partId: 'earth', position: [0.35, 1.32, 1.55], tone: 'earth' },
        ],
        update(state, elapsed) {
          const mcbTripped = bool(state.mcbTripped);
          const rcdTripped = bool(state.rcdTripped);
          const faultMode = String(state.faultMode ?? 'normal');
          const flow = num(state.flowSpeed);
          const afterMcb = !mcbTripped;
          const afterRcd = !mcbTripped && !rcdTripped;
          const isShort = faultMode === 'short';
          const ov = faultMode === 'overload' ? 0.85 : 0;

          pwr.setEnergized(true, mcbTripped || rcdTripped);
          mcb.update({ tripped: mcbTripped, heat: faultMode === 'overload' ? 0.95 : 0.05, magneticPulse: isShort });
          rcd.update({ tripped: rcdTripped, imbalanceMa: faultMode === 'leakage' ? 45 : 0 });
          app.setActive(afterRcd, { fault: faultMode === 'leakage' || isShort });
          wLive1.update({ connected: true, energized: true, fault: isShort, overheat: ov, flowSpeed: flow, elapsed });
          wLive2.update({ connected: true, energized: afterMcb, fault: isShort, overheat: ov, flowSpeed: flow, elapsed });
          wLive3.update({ connected: true, energized: afterRcd, fault: isShort, overheat: ov, flowSpeed: flow, elapsed });
          wNeut1.update({ connected: true, energized: afterRcd && flow > 0, flowSpeed: flow, elapsed });
          wNeut2.update({ connected: true, energized: afterRcd && flow > 0, flowSpeed: flow, elapsed });
          wEarth.update({ connected: true, energized: faultMode === 'leakage', fault: faultMode === 'leakage', flowSpeed: faultMode === 'leakage' && !rcdTripped ? 1.2 : 0, elapsed });
        },
      };
    }

    /* 11. 保险丝的原理 */
    case 'fuse': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-2.75, 0, -0.45] });
      const fuse = createCutawayFuse([0.1, 0, -0.45]);
      const lamp = createIncandescentBulb({ position: [2.65, 0, 0.25], scale: 0.92 });
      group.add(pwr.group, fuse.group, lamp.group);

      const w1 = createWireTube(routeBetween(pwr.terminals.live, fuse.inPos, { liftY: 0.14 }), 'live');
      const w2 = createWireTube(routeBetween(fuse.outPos, lamp.inPos, { liftY: 0.14 }), 'live');
      const wN = createWireTube(routeOrtho(lamp.outPos, pwr.terminals.neutral, { floorY: 0.08, trackZ: 1.48 }), 'neutral', 0.056, { clips: true });
      group.add(w1.group, w2.group, wN.group);

      const fuseBadge = {
        id: 'badge-fuse',
        label: '10 A 熔断丝',
        kind: 'badge' as const,
        partId: 'fuse',
        position: [0.1, 1.02, -0.45] as [number, number, number],
        tone: 'live' as const,
      };

      return {
        group,
        supportsCutaway: true,
        partMap: { fuse: fuse.group, lamp: lamp.group },
        annotations: [
          { id: 'fuse', label: '透明玻璃保险丝', partId: 'fuse', position: [0.1, 1.38, -0.45], tone: 'live' },
          { id: 'load', label: '可调电流负载', partId: 'lamp', position: [2.65, 1.68, 0.25], tone: 'accent' },
          fuseBadge,
        ],
        update(state, elapsed) {
          const heat = num(state.heat);
          const blown = bool(state.blown);
          const flow = num(state.flowSpeed);
          fuseBadge.label = blown ? '⚡ 已物理熔断' : heat > 0.5 ? '🔥 过流发红升温!' : '10 A 安全导通';
          pwr.setEnergized(true, blown);
          fuse.update(heat, blown);
          lamp.update({ brightness: blown ? 0 : num(state.brightness), installed: true, overheated: heat > 0.6 });
          w1.update({ connected: true, energized: true, overheat: blown ? 0 : heat, flowSpeed: flow, elapsed });
          w2.update({ connected: true, energized: !blown, overheat: blown ? 0 : heat, flowSpeed: flow, elapsed });
          wN.update({ connected: true, energized: flow > 0, flowSpeed: flow, elapsed });
        },
      };
    }

    /* 12. 空气开关如何跳闸 */
    case 'trip-switch': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-2.85, 0, -0.3] });
      const mcb = createCutawayMCB({ position: [0, 0, -0.45], actionId: 'action:resetMcb' });
      const load = createApplianceBlock({ position: [2.65, 0, 0.32], name: 'B16 支路负荷', wattsText: '可调电流', color: 0xf4dca8 });
      group.add(pwr.group, mcb.group, load.group);

      const w1 = createWireTube(routeBetween(pwr.terminals.live, mcb.inPos, { liftY: 0.14 }), 'live');
      const w2 = createWireTube(routeBetween(mcb.outPos, load.inPos, { liftY: 0.14 }), 'live');
      const wN = createWireTube(routeOrtho(load.outPos, pwr.terminals.neutral, { floorY: 0.08, trackZ: 1.48 }), 'neutral', 0.056, { clips: true });
      group.add(w1.group, w2.group, wN.group);

      return {
        group,
        supportsCutaway: true,
        partMap: { mcb: mcb.group, load: load.group },
        annotations: [
          { id: 'therm', label: '热双金属片 (过载慢弯)', partId: 'mcb', position: [-0.46, 1.25, -0.35], tone: 'live' },
          { id: 'mag', label: '电磁脱扣线圈 (短路瞬跳)', partId: 'mcb', position: [0.46, 1.12, -0.35], tone: 'danger' },
          { id: 'lever', label: '空开拨柄 (点击复位)', partId: 'mcb', position: [0, 2.22, -0.05], tone: 'neutral' },
        ],
        update(state, elapsed) {
          const tripped = bool(state.tripped);
          const heat = num(state.heat);
          const mag = bool(state.magneticPulse);
          const flow = num(state.flowSpeed);
          pwr.setEnergized(true, tripped);
          mcb.update({ tripped, heat, magneticPulse: mag });
          load.setActive(!tripped && flow > 0, { fault: mag });
          w1.update({ connected: true, energized: true, fault: mag, overheat: heat, flowSpeed: flow, elapsed });
          w2.update({ connected: true, energized: !tripped, fault: mag, overheat: heat, flowSpeed: flow, elapsed });
          wN.update({ connected: true, energized: flow > 0, flowSpeed: flow, elapsed });
        },
      };
    }

    /* 13. 漏电保护器 (RCD) */
    case 'rcd': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-3.1, 0, -0.35] });
      const rcd = createCutawayRCD({ position: [-0.15, 0, -0.45], tripActionId: 'action:resetRcd', testActionId: 'action:pressTest' });
      const app = createApplianceBlock({ position: [2.75, 0, -0.35], name: '浴室热水器', wattsText: '1800 W', color: 0xcbdcf0, showEarth: true });
      const earth = createEarthRod([2.5, 0, 1.52]);
      group.add(pwr.group, rcd.group, app.group, earth.group);

      const wL1 = createWireTube(routeBetween(pwr.terminals.live, rcd.inL, { liftY: 0.14 }), 'live');
      const wL2 = createWireTube(routeBetween(rcd.outL, app.inPos, { liftY: 0.14 }), 'live');
      const wN1 = createWireTube(routeBetween(app.outPos, rcd.outN, { liftY: 0.08 }), 'neutral');
      const wN2 = createWireTube(routeBetween(rcd.inN, pwr.terminals.neutral, { liftY: 0.08 }), 'neutral');
      const wLeak = createWireTube(routeBetween(app.earthPos, earth.topPos, { liftY: 0.14 }), 'earth');
      group.add(wL1.group, wL2.group, wN1.group, wN2.group, wLeak.group);

      const rcdBadge = {
        id: 'badge-rcd',
        label: 'ΔI = 0 mA · 平衡',
        kind: 'badge' as const,
        partId: 'rcd',
        position: [-0.15, 2.25, -0.2] as [number, number, number],
        tone: 'accent' as const,
      };

      return {
        group,
        supportsCutaway: true,
        partMap: { rcd: rcd.group, app: app.group, earth: earth.group },
        annotations: [
          { id: 'toroid', label: '零序互感磁环 (火/零同穿)', partId: 'rcd', position: [-0.15, 2.55, -0.45], tone: 'accent' },
          { id: 'test', label: '测试按钮 T (可点击)', partId: 'rcd', position: [-0.78, 1.85, 0.15], tone: 'live' },
          { id: 'leak', label: '对地漏电支路', partId: 'earth', position: [2.5, 1.32, 1.52], tone: 'danger' },
          rcdBadge,
        ],
        update(state, elapsed) {
          const tripped = bool(state.tripped);
          const leakMa = num(state.leakMa);
          const flowL = num(state.flowL);
          const flowN = num(state.flowN);

          rcdBadge.label = tripped ? '⚡ RCD 30 mA 跳闸' : `ΔI = ${Math.round(leakMa)} mA`;
          pwr.setEnergized(true, tripped);
          rcd.update({ tripped, imbalanceMa: leakMa });
          app.setActive(!tripped, { fault: leakMa >= 30 && !tripped });
          wL1.update({ connected: true, energized: true, flowSpeed: flowL, elapsed });
          wL2.update({ connected: true, energized: !tripped, flowSpeed: flowL, elapsed });
          wN1.update({ connected: true, energized: !tripped && flowN > 0, flowSpeed: flowN, elapsed });
          wN2.update({ connected: true, energized: !tripped && flowN > 0, flowSpeed: flowN, elapsed });
          wLeak.update({ connected: leakMa > 0, energized: !tripped && leakMa > 0, fault: leakMa >= 15, flowSpeed: !tripped && leakMa > 0 ? 0.9 : 0, elapsed });
        },
      };
    }

    /* 14. 保护接地 */
    case 'earthing': {
      const group = new THREE.Group();
      const pwr = createPowerSupplyBox({ position: [-3.05, 0, -0.5] });
      const mcb = createCutawayMCB({ position: [-0.65, 0, -0.75], actionId: 'action:reset' });
      const washer = createApplianceBlock({ position: [2.25, 0, -0.35], name: '金属外壳洗衣机', wattsText: '1500 W', color: 0xdce2e8, size: [1.5, 1.25, 1.25], showEarth: true });
      const earth = createEarthRod([2.15, 0, 1.55]);
      group.add(pwr.group, mcb.group, washer.group, earth.group);

      const wL1 = createWireTube(routeBetween(pwr.terminals.live, mcb.inPos, { liftY: 0.14 }), 'live');
      const wL2 = createWireTube(routeBetween(mcb.outPos, washer.inPos, { liftY: 0.14 }), 'live');
      const wN = createWireTube([
        [washer.outPos.x, washer.outPos.y, washer.outPos.z],
        [-0.4, 0.22, 0.48],
        [pwr.terminals.neutral.x, pwr.terminals.neutral.y, pwr.terminals.neutral.z],
      ], 'neutral');
      const wPE = createWireTube(routeBetween(washer.earthPos, earth.topPos, { liftY: 0.14 }), 'earth');
      const wReturnEarth = createWireTube(
        routeOrtho([earth.topPos.x, earth.topPos.y - 0.12, earth.topPos.z], pwr.terminals.earth, { floorY: 0.08, trackZ: 1.65 }),
        'earth',
        0.048,
        { clips: true },
      );
      group.add(wL1.group, wL2.group, wN.group, wPE.group, wReturnEarth.group);

      return {
        group,
        partMap: { mcb: mcb.group, washer: washer.group, earth: earth.group },
        annotations: [
          { id: 'mcb', label: '保护空开 (故障瞬断)', partId: 'mcb', position: [-0.65, 2.38, -0.75], tone: 'live' },
          { id: 'case', label: '金属外壳', partId: 'washer', position: [2.25, 1.52, -0.35], tone: 'danger' },
          { id: 'rod', label: '铜接地棒 (低阻泄流)', partId: 'earth', position: [2.15, 1.32, 1.55], tone: 'earth' },
        ],
        update(state, elapsed) {
          const tripped = bool(state.tripped);
          const fault = bool(state.chassisFault);
          const earthed = bool(state.earthConnected);
          const flow = num(state.flowSpeed);

          pwr.setEnergized(true, tripped || (fault && !earthed));
          mcb.update({ tripped, heat: 0.1, magneticPulse: fault && earthed });
          washer.setActive(!tripped, { fault: fault && !tripped });
          wL1.update({ connected: true, energized: true, fault: fault && !tripped, flowSpeed: flow, elapsed });
          wL2.update({ connected: true, energized: !tripped, fault: fault && !tripped, flowSpeed: flow, elapsed });
          wN.update({ connected: true, energized: !tripped && flow > 0, flowSpeed: flow, elapsed });
          wPE.update({ connected: earthed, energized: earthed, fault: fault && earthed && !tripped, flowSpeed: fault && earthed && !tripped ? 2.0 : 0, elapsed });
          wReturnEarth.update({ connected: earthed, energized: earthed, elapsed });
        },
      };
    }

    /* 15. 为什么老是跳闸？ — 同样使用真实开门金属配电箱，逐路拉闸排查故障支路 */
    case 'trip-hunt': {
      const db = createOpenDistributionBoard({
        circuits: [
          { id: 'rcd', label: '总漏保', rating: '30mA', kind: 'rcd', actionId: 'action:tryResetRcd' },
          { id: 'c1', label: '照明', rating: 'B6', kind: 'mcb', actionId: 'toggle:c1' },
          { id: 'c2', label: '客厅', rating: 'B16', kind: 'mcb', actionId: 'toggle:c2' },
          { id: 'c3', label: '厨房', rating: 'B16', kind: 'mcb', actionId: 'toggle:c3' },
          { id: 'c4', label: '浴室', rating: 'B20', kind: 'mcb', actionId: 'toggle:c4' },
        ],
      });

      const statusBadge = {
        id: 'badge-hunt',
        label: '⚡ 总漏保跳闸 · 待逐路排查',
        kind: 'badge' as const,
        position: [0.35, 3.45, 0.35] as [number, number, number],
        tone: 'danger' as const,
      };

      return {
        group: db.group,
        cameraDir: [0.22, 0.24, 0.94],
        partMap: { board: db.group },
        annotations: [
          { id: 'rcd', label: '总漏保 RCD (点击试推)', position: [-1.44, 2.7, 0.5], offsetY: -46, tone: 'danger' },
          { id: 'c3', label: '厨房支路 (排查重点)', position: [0.72, 2.7, 0.5], offsetY: -46, tone: 'live' },
          { id: 'nbar', label: '零线汇总排 (N-BAR)', position: [-0.95, 0.62, 0.55], offsetY: 54, tone: 'neutral' },
          { id: 'pebar', label: '保护接地排 (PE-BAR)', position: [1.05, 0.62, 0.55], offsetY: 54, tone: 'earth' },
          statusBadge,
        ],
        update(state, elapsed) {
          const rcdOn = bool(state.rcdOn);
          const c1 = bool(state.c1);
          const c2 = bool(state.c2);
          const c3 = bool(state.c3);
          const c4 = bool(state.c4);
          const faultId = String(state.faultCircuit ?? 'c3');
          const anyFlow = rcdOn && (c1 || c2 || c4);

          statusBadge.label = !rcdOn
            ? '⚡ 总漏保脱扣 · 请先全部拉闸'
            : !c3 && c1 && c2 && c4
              ? '✓ 已隔离故障厨房支路 · 恢复供电'
              : '✓ 总漏保已合闸 · 逐路试推中';

          db.update({
            states: { rcd: rcdOn, c1, c2, c3, c4 },
            branchFlows: {
              c1: rcdOn && c1 ? 0.5 : 0,
              c2: rcdOn && c2 ? 0.75 : 0,
              c3: 0,
              c4: rcdOn && c4 ? 1.15 : 0,
            },
            faultId: !rcdOn ? faultId : null,
            totalFlow: anyFlow ? 1.0 : 0,
            elapsed,
          });
        },
      };
    }

    default:
      return null;
  }
}
