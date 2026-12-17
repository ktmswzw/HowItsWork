import * as THREE from 'three';
import {
  PALETTE,
  createInkOutlineMaterial,
  createMetalMaterial,
  createToonMaterial,
} from '../toonMaterials';

export type WireKind = 'live' | 'neutral' | 'earth' | 'control' | 'dcPos' | 'dcNeg';

const WIRE_COLORS: Record<WireKind, { main: number; pulse: number; boot: number }> = {
  live: { main: PALETTE.live, pulse: 0xffe46b, boot: 0x262a33 },
  neutral: { main: PALETTE.neutral, pulse: 0xffe46b, boot: 0x262a33 },
  earth: { main: PALETTE.earth, pulse: 0xbef264, boot: 0x1c3a2b },
  control: { main: PALETTE.control, pulse: 0xfff08a, boot: 0x262a33 },
  dcPos: { main: PALETTE.dcPos, pulse: 0xffe46b, boot: 0x262a33 },
  dcNeg: { main: PALETTE.dcNeg, pulse: 0xd1d5db, boot: 0x1b1e24 },
};

export interface WireUpdateOptions {
  connected?: boolean;
  energized?: boolean;
  flowSpeed?: number;
  reverse?: boolean;
  fault?: boolean;
  overheat?: number;
  highlighted?: boolean;
  reducedMotion?: boolean;
  elapsed: number;
}

export interface WireHandle {
  group: THREE.Group;
  kind: WireKind;
  update: (opts: WireUpdateOptions) => void;
}

/**
 * Generates a neat engineering-style wire route between two 3D terminal anchors
 * with subtle crossing lift (`liftY`) and optional lateral channel offset.
 */
export function routeBetween(
  from: THREE.Vector3 | [number, number, number],
  to: THREE.Vector3 | [number, number, number],
  opts?: { liftY?: number; bendZ?: number; bendX?: number },
): Array<[number, number, number]> {
  const a = Array.isArray(from) ? new THREE.Vector3(...from) : from.clone();
  const b = Array.isArray(to) ? new THREE.Vector3(...to) : to.clone();
  const liftY = opts?.liftY ?? 0.14;
  const bendZ = opts?.bendZ ?? 0;
  const bendX = opts?.bendX ?? 0;

  const midY = Math.max(a.y, b.y) * 0.72 + liftY * 0.75 + 0.1;
  const p1 = a.clone().lerp(b, 0.28);
  p1.y = midY;
  p1.z += bendZ * 0.78;
  p1.x += bendX * 0.78;

  const p2 = a.clone().lerp(b, 0.72);
  p2.y = midY;
  p2.z += bendZ * 0.78;
  p2.x += bendX * 0.78;

  return [
    [a.x, a.y, a.z],
    [p1.x, p1.y, p1.z],
    [p2.x, p2.y, p2.z],
    [b.x, b.y, b.z],
  ];
}

/**
 * Clean orthogonal isometric drafting-sheet cable path (drops smoothly onto floor/track
 * and follows crisp 90-degree rounded corners like a technical schematic!).
 */
