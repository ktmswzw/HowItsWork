<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  Compass,
  Eye,
  Focus,
  RotateCcw,
  RotateCw,
  Scissors,
  Sparkles,
  Tag,
  ZoomIn,
  ZoomOut,
} from 'lucide-vue-next';
import type {
  AnnotationLevel,
  CameraPreset,
  ControlState,
  ControlValue,
  GuideStep,
  LessonDefinition,
  ProjectedAnnotation,
  SimSnapshot,
  ThemeMode,
} from '@/types/lesson';
import { StageManager } from '@/engine/StageManager';
import { buildLessonScene } from '@/engine/scenes';

const props = defineProps<{
  lesson: LessonDefinition;
  controls: ControlState;
  snapshot: SimSnapshot;
  theme: ThemeMode;
  cutawayMode: boolean;
  annotationLevel: AnnotationLevel;
  highlightedPart: string | null;
  highlightedWire: string | null;
  activeGuideStep: GuideStep | null;
}>();

const emit = defineEmits<{
  cycleAnnotation: [];
  toggleCutaway: [];
  dismissGuide: [];
  resetCircuit: [];
  sceneInteract: [action: string];
  setControl: [id: string, value: ControlValue];
  triggerAction: [id: string];
}>();

const canvasHost = ref<HTMLElement | null>(null);
const hoverHint = ref<string | null>(null);
const projectedPins = ref<ProjectedAnnotation[]>([]);
const activePreset = ref<CameraPreset>('default');

let stage: StageManager | null = null;

function mountCurrentScene(): void {
  if (!stage) return;
  const controller = buildLessonScene(props.lesson.sceneType);
  projectedPins.value = [];
  activePreset.value = 'default';
  stage.setCutaway(props.cutawayMode);
  stage.setAnnotationLevel(props.annotationLevel);
  stage.setHighlight(props.highlightedPart, props.highlightedWire);
  stage.mountScene(controller, props.snapshot.scene);
}

onMounted(() => {
  if (!canvasHost.value) return;
  stage = new StageManager(canvasHost.value, props.theme, {
    onInteract: (action) => emit('sceneInteract', action),
    onProjectAnnotations: (pins) => {
      projectedPins.value = pins;
    },
    onHoverChange: ({ hint }) => {
      hoverHint.value = hint;
    },
  });
  mountCurrentScene();
});

onUnmounted(() => {
  stage?.dispose();
  stage = null;
});

watch(
  () => props.lesson.slug,
  () => mountCurrentScene(),
);

watch(
  () => props.snapshot.scene,
  (nextScene) => stage?.updateSceneState(nextScene),
  { deep: false },
);

watch(
  () => props.theme,
  (t) => stage?.setTheme(t),
);

watch(
  () => props.cutawayMode,
  (c) => stage?.setCutaway(c),
);

watch(
  () => props.annotationLevel,
  (lvl) => stage?.setAnnotationLevel(lvl),
);

watch(
  () => [props.highlightedPart, props.highlightedWire] as const,
  ([part, wire]) => stage?.setHighlight(part, wire),
);

function setPreset(preset: CameraPreset): void {
  activePreset.value = preset;
  stage?.setCameraPreset(preset);
}

function focusPart(partId: string): void {
  stage?.focusPart(partId);
}

defineExpose({ focusPart, setPreset });

const annotationLabel = computed(() => {
  if (props.annotationLevel === 'off') return '标注: 关';
  if (props.annotationLevel === 'detailed') return '标注: 详细';
  return '标注: 基础';
});
</script>

