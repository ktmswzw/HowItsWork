<script setup lang="ts">
import { Check, ChevronLeft, ChevronRight, Crosshair, Lightbulb } from 'lucide-vue-next';
import type { InspectorTab, LessonDefinition, SimSnapshot } from '@/types/lesson';
import SchematicCanvas from './SchematicCanvas.vue';

defineProps<{
  open: boolean;
  lesson: LessonDefinition;
  totalLessons: number;
  activeTab: InspectorTab;
  snapshot: SimSnapshot;
  achievedGoals: [boolean, boolean, boolean];
  goalsDoneCount: number;
  highlightedPart: string | null;
}>();

const emit = defineEmits<{
  'update:activeTab': [tab: InspectorTab];
  focusPart: [partId: string];
  hoverPart: [partId: string | null];
  hoverWire: [kind: string | null];
  prev: [];
  next: [];
}>();

const tabs: Array<{ id: InspectorTab; label: string }> = [
  { id: 'overview', label: '概览' },
  { id: 'parts', label: '元件' },
  { id: 'circuit', label: '电路' },
  { id: 'maths', label: '计算' },
];
</script>

<template>
  <aside v-show="open" class="hiw-inspector">
    <!-- 4-Tab Bar -->
    <nav class="hiw-tabs" role="tablist">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        role="tab"
        class="tab-btn"
        :class="{ active: activeTab === tab.id }"
        :aria-selected="activeTab === tab.id"
        @click="emit('update:activeTab', tab.id)"
      >
        {{ tab.label }}
      </button>
    </nav>

    <!-- Clean Low-Border Scrollable Teaching Panel -->
    <div class="hiw-info-body">
      <header class="lesson-intro">
        <h2 class="intro-title">{{ lesson.title }}</h2>
        <p class="intro-question">{{ lesson.question }}</p>
      </header>

      <!-- TAB 1: 概览 -->
      <template v-if="activeTab === 'overview'">
        <div class="hiw-section">
          <h3 class="hiw-section-title">核心原理解读</h3>
          <p class="body-text">{{ lesson.overview.summary }}</p>
        </div>

        <div class="hiw-section">
          <h3 class="hiw-section-title">如何在 3D 实验台中探索</h3>
          <p class="body-text">{{ lesson.overview.howToInteract }}</p>
        </div>

        <div class="hiw-section">
          <h3 class="hiw-section-title">关键要点</h3>
          <ul class="key-points">
            <li v-for="(pt, i) in lesson.overview.keyPoints" :key="i">{{ pt }}</li>
          </ul>
        </div>
      </template>

      <!-- TAB 2: 元件 (Clickable to Focus & Highlight in 3D!) -->
      <template v-else-if="activeTab === 'parts'">
        <div class="hiw-live-box" :class="`tone-${snapshot.status.tone}`">
          {{ snapshot.status.text }}
        </div>

        <div class="parts-list">
          <div
            v-for="part in snapshot.parts"
            :key="part.name"
            class="part-row"
            :class="{ clickable: Boolean(part.id), active: part.id && highlightedPart === part.id }"
            @mouseenter="part.id && emit('hoverPart', part.id)"
            @mouseleave="emit('hoverPart', null)"
            @click="part.id && emit('focusPart', part.id)"
          >
            <div class="part-head">
              <div>
                <div class="part-name">
                  {{ part.name }}
                  <Crosshair v-if="part.id" :size="12" class="focus-ic" />
                </div>
                <div class="part-role">{{ part.role }}</div>
              </div>
              <span class="part-badge" :class="`tone-${part.tone}`">{{ part.status }}</span>
            </div>
            <p class="part-detail">{{ part.detail }}</p>
          </div>
        </div>
      </template>

      <!-- TAB 3: 电路 (Default — 6-Step Teaching Flow without duplicate controls) -->
      <template v-else-if="activeTab === 'circuit'">
        <!-- Dynamic live feedback reflecting user action -->
        <div class="hiw-live-box" :class="`tone-${snapshot.status.tone}`">
          {{ snapshot.status.text }}
        </div>

        <!-- Bespoke Interactive 2D SVG Schematic -->
        <div class="hiw-section">
          <h3 class="hiw-section-title">动态电路原理图</h3>
          <SchematicCanvas
            :schematic="snapshot.schematic"
            @hover-wire="emit('hoverWire', $event)"
          />
        </div>

        <!-- 3 Hands-On Goals Checklist -->
        <div class="hiw-section">
          <div class="goals-head">
            <h3 class="hiw-section-title">动手验证目标</h3>
            <span class="goals-count mono" :class="{ done: goalsDoneCount === 3 }">
              {{ goalsDoneCount }} / 3
            </span>
          </div>
          <ul class="goals-list">
            <li
              v-for="(goalText, idx) in lesson.goals"
              :key="idx"
              class="goal-item"
              :class="{ done: achievedGoals[idx] }"
            >
              <span class="goal-check">
                <Check :size="12" :stroke-width="3" />
              </span>
              <span>{{ goalText }}</span>
            </li>
          </ul>
        </div>

        <!-- One-sentence Core Takeaway -->
        <div v-if="lesson.takeaway" class="takeaway-box">
          <Lightbulb :size="14" class="take-ic" />
          <span>{{ lesson.takeaway }}</span>
        </div>
      </template>

      <!-- TAB 4: 计算 -->
      <template v-else>
        <div class="telemetry-strip">
          <div class="sum-cell">
            <span class="sum-k">标称/节点电压</span>
            <span class="sum-v mono">{{ snapshot.voltageV }} V</span>
          </div>
          <div class="sum-cell">
            <span class="sum-k">仿真电流</span>
            <span class="sum-v mono">{{ snapshot.currentA.toFixed(2) }} A</span>
          </div>
          <div class="sum-cell">
            <span class="sum-k">模型功率</span>
            <span class="sum-v mono">{{ snapshot.powerW }} W</span>
          </div>
        </div>

        <div class="math-list">
          <div v-for="m in snapshot.maths" :key="m.title" class="hiw-section math-item">
            <div class="math-title">{{ m.title }}</div>
            <div class="math-formula mono">{{ m.formula }}</div>
            <div class="math-sub mono">{{ m.substitution }}</div>
            <div class="math-res mono">= {{ m.result }}</div>
            <p v-if="m.note" class="math-note">{{ m.note }}</p>
          </div>
        </div>

        <p class="sim-disclaimer">
          说明：以上参数基于 230 V / 50 Hz 教学简化仿真模型计算，用于直观展示物理规律与量级对比。
        </p>
      </template>
    </div>

    <!-- Sticky Bottom Pagination -->
    <footer class="hiw-inspector-foot">
      <button
        type="button"
        class="nav-btn"
        :disabled="lesson.index <= 1"
        @click="emit('prev')"
      >
        <ChevronLeft :size="15" />
        <span>上一课</span>
      </button>

      <span class="page-counter mono">{{ lesson.index }} / {{ totalLessons }}</span>

      <button
        type="button"
        class="nav-btn"
        :disabled="lesson.index >= totalLessons"
        @click="emit('next')"
      >
        <span>下一课</span>
        <ChevronRight :size="15" />
      </button>
    </footer>
  </aside>