export function routeOrtho(
  from: THREE.Vector3 | [number, number, number],
  to: THREE.Vector3 | [number, number, number],
  opts?: { floorY?: number; trackZ?: number; trackX?: number; order?: 'xz' | 'zx' },
): Array<[number, number, number]> {
  const a = Array.isArray(from) ? new THREE.Vector3(...from) : from.clone();
  const b = Array.isArray(to) ? new THREE.Vector3(...to) : to.clone();
  const fy = opts?.floorY ?? 0.09;

  if (typeof opts?.trackZ === 'number') {
    const tz = opts.trackZ;
    return [
      [a.x, a.y, a.z],
      [a.x, fy + 0.02, a.z + Math.sign(tz - a.z) * 0.18],
      [a.x, fy, tz],
      [a.x + (b.x - a.x) * 0.35, fy, tz],
      [a.x + (b.x - a.x) * 0.65, fy, tz],
      [b.x, fy, tz],
      [b.x, fy + 0.02, b.z + Math.sign(tz - b.z) * 0.18],
      [b.x, b.y, b.z],
    ];
  }

  if (typeof opts?.trackX === 'number') {
    const tx = opts.trackX;
    return [
      [a.x, a.y, a.z],
      [tx, fy, a.z],
      [tx, fy, (a.z + b.z) * 0.5],
      [tx, fy, b.z],
      [b.x, b.y, b.z],
    ];
  }

  const order = opts?.order ?? 'xz';
  const corner = order === 'xz' ? new THREE.Vector3(b.x, fy, a.z) : new THREE.Vector3(a.x, fy, b.z);
  return [
    [a.x, a.y, a.z],
    [a.x, fy, a.z],
    [corner.x, fy, corner.z],
    [b.x, fy, b.z],
    [b.x, b.y, b.z],
  ];
}

const UP_VEC = new THREE.Vector3(0, 1, 0);

/**
 * Hand-inked cel-shaded illustrated cable with:
 * - Uniform BackSide dark-ink cartoon outline along the full cable silhouette
 * - Crisp glowing golden oblong current dashes gliding unidirectionally along the wire
 * - Automatic dark cable saddle clips on flat drafting-sheet runs
 */