<template>
  <section class="hiw-stage-col">
    <div class="hiw-stage-viewport">
      <div ref="canvasHost" class="hiw-canvas-host" />

      <!-- Subtle Prototype Drafting Frame Hairlines -->
      <svg class="drafting-frame-svg" aria-hidden="true">
        <path d="M 16 14 L 16 42 M 16 14 L 46 14" class="draft-corner" />
        <path d="M 16 14 L 28 26" class="draft-trace" />
        <circle cx="28" cy="26" r="2.2" class="draft-node" />
      </svg>

      <!-- SVG leader lines for Engineering Blueprint Callouts -->
      <svg v-if="annotationLevel !== 'off'" class="pin-lines-svg" aria-hidden="true">
        <g v-for="pin in projectedPins" :key="`line-${pin.id}`">
          <template v-if="pin.visible && pin.kind === 'callout'">
            <line
              :x1="pin.anchorX"
              :y1="pin.anchorY"
              :x2="pin.x"
              :y2="pin.y"
              class="pin-leader"
              :class="[`tone-${pin.tone}`, { faded: pin.faded }]"
            />
            <circle
              :cx="pin.anchorX"
              :cy="pin.anchorY"
              r="3.1"
              class="pin-anchor-dot"
              :class="[`tone-${pin.tone}`, { faded: pin.faded }]"
            />
          </template>
        </g>
      </svg>

      <!-- Projected Blueprint Callouts AND On-Part Live Dark Telemetry Badges -->
      <div class="hiw-pin-layer">
        <div
          v-for="pin in projectedPins"
          :key="`${lesson.slug}-${pin.id}`"
          v-show="pin.visible"
          class="hiw-pin"
          :class="[`kind-${pin.kind}`, `tone-${pin.tone}`, { faded: pin.faded }]"
          :style="{ transform: `translate3d(${pin.x.toFixed(1)}px, ${pin.y.toFixed(1)}px, 0) translate(-50%, -100%)` }"
        >
          <span class="pin-label" :class="{ mono: pin.kind === 'badge' }">{{ pin.label }}</span>
          <span v-if="pin.detail && pin.kind === 'callout'" class="pin-detail">{{ pin.detail }}</span>
        </div>
      </div>

      <!-- Top-Left Guided Step Chip (Optional, dismissible) -->
      <Transition name="fade-fast">
        <div v-if="activeGuideStep" class="guide-chip">
          <Sparkles :size="14" class="guide-icon" />
          <div class="guide-body">
            <span class="guide-title">{{ activeGuideStep.title }}</span>
            <span class="guide-hint">{{ activeGuideStep.hint }}</span>
          </div>
          <button type="button" class="guide-skip" @click="emit('dismissGuide')">跳过</button>
        </div>
      </Transition>

      <!-- Top-Right View Presets & Cutaway Mode -->
      <div class="stage-top-right">
        <div class="preset-group" role="group" aria-label="快捷视角">
          <button
            type="button"
            class="preset-btn"
            :class="{ active: activePreset === 'default' }"
            @click="setPreset('default')"
          >
            默认
          </button>
          <button
            type="button"
            class="preset-btn"
            :class="{ active: activePreset === 'top' }"
            @click="setPreset('top')"
          >
            俯视
          </button>
          <button
            type="button"
            class="preset-btn"
            :class="{ active: activePreset === 'front' }"
            @click="setPreset('front')"
          >
            正视
          </button>
          <button
            type="button"
            class="preset-btn"
            title="自动适应画布"
            @click="setPreset('fit')"
          >
            <Focus :size="13" />
          </button>
        </div>

        <button
          v-if="lesson.supportsCutaway"
          type="button"
          class="cutaway-btn"
          :class="{ active: cutawayMode }"
          title="切换正常外观与教学剖视模式 (快捷键 C)"
          @click="emit('toggleCutaway')"
        >
          <Scissors v-if="cutawayMode" :size="13" />
          <Eye v-else :size="13" />
          <span>{{ cutawayMode ? '剖视已开' : '教学剖视' }}</span>
        </button>
      </div>

      <!-- Subtle Interactive Hover Tooltip -->
      <Transition name="fade-fast">
        <div v-if="hoverHint" class="hiw-hover-hint">
          {{ hoverHint }}
        </div>
      </Transition>

      <!-- Floating Bottom-Center Camera & Reset Toolbar (View Reset != Circuit Reset!) -->
      <div class="hiw-camera-bar" role="toolbar" aria-label="视角与实验控制">
        <button type="button" class="cam-icon-btn" title="向左旋转" @click="stage?.rotateStep(-1)">
          <RotateCcw :size="14" />
        </button>
        <button type="button" class="cam-icon-btn" title="向右旋转" @click="stage?.rotateStep(1)">
          <RotateCw :size="14" />
        </button>
        <button type="button" class="cam-icon-btn" title="缩小" @click="stage?.zoomStep(1.18)">
          <ZoomOut :size="14" />
        </button>
        <button type="button" class="cam-icon-btn" title="放大" @click="stage?.zoomStep(0.84)">
          <ZoomIn :size="14" />
        </button>
        <span class="cam-sep" />
        <button type="button" class="cam-pill-btn" title="仅恢复视角，不清空电路状态" @click="setPreset('default')">
          <Compass :size="13" />
          <span>恢复视角</span>
        </button>
        <button
          type="button"
          class="cam-pill-btn"
          :class="{ active: annotationLevel !== 'off' }"
          @click="emit('cycleAnnotation')"
        >
          <Tag :size="13" />
          <span>{{ annotationLabel }}</span>
        </button>
        <span class="cam-sep" />
        <button type="button" class="cam-pill-btn reset-btn" title="仅还原电路初始状态" @click="emit('resetCircuit')">
          重置实验
        </button>
      </div>
    </div>

    <!-- Primary Hands-On Control Dock (Single non-duplicated control center, segmented buttons only) -->
    <div class="hiw-control-dock">
      <div v-for="ctrl in lesson.controls" :key="ctrl.id" class="dock-item">
        <template v-if="ctrl.kind === 'toggle'">
          <span class="d-label">{{ ctrl.label }}</span>
          <div class="hiw-seg">
            <button
              type="button"
              class="hiw-seg-btn"
              :class="{ active: !controls[ctrl.id] }"
              @click="emit('setControl', ctrl.id, false)"
            >
              {{ ctrl.offLabel ?? '断开' }}
            </button>
            <button
              type="button"
              class="hiw-seg-btn"
              :class="{
                active: Boolean(controls[ctrl.id]),
                danger: ctrl.tone === 'danger' && Boolean(controls[ctrl.id]),
                ok: ctrl.tone === 'ok' && Boolean(controls[ctrl.id]),
              }"
              @click="emit('setControl', ctrl.id, true)"
            >
              {{ ctrl.onLabel ?? '接通' }}
            </button>
          </div>
        </template>

        <template v-else-if="ctrl.kind === 'segmented'">
          <span class="d-label">{{ ctrl.label }}</span>
          <div class="hiw-seg">
            <button
              v-for="opt in ctrl.options"
              :key="opt.value"
              type="button"
              class="hiw-seg-btn"
              :class="{ active: String(controls[ctrl.id]) === opt.value }"
              @click="emit('setControl', ctrl.id, opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>
        </template>

        <template v-else-if="ctrl.kind === 'slider'">
          <span class="d-label">{{ ctrl.label }}</span>
          <input
            type="range"
            class="hiw-slider d-slider"
            :min="ctrl.min"
            :max="ctrl.max"
            :step="ctrl.step"
            :value="Number(controls[ctrl.id])"
            @input="emit('setControl', ctrl.id, Number(($event.target as HTMLInputElement).value))"
          />
          <span class="d-val mono">{{ controls[ctrl.id] }}{{ ctrl.unit ?? '' }}</span>
        </template>

        <template v-else-if="ctrl.kind === 'action'">
          <button
            type="button"
            class="hiw-action-btn"
            :class="ctrl.tone"
            @click="emit('triggerAction', ctrl.id)"
          >
            {{ ctrl.buttonLabel }}
          </button>
        </template>
      </div>
    </div>

    <slot name="bottom-strip" />
  </section>