</template>

<style scoped>
.hiw-inspector {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--bg-surface);
  border-left: 1px solid var(--border);
}

.hiw-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.tab-btn {
  border: none;
  background: transparent;
  padding: 11px 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
  border-bottom: 2px solid transparent;
  transition: all 0.16s ease;
}

.tab-btn:hover {
  color: var(--text-primary);
}

.tab-btn.active {
  color: var(--accent);
  border-bottom-color: var(--accent);
}

.hiw-info-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 16px 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.lesson-intro {
  padding-bottom: 6px;
}

.intro-title {
  margin: 0 0 6px 0;
  font-size: 18.5px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.3;
  letter-spacing: -0.01em;
}

.intro-question {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.body-text {
  margin: 0;
  font-size: 14px;
  line-height: 1.65;
  color: var(--text-primary);
}

.key-points {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--text-primary);
}

/* Goals */
.goals-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.goals-head .hiw-section-title {
  margin-bottom: 0;
}

.goals-count {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-muted);
}

.goals-count.done {
  color: var(--wire-earth);
}

.goals-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.goal-item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--text-secondary);
}

.goal-item.done {
  color: var(--text-primary);
}

.goal-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-top: 2px;
  border: 1.5px solid var(--border-strong);
  color: transparent;
  transition: all 0.22s ease;
}

.goal-item.done .goal-check {
  background: var(--wire-earth);
  border-color: var(--wire-earth);
  color: #fff;
  transform: scale(1.04);
}

/* One-sentence Takeaway */
.takeaway-box {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-page);
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--text-secondary);
}

.take-ic {
  color: var(--accent);
  margin-top: 2px;
  flex-shrink: 0;
}

/* Parts Diagnostics */
.parts-list {
  display: flex;
  flex-direction: column;
}

.part-row {
  padding: 12px 6px;
  border-bottom: 1px solid var(--border);
  border-radius: var(--radius-sm);
  transition: background 0.15s ease;
}

.part-row:last-child {
  border-bottom: none;
}

.part-row.clickable {
  cursor: pointer;
}

.part-row.clickable:hover,
.part-row.active {
  background: var(--bg-page);
}

.part-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.part-name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.focus-ic {
  color: var(--text-muted);
}

.part-row.clickable:hover .focus-ic {
  color: var(--accent);
}

.part-role {
  font-size: 12px;
  color: var(--text-muted);
}

.part-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 6px;
  white-space: nowrap;
  background: var(--idle-bg);
  color: var(--idle-text);
}

.part-badge.tone-ok {
  background: var(--ok-bg);
  color: var(--ok-text);
}

.part-badge.tone-warn {
  background: var(--warn-bg);
  color: var(--warn-text);
}

.part-badge.tone-danger {
  background: var(--danger-bg);
  color: var(--danger-text);
}

.part-detail {
  margin: 6px 0 0 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--text-secondary);
}

/* Maths */
.telemetry-strip {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 10px 8px;
  border-radius: var(--radius-sm);
  background: var(--bg-page);
  text-align: center;
}

.sum-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.sum-k {
  font-size: 11px;
  color: var(--text-muted);
}

.sum-v {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
}

.math-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.math-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.math-formula {
  font-size: 13px;
  font-weight: 700;
  color: var(--accent);
}

.math-sub {
  font-size: 12px;
  color: var(--text-secondary);
}

.math-res {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ok-text);
}

.math-note {
  margin: 3px 0 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-muted);
}

.sim-disclaimer {
  margin: 4px 0 0 0;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--text-muted);
}

/* Sticky Pagination Footer */
.hiw-inspector-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}

.nav-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 11px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-primary);
  font-size: 12.5px;
  font-weight: 600;
  transition: all 0.15s ease;
}

.nav-btn:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--wire-live-soft);
}

.nav-btn:disabled {
  opacity: 0.36;
  cursor: not-allowed;
}

.page-counter {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
}

@media (max-width: 960px) {
  .hiw-inspector {
    height: auto;
    border-left: none;
    border-top: 1px solid var(--border);
  }
  .hiw-info-body {
    overflow: visible;
  }
}
</style>