export function createWireTube(
  points: Array<[number, number, number]>,
  kind: WireKind,
  radius = 0.056,
  options?: { clips?: boolean },
): WireHandle {
  const group = new THREE.Group();
  const vectors = points.map((p) => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(vectors, false, 'centripetal', 0.25);
  const length = Math.max(0.2, curve.getLength());
  const tubularSegments = Math.max(24, Math.round(length * 18));

  const spec = WIRE_COLORS[kind];
  const wireMat = createToonMaterial(spec.main);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, 12, false);
  const mesh = new THREE.Mesh(geo, wireMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.hasInk = true;
  group.add(mesh);

  // Crisp uniform cartoon ink outline hugging the entire cable!
  const inkOutline = new THREE.Mesh(
    geo,
    createInkOutlineMaterial(Math.max(0.022, radius * 0.42), PALETTE.ink),
  );
  inkOutline.userData.isInkOutline = true;
  inkOutline.userData.noOutline = true;
  inkOutline.raycast = () => {};
  group.add(inkOutline);

  // Dark molded rubber boots & brass crimp lugs at both ends
  const addEndFitting = (t: number, invertTan: boolean) => {
    const pos = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    if (invertTan) tan.negate();
    const quat = new THREE.Quaternion().setFromUnitVectors(UP_VEC, tan);

    const boot = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.28, radius * 1.38, 0.14, 10),
      createToonMaterial(spec.boot),
    );
    boot.position.copy(pos).addScaledVector(tan, 0.07);
    boot.quaternion.copy(quat);
    boot.userData.noOutline = true;
    group.add(boot);

    const lug = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.12, radius * 1.12, 0.055, 10),
      createMetalMaterial('brass'),
    );
    lug.position.copy(pos);
    lug.quaternion.copy(quat);
    lug.userData.noOutline = true;
    group.add(lug);
  };
  addEndFitting(0, false);
  addEndFitting(1, true);

  // Tiny dark floor cable saddle clips along long low-lying runs (matching prototype sheet clips!)
  const wantsClips = options?.clips ?? length > 2.2;
  if (wantsClips) {
    const clipCount = Math.min(5, Math.max(2, Math.floor(length / 1.35)));
    const clipMat = createToonMaterial(PALETTE.charcoal);
    for (let i = 1; i <= clipCount; i++) {
      const t = i / (clipCount + 1);
      const pt = curve.getPointAt(t);
      if (pt.y > 0.24) continue;
      const tan = curve.getTangentAt(t).normalize();
      const clip = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 3.4, radius * 1.6, 0.12),
        clipMat,
      );
      clip.position.set(pt.x, Math.max(0.05, pt.y - 0.01), pt.z);
      clip.rotation.y = Math.atan2(tan.x, tan.z);
      clip.userData.noOutline = true;
      clip.raycast = () => {};
      group.add(clip);
    }
  }

  // Crisp glowing golden oblong current dashes gliding along the wire
  const beadCount = Math.max(4, Math.min(14, Math.round(length * 2.2)));
  const dashGeo = new THREE.CapsuleGeometry(radius * 0.56, radius * 2.1, 4, 8);
  const dashMat = new THREE.MeshBasicMaterial({
    color: spec.pulse,
  });
  const beads: THREE.Mesh[] = [];
  for (let i = 0; i < beadCount; i++) {
    const b = new THREE.Mesh(dashGeo, dashMat);
    b.visible = false;
    b.userData.noOutline = true;
    b.raycast = () => {};
    group.add(b);
    beads.push(b);
  }

  let flowPhase = 0;
  let lastElapsed = 0;
  const tmpTan = new THREE.Vector3();

  return {
    group,
    kind,
    update({
      connected = true,
      energized = false,
      flowSpeed = 0,
      reverse = false,
      fault = false,
      overheat = 0,
      highlighted = false,
      reducedMotion = false,
      elapsed,
    }) {
      group.visible = connected;
      if (!connected) return;

      const dt = Math.min(Math.max(elapsed - lastElapsed, 0), 0.1);
      lastElapsed = elapsed;

      if (fault) {
        const pulse = reducedMotion ? 0.6 : 0.5 + 0.5 * Math.sin(elapsed * 14);
        wireMat.color.setHex(PALETTE.faultRed);
        wireMat.emissive.setHex(0xdc2626);
        wireMat.emissiveIntensity = 0.25 + pulse * 0.5;
        dashMat.color.setHex(0xfef08a);
      } else if (overheat > 0.1) {
        wireMat.color.setHex(spec.main).lerp(new THREE.Color(0xdc2626), Math.min(1, overheat));
        wireMat.emissive.setHex(0xea580c);
        wireMat.emissiveIntensity = overheat * 0.55;
        dashMat.color.setHex(0xfde047);
      } else if (energized) {
        wireMat.color.setHex(spec.main);
        wireMat.emissive.setHex(highlighted ? spec.pulse : 0x000000);
        wireMat.emissiveIntensity = highlighted ? 0.35 : 0;
        dashMat.color.setHex(spec.pulse);
      } else {
        wireMat.color.setHex(kind === 'earth' ? 0x568d72 : PALETTE.wireOff);
        wireMat.emissive.setHex(highlighted ? 0x94a3b8 : 0x000000);
        wireMat.emissiveIntensity = highlighted ? 0.35 : 0;
      }

      const activeFlow = Math.abs(flowSpeed) > 0.01;
      if (activeFlow) {
        const speedMag = Math.min(2.4, Math.max(0.24, Math.abs(flowSpeed)));
        const dir = reverse ? -1 : 1;
        flowPhase = (flowPhase + (reducedMotion ? 0 : dt * speedMag * 0.42 * dir) + 10) % 1;
        for (let i = 0; i < beads.length; i++) {
          const t = (flowPhase + i / beads.length) % 1;
          const pt = curve.getPointAt(t);
          curve.getTangentAt(t, tmpTan).normalize();
          beads[i].position.copy(pt);
          // Slightly lift dash towards camera-up so golden dashes shine cleanly above the tube center
          beads[i].position.y += radius * 0.48;
          beads[i].quaternion.setFromUnitVectors(UP_VEC, tmpTan);
          beads[i].visible = true;
          beads[i].scale.setScalar(fault ? 1.18 : 1.0);
        }
      } else {
        for (const b of beads) b.visible = false;
      }
    },
  };
}