</template>

<style scoped>
.hiw-stage-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: var(--bg-stage);
}

.hiw-stage-viewport {
  position: relative;
  flex: 1 1 auto;
  min-height: 380px;
  overflow: hidden;
}

.hiw-canvas-host {
  position: absolute;
  inset: 0;
}

.hiw-canvas-host :deep(canvas) {
  display: block;
  width: 100% !important;
  height: 100% !important;
  outline: none;
}

/* Subtle PCB/Drafting Corner Frame */
.drafting-frame-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}

.draft-corner,
.draft-trace {
  fill: none;
  stroke: var(--border-strong);
  stroke-width: 1.1;
  stroke-opacity: 0.45;
}

.draft-node {
  fill: var(--bg-stage);
  stroke: var(--border-strong);
  stroke-width: 1.1;
  stroke-opacity: 0.55;
}

/* SVG Leader Lines (Prototype Technical Ink Blueprint Style) */
.pin-lines-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 2;
}

.pin-leader {
  stroke: var(--ink);
  stroke-width: 1.25;
  stroke-opacity: 0.84;
  transition: opacity 0.16s ease;
}

.pin-anchor-dot {
  fill: var(--ink);
  stroke: var(--bg-elevated);
  stroke-width: 1.6;
}

.pin-leader.faded,
.pin-anchor-dot.faded {
  opacity: 0.2;
}

/* Projected Blueprint Callout Boxes & Live Dark Telemetry Capsules */
.hiw-pin-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 3;
}

.hiw-pin {
  position: absolute;
  left: 0;
  top: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  will-change: transform;
  transition: opacity 0.16s ease;
}

