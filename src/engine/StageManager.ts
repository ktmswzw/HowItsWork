import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type {
  AnnotationLevel,
  CameraPreset,
  ProjectedAnnotation,
  SceneController,
  ThemeMode,
} from '@/types/lesson';
import {
  PALETTE,
  applyIllustrationInking,
  createFloorGridTexture,
  disposeObject3D,
  getFloorFadeAlphaTexture,
} from './toonMaterials';

export interface StageCallbacks {
  onInteract: (actionId: string) => void;
  onProjectAnnotations: (pins: ProjectedAnnotation[]) => void;
  onHoverChange?: (info: { hint: string | null; partId: string | null }) => void;
}

const ORTHO_BASE_HALF_H = 4.6;
const CAM_ORBIT_RADIUS = 22;

export class StageManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private controls: OrbitControls;
  private floorMesh: THREE.Mesh;
  private floorMat: THREE.MeshBasicMaterial;
  private shadowPlane: THREE.Mesh;

  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;

  private activeController: SceneController | null = null;
  private latestSceneState: Record<string, unknown> = {};
  private callbacks: StageCallbacks;

  private cutaway = false;
  private annotationLevel: AnnotationLevel = 'basic';
  private highlightedPart: string | null = null;
  private highlightedWire: string | null = null;
  private hoveredObject: THREE.Object3D | null = null;
  private reducedMotion = false;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private hoveredAction: string | null = null;

  private subjectBox = new THREE.Box3();
  private subjectCenter = new THREE.Vector3(0, 0.5, 0);

  private defaultCamPos = new THREE.Vector3(12, 13.5, 13);
  private defaultTarget = new THREE.Vector3(0, 0.5, 0);
  private defaultZoom = 1.0;
  private camLerpGoal: { pos: THREE.Vector3; target: THREE.Vector3; zoom: number } | null = null;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private resizeObserver: ResizeObserver;
  private tempVec = new THREE.Vector3();
  private isHidden = false;

  constructor(container: HTMLElement, theme: ThemeMode, callbacks: StageCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    this.scene = new THREE.Scene();
    this.applySceneBg(theme);

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 240);
    const aspect = width / height;

    // True Orthographic Isometric Technical Illustration Camera (zero perspective distortion!)
    this.camera = new THREE.OrthographicCamera(
      -ORTHO_BASE_HALF_H * aspect,
      ORTHO_BASE_HALF_H * aspect,
      ORTHO_BASE_HALF_H,
      -ORTHO_BASE_HALF_H,
      -40,
      120,
    );
    this.camera.position.copy(this.defaultCamPos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const maxDpr = window.innerWidth < 768 ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Crisp flat illustration colors without PBR filmic washout
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.domElement.className = 'hiw-stage-canvas';
    container.appendChild(this.renderer.domElement);

    // Smooth Orthographic OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.enablePan = true;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.14;
    this.controls.minPolarAngle = 0.16;
    this.controls.minZoom = 0.45;
    this.controls.maxZoom = 3.2;
    this.controls.target.copy(this.defaultTarget);
    this.controls.addEventListener('start', () => {
      this.camLerpGoal = null;
    });

    // Warm Vintage Technical Manual Cel-Lighting
    this.hemiLight = new THREE.HemisphereLight(
      theme === 'light' ? 0xfffdf7 : 0xdbeafe,
      theme === 'light' ? 0xdfd3bc : 0x222a3a,
      theme === 'light' ? 1.12 : 0.85,
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfffaf0, 1.05);
    this.keyLight.position.set(10, 16, 8);
    this.keyLight.castShadow = true;
    const shadowSize = window.innerWidth < 768 ? 1024 : 2048;
    this.keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 42;
    const d = 10.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.keyLight.shadow.radius = 2.0;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0xf6efe0, 0.34);
    this.fillLight.position.set(-9, 7, 6);
    this.scene.add(this.fillLight);

    // Infinite parchment drafting grid plane fading gracefully at edges
    const floorGeo = new THREE.PlaneGeometry(58, 58);
    this.floorMat = new THREE.MeshBasicMaterial({
      map: createFloorGridTexture(theme),
      alphaMap: getFloorFadeAlphaTexture(),
      transparent: true,
      depthWrite: false,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, this.floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = -0.008;
    this.scene.add(this.floorMesh);

    // Subtle crisp warm cast-shadow receiver on drafting paper
    const shadowMat = new THREE.ShadowMaterial({
      color: theme === 'light' ? 0x3b2d1d : 0x000000,
      opacity: theme === 'light' ? 0.14 : 0.32,
    });
    this.shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), shadowMat);
    this.shadowPlane.rotation.x = -Math.PI / 2;
    this.shadowPlane.position.y = -0.002;
    this.shadowPlane.receiveShadow = true;
    this.scene.add(this.shadowPlane);

    // Events
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private applySceneBg(theme: ThemeMode): void {
    const bgHex = theme === 'light' ? PALETTE.paperLight : PALETTE.paperDark;
    this.scene.background = new THREE.Color(bgHex);
  }

  setTheme(theme: ThemeMode): void {
    this.applySceneBg(theme);
    const oldMap = this.floorMat.map;
    this.floorMat.map = createFloorGridTexture(theme);
    this.floorMat.needsUpdate = true;
    oldMap?.dispose();

    const sMat = this.shadowPlane.material as THREE.ShadowMaterial;
    sMat.color.setHex(theme === 'light' ? 0x3b2d1d : 0x000000);
    sMat.opacity = theme === 'light' ? 0.14 : 0.32;

    this.hemiLight.intensity = theme === 'light' ? 1.12 : 0.85;
    this.hemiLight.color.setHex(theme === 'light' ? 0xfffdf7 : 0xdbeafe);
    this.hemiLight.groundColor.setHex(theme === 'light' ? 0xdfd3bc : 0x222a3a);
  }

  setCutaway(enabled: boolean): void {
    this.cutaway = enabled;
  }

  setAnnotationLevel(level: AnnotationLevel): void {
    this.annotationLevel = level;
  }

  setHighlight(partId: string | null, wireKind: string | null): void {
    this.highlightedPart = partId;
    this.highlightedWire = wireKind;
  }

  mountScene(controller: SceneController, initialState: Record<string, unknown>): void {
    if (this.activeController) {
      this.scene.remove(this.activeController.group);
      this.activeController.dispose?.();
      disposeObject3D(this.activeController.group);
    }
    // Apply uniform hand-inked outlines across all opaque meshes in the scene
    applyIllustrationInking(controller.group);

    this.activeController = controller;
    this.latestSceneState = initialState;
    this.scene.add(controller.group);

    // Run one initial update so animated parts settle before computing bounding box
    controller.update(initialState, this.elapsed, 0.016, {
      cutaway: this.cutaway,
      highlightedPart: this.highlightedPart,
      highlightedWire: this.highlightedWire,
      reducedMotion: this.reducedMotion,
    });

    this.computeAutoFraming();
    this.camera.position.copy(this.defaultCamPos);
    this.camera.zoom = this.defaultZoom;
    this.camera.updateProjectionMatrix();
    this.controls.target.copy(this.defaultTarget);
    this.controls.update();
    this.camLerpGoal = null;
  }

  /**
   * Computes exact 8-corner Orthographic Isometric auto-framing so the illustration fills
   * ~82% width / ~74% height cleanly on every viewport with zero perspective distortion.
   */
  private computeAutoFraming(): void {
    if (!this.activeController) return;
    this.activeController.group.updateMatrixWorld(true);
    this.subjectBox.setFromObject(this.activeController.group);

    const rawDir = this.activeController.cameraDir ?? [0.56, 0.64, 0.66];
    const dir = new THREE.Vector3(...rawDir).normalize();

    const width = Math.max(this.container.clientWidth, 200);
    const height = Math.max(this.container.clientHeight, 200);
    const aspect = width / height;

    this.camera.left = -ORTHO_BASE_HALF_H * aspect;
    this.camera.right = ORTHO_BASE_HALF_H * aspect;
    this.camera.top = ORTHO_BASE_HALF_H;
    this.camera.bottom = -ORTHO_BASE_HALF_H;

    if (this.subjectBox.isEmpty()) {
      this.subjectCenter.set(0, 0.6, 0);
      this.defaultTarget.copy(this.subjectCenter);
      this.defaultCamPos.copy(this.subjectCenter).addScaledVector(dir, CAM_ORBIT_RADIUS);
      this.defaultZoom = 1.0;
      this.camera.updateProjectionMatrix();
      return;
    }

    this.subjectBox.getCenter(this.subjectCenter);
    // Keep visual mass cleanly centered between top header/callouts and bottom strip
    this.subjectCenter.y = Math.max(0.42, this.subjectCenter.y + 0.06);

    const camForward = dir.clone().negate();
    const camRight = new THREE.Vector3().crossVectors(camForward, new THREE.Vector3(0, 1, 0)).normalize();
    const camUp = new THREE.Vector3().crossVectors(camRight, camForward).normalize();

    const min = this.subjectBox.min;
    const max = this.subjectBox.max;
    const xs = [min.x, max.x];
    const ys = [min.y, max.y];
    const zs = [min.z, max.z];
    const corner = new THREE.Vector3();
    const rel = new THREE.Vector3();

    let maxHalfX = 2.0;
    let maxHalfY = 1.4;
    for (const x of xs) {
      for (const y of ys) {
        for (const z of zs) {
          corner.set(x, y, z);
          rel.subVectors(corner, this.subjectCenter);
          const rx = Math.abs(rel.dot(camRight));
          const ry = Math.abs(rel.dot(camUp));
          if (rx > maxHalfX) maxHalfX = rx;
          if (ry > maxHalfY) maxHalfY = ry;
        }
      }
    }

    // Generous fill with space above for blueprint leader-line callouts
    const fillX = aspect < 1.0 ? 0.86 : 0.82;
    const fillY = aspect > 1.5 ? 0.78 : 0.72;

    const zoomX = (ORTHO_BASE_HALF_H * aspect * fillX) / maxHalfX;
    const zoomY = (ORTHO_BASE_HALF_H * fillY) / maxHalfY;
    this.defaultZoom = THREE.MathUtils.clamp(Math.min(zoomX, zoomY), 0.52, 2.2);

    this.defaultTarget.copy(this.subjectCenter);
    this.defaultCamPos.copy(this.subjectCenter).addScaledVector(dir, CAM_ORBIT_RADIUS);
    this.camera.updateProjectionMatrix();
  }

  updateSceneState(state: Record<string, unknown>): void {
    this.latestSceneState = state;
  }

  setCameraPreset(preset: CameraPreset): void {
    this.computeAutoFraming();
    let pos: THREE.Vector3;
    let zoom = this.defaultZoom;

    if (preset === 'top') {
      pos = this.defaultTarget.clone().add(new THREE.Vector3(0.01, CAM_ORBIT_RADIUS, 0.85));
      zoom = this.defaultZoom * 0.92;
    } else if (preset === 'front') {
      pos = this.defaultTarget.clone().add(new THREE.Vector3(0, CAM_ORBIT_RADIUS * 0.22, CAM_ORBIT_RADIUS * 0.97));
      zoom = this.defaultZoom * 1.04;
    } else {
      pos = this.defaultCamPos.clone();
    }

    this.camLerpGoal = {
      pos,
      target: this.defaultTarget.clone(),
      zoom,
    };
  }

  focusPart(partId: string): void {
    const obj = this.activeController?.partMap?.[partId];
    if (!obj) return;
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    if (box.isEmpty()) return;
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const span = Math.max(size.length() * 0.55, 1.35);
    const zoom = THREE.MathUtils.clamp((ORTHO_BASE_HALF_H * 0.65) / span, 0.95, 2.4);
    const rawDir = this.activeController?.cameraDir ?? [0.56, 0.64, 0.66];
    const dir = new THREE.Vector3(...rawDir).normalize();
    this.camLerpGoal = {
      pos: center.clone().addScaledVector(dir, CAM_ORBIT_RADIUS),
      target: center,
      zoom,
    };
  }

  rotateStep(direction: -1 | 1): void {
    const angle = direction * (Math.PI / 6);
    const target = this.camLerpGoal ? this.camLerpGoal.target.clone() : this.controls.target.clone();
    const pos = this.camLerpGoal ? this.camLerpGoal.pos.clone() : this.camera.position.clone();
    const zoom = this.camLerpGoal ? this.camLerpGoal.zoom : this.camera.zoom;
    const offset = pos.sub(target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
    this.camLerpGoal = {
      pos: target.clone().add(offset),
      target,
      zoom,
    };
  }

  zoomStep(factor: number): void {
    const target = this.camLerpGoal ? this.camLerpGoal.target.clone() : this.controls.target.clone();
    const pos = this.camLerpGoal ? this.camLerpGoal.pos.clone() : this.camera.position.clone();
    const curZoom = this.camLerpGoal ? this.camLerpGoal.zoom : this.camera.zoom;
    // Note: factor < 1 means zoom IN (larger ortho zoom), factor > 1 means zoom OUT
    const nextZoom = THREE.MathUtils.clamp(curZoom / factor, 0.45, 3.2);
    this.camLerpGoal = {
      pos,
      target,
      zoom: nextZoom,
    };
  }

  resetCamera(): void {
    this.setCameraPreset('default');
  }

  private resize(): void {
    const w = Math.max(this.container.clientWidth, 200);
    const h = Math.max(this.container.clientHeight, 200);
    const prevAspect = (this.camera.right - this.camera.left) / (this.camera.top - this.camera.bottom);
    const nextAspect = w / h;

    this.camera.left = -ORTHO_BASE_HALF_H * nextAspect;
    this.camera.right = ORTHO_BASE_HALF_H * nextAspect;
    this.camera.top = ORTHO_BASE_HALF_H;
    this.camera.bottom = -ORTHO_BASE_HALF_H;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);

    if (this.activeController && Math.abs(prevAspect - nextAspect) > 0.08) {
      this.computeAutoFraming();
      this.camLerpGoal = {
        pos: this.defaultCamPos.clone(),
        target: this.defaultTarget.clone(),
        zoom: this.defaultZoom,
      };
    }
  }

  private updatePointerNDC(ev: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private hitTestInteractive(
    ev: PointerEvent,
  ): { action: string; hint?: string; partId?: string; root: THREE.Object3D } | null {
    if (!this.activeController) return null;
    this.updatePointerNDC(ev);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.activeController.group.children, true);
    for (const hit of hits) {
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        if (typeof cur.userData.interactiveAction === 'string') {
          return {
            action: cur.userData.interactiveAction,
            hint: cur.userData.cursorHint as string | undefined,
            partId: cur.userData.partId as string | undefined,
            root: cur,
          };
        }
        cur = cur.parent;
      }
    }
    return null;
  }

  private handlePointerDown = (ev: PointerEvent): void => {
    this.pointerDownPos = { x: ev.clientX, y: ev.clientY };
  };

  private handlePointerUp = (ev: PointerEvent): void => {
    const dx = ev.clientX - this.pointerDownPos.x;
    const dy = ev.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;
    const hit = this.hitTestInteractive(ev);
    if (hit) {
      if (hit.action.startsWith('focus:')) {
        this.focusPart(hit.action.slice('focus:'.length));
      } else {
        this.callbacks.onInteract(hit.action);
      }
    }
  };

  private handlePointerMove = (ev: PointerEvent): void => {
    const hit = this.hitTestInteractive(ev);
    const nextAction = hit?.action ?? null;
    if (nextAction !== this.hoveredAction) {
      this.hoveredAction = nextAction;
      this.hoveredObject = hit?.root ?? null;
      this.renderer.domElement.style.cursor = nextAction ? 'pointer' : 'grab';
      this.callbacks.onHoverChange?.({
        hint: hit?.hint ?? null,
        partId: hit?.partId ?? null,
      });
    }
  };

  /**
   * Projects 3D blueprint callouts (with leader lines + 2D overlap repulsion)
   * AND live on-part dark telemetry badges (hovering tightly on their component).
   */
  private projectAnnotations(): void {
    if (!this.activeController) return;
    if (this.annotationLevel === 'off') {
      // Keep live dark telemetry badges visible even when callout labels are hidden
      const badgesOnly = this.activeController.annotations.filter((a) => a.kind === 'badge' && !a.hidden);
      if (badgesOnly.length === 0) {
        this.callbacks.onProjectAnnotations([]);
        return;
      }
    }

    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const zoomedOut = this.camera.zoom < 0.72;

    const raw: ProjectedAnnotation[] = [];
    for (const a of this.activeController.annotations) {
      if (a.hidden) continue;
      const kind = a.kind ?? 'callout';
      if (this.annotationLevel === 'off' && kind !== 'badge') continue;
      if (kind === 'callout' && zoomedOut && a.priority === 'secondary' && this.annotationLevel === 'basic') {
        continue;
      }

      this.tempVec.set(a.position[0], a.position[1], a.position[2]);
      this.tempVec.project(this.camera);

      const inFront = this.tempVec.z < 1 && this.tempVec.z > -1;
      const ax = (this.tempVec.x * 0.5 + 0.5) * w;
      const ay = (-this.tempVec.y * 0.5 + 0.5) * h;
      const visible = inFront && ax > 8 && ax < w - 8 && ay > 14 && ay < h - 42;

      const defaultLift = kind === 'badge' ? -8 : -38;
      const dyOffset = a.offsetY ?? defaultLift;
      const labelX = THREE.MathUtils.clamp(ax, 74, Math.max(74, w - 74));
      const labelY = THREE.MathUtils.clamp(ay + dyOffset, 28, Math.max(28, h - 68));

      raw.push({
        id: a.id,
        label: a.label,
        detail: kind === 'callout' && this.annotationLevel === 'detailed' ? a.detail : undefined,
        partId: a.partId,
        kind,
        x: labelX,
        y: labelY,
        anchorX: ax,
        anchorY: ay,
        visible,
        faded: this.highlightedPart ? a.partId !== this.highlightedPart : false,
        tone: a.tone ?? 'accent',
      });
    }

    // Estimate realistic pixel width for Chinese + ASCII labels so wide pills never overlap
    const estWidth = (text: string, isBadge: boolean): number => {
      let px = isBadge ? 22 : 24;
      for (const ch of text) {
        px += ch.charCodeAt(0) > 255 ? (isBadge ? 11 : 11.5) : isBadge ? 7.2 : 7.0;
      }
      return Math.max(74, px);
    };

    // 6-pass screen-space overlap repulsion:
    // 1) Badges stay pinned tightly to their part; callouts push clear of badges.
    // 2) Callouts repel each other cleanly using real pill widths.
    const visibleCallouts = raw.filter((p) => p.visible && p.kind === 'callout');
    const visibleBadges = raw.filter((p) => p.visible && p.kind === 'badge');
    const minDy = 34;

    for (let pass = 0; pass < 6; pass++) {
      // Callout vs immovable Badge
      for (const c of visibleCallouts) {
        const wC = estWidth(c.label, false);
        for (const b of visibleBadges) {
          const wB = estWidth(b.label, true);
          const minDx = (wC + wB) * 0.5 + 8;
          const dx = c.x - b.x;
          const dy = c.y - b.y;
          if (Math.abs(dx) < minDx && Math.abs(dy) < minDy) {
            const pushY = minDy - Math.abs(dy) + 3;
            // Push callout away from badge along its preferred side (usually upward)
            const dir = dy <= 0 ? -1 : 1;
            const candidate = c.y + dir * pushY;
            if (candidate >= 26 && candidate <= h - 70) {
              c.y = candidate;
            } else {
              c.y = THREE.MathUtils.clamp(c.y - dir * pushY, 26, h - 70);
            }
          }
        }
      }

      // Callout vs Callout
      for (let i = 0; i < visibleCallouts.length; i++) {
        for (let j = i + 1; j < visibleCallouts.length; j++) {
          const a = visibleCallouts[i];
          const b = visibleCallouts[j];
          const minDx = (estWidth(a.label, false) + estWidth(b.label, false)) * 0.5 + 8;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          if (Math.abs(dx) < minDx && Math.abs(dy) < minDy) {
            const pushY = (minDy - Math.abs(dy)) * 0.58 + 1.5;
            if (a.y <= b.y) {
              a.y = Math.max(26, a.y - pushY);
              b.y = Math.min(h - 70, b.y + pushY);
            } else {
              a.y = Math.min(h - 70, a.y + pushY);
              b.y = Math.max(26, b.y - pushY);
            }
            // Gentle horizontal spread if two callouts share nearly the exact same X
            if (Math.abs(dx) < 36) {
              const nudgeX = dx >= 0 ? 5 : -5;
              a.x = THREE.MathUtils.clamp(a.x - nudgeX, 74, Math.max(74, w - 74));
              b.x = THREE.MathUtils.clamp(b.x + nudgeX, 74, Math.max(74, w - 74));
            }
          }
        }
      }
    }

    this.callbacks.onProjectAnnotations(raw);
  }

  private handleVisibility = (): void => {
    this.isHidden = document.hidden;
    if (!this.isHidden) {
      this.lastTime = performance.now();
    }
  };

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    if (this.isHidden) return;

    const dt = Math.max(0, Math.min((now - this.lastTime) / 1000, 0.05));
    this.lastTime = now;
    this.elapsed += dt;

    if (this.camLerpGoal) {
      const alpha = this.reducedMotion ? 1 : 0.14;
      this.camera.position.lerp(this.camLerpGoal.pos, alpha);
      this.controls.target.lerp(this.camLerpGoal.target, alpha);
      this.camera.zoom += (this.camLerpGoal.zoom - this.camera.zoom) * alpha;
      this.camera.updateProjectionMatrix();
      if (
        this.camera.position.distanceTo(this.camLerpGoal.pos) < 0.03 &&
        Math.abs(this.camera.zoom - this.camLerpGoal.zoom) < 0.004
      ) {
        this.camLerpGoal = null;
      }
    }

    this.controls.update();

    if (this.activeController) {
      this.activeController.update(this.latestSceneState, this.elapsed, dt, {
        cutaway: this.cutaway,
        highlightedPart: this.highlightedPart ?? (this.hoveredObject?.userData?.partId as string | null) ?? null,
        highlightedWire: this.highlightedWire,
        reducedMotion: this.reducedMotion,
      });
      this.projectAnnotations();
    }

    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    if (this.activeController) {
      this.activeController.dispose?.();
      disposeObject3D(this.activeController.group);
    }
    this.controls.dispose();
    this.floorMesh.geometry.dispose();
    this.floorMat.map?.dispose();
    this.floorMat.dispose();
    this.shadowPlane.geometry.dispose();
    (this.shadowPlane.material as THREE.Material).dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