.hiw-pin.kind-callout {
  padding: 3px 9px;
  background: var(--bg-elevated);
  border: 1.5px solid var(--ink);
  border-radius: 5px;
  box-shadow: 0 2px 0 rgba(28, 26, 23, 0.14);
}

.hiw-pin.kind-badge {
  padding: 3px 10px;
  background: #1a1f2c;
  border: 1.5px solid #1c1a17;
  border-radius: 999px;
  box-shadow: 0 3px 10px rgba(20, 22, 30, 0.28);
  z-index: 4;
}

.hiw-pin.kind-badge .pin-label {
  font-size: 11px;
  font-weight: 700;
  color: #fff6d6;
  letter-spacing: 0.02em;
}

.hiw-pin.kind-badge.tone-danger {
  background: #8f1d1d;
  border-color: #ef4444;
}

.hiw-pin.faded {
  opacity: 0.24;
}

.pin-label {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
}

.pin-detail {
  font-size: 10.5px;
  color: var(--text-muted);
  white-space: nowrap;
}

/* Top-Left Guide Chip */
.guide-chip {
  position: absolute;
  top: 12px;
  left: 12px;
  max-width: min(390px, calc(100% - 250px));
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 10px 8px 11px;
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--bg-surface) 95%, transparent);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-md);
  backdrop-filter: blur(8px);
  z-index: 6;
}

.guide-icon {
  color: var(--accent);
  margin-top: 2px;
  flex-shrink: 0;
}

.guide-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.guide-title {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--accent);
}

.guide-hint {
  font-size: 12px;
  line-height: 1.45;
  color: var(--text-primary);
}

.guide-skip {
  border: none;
  background: transparent;
  font-size: 11.5px;
  color: var(--text-muted);
  padding: 2px 4px;
  flex-shrink: 0;
}

.guide-skip:hover {
  color: var(--text-primary);
}

/* Top-Right View Presets & Cutaway */
.stage-top-right {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  z-index: 6;
}

.preset-group {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--bg-surface) 92%, transparent);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(6px);
}

.preset-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.14s ease;
}

.preset-btn:hover {
  color: var(--text-primary);
}

.preset-btn.active {
  background: var(--bg-subtle);
  color: var(--text-primary);
}

.cutaway-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 600;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--bg-surface) 94%, transparent);
  color: var(--text-secondary);
  box-shadow: var(--shadow-sm);
  transition: all 0.15s ease;
}

.cutaway-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.cutaway-btn.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.hiw-hover-hint {
  position: absolute;
  bottom: 58px;
  left: 50%;
  transform: translateX(-50%);
  padding: 5px 12px;
  font-size: 12px;
  font-weight: 600;
  color: #fff;
  background: rgba(37, 38, 33, 0.86);
  border-radius: 999px;
  pointer-events: none;
  box-shadow: var(--shadow-md);
  z-index: 6;
}

/* Floating Bottom Camera Bar */
.hiw-camera-bar {
  position: absolute;
  left: 50%;
  bottom: 12px;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 4px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--bg-surface) 94%, transparent);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-md);
  backdrop-filter: blur(8px);
  z-index: 6;
}

.cam-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 26px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--text-secondary);
}

.cam-icon-btn:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}

.cam-sep {
  width: 1px;
  height: 14px;
  background: var(--border);
  margin: 0 3px;
}

.cam-pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  font-size: 11.5px;
  font-weight: 600;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--text-secondary);
  white-space: nowrap;
}

.cam-pill-btn:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}

.cam-pill-btn.active {
  background: var(--wire-live-soft);
  color: var(--accent);
}

.cam-pill-btn.reset-btn:hover {
  color: var(--wire-fault);
}

/* Primary Bottom Control Dock (Clean, non-duplicated hands-on controls) */
.hiw-control-dock {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px 16px;
  padding: 10px 16px;
  background: var(--bg-surface);
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}

.dock-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.d-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-secondary);
  white-space: nowrap;
}

.d-slider {
  width: 112px;
}

.d-val {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--accent);
  min-width: 38px;
}

.fade-fast-enter-active,
.fade-fast-leave-active {
  transition: opacity 0.16s ease;
}

.fade-fast-enter-from,
.fade-fast-leave-to {
  opacity: 0;
}

@media (max-width: 960px) {
  .hiw-stage-viewport {
    height: 390px;
    flex: none;
  }
  .guide-chip {
    display: none;
  }
  .hiw-control-dock {
    padding: 10px 12px;
    gap: 10px;
  }
}
</style>
