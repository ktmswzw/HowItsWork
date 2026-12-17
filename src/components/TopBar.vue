<script setup lang="ts">
import { Maximize2, Minimize2, Moon, PanelLeft, PanelRight, Sun } from 'lucide-vue-next';
import type { ChapterMeta, LessonDefinition, SimSnapshot, ThemeMode } from '@/types/lesson';

defineProps<{
  lesson: LessonDefinition;
  chapter: ChapterMeta;
  totalLessons: number;
  snapshot: SimSnapshot;
  theme: ThemeMode;
  drawerOpen: boolean;
  inspectorOpen: boolean;
  focusMode: boolean;
}>();

const emit = defineEmits<{
  toggleDrawer: [];
  toggleInspector: [];
  toggleFocus: [];
  toggleTheme: [];
}>();
</script>

<template>
  <header class="hiw-topbar">
    <div class="bar-left">
      <div class="brand">
        <span class="brand-icon" aria-hidden="true">
          <!-- Prototype Hexagon-Lightning Emblem -->
          <svg viewBox="0 0 36 36" width="28" height="28">
            <polygon
              points="18,2.5 31.5,10.2 31.5,25.8 18,33.5 4.5,25.8 4.5,10.2"
              fill="var(--bg-elevated)"
              stroke="var(--ink)"
              stroke-width="2.4"
              stroke-linejoin="round"
            />
            <path d="M19.8 8.5L12.5 19.2h5.2L15.6 27.5L23.8 16.5h-5.3L19.8 8.5z" fill="var(--ink)" />
          </svg>
        </span>
        <div class="brand-copy">
          <span class="brand-name">家庭电路实验室</span>
          <span class="brand-sub">合闸 · 跳闸 · 懂原理</span>
        </div>
      </div>

      <span class="sep" />

      <button
        type="button"
        class="icon-text-btn"
        :class="{ active: drawerOpen }"
        title="展开或收起左侧课程目录"
        @click="emit('toggleDrawer')"
      >
        <PanelLeft :size="15" />
        <span class="btn-lbl">课程</span>
      </button>

      <div class="breadcrumb">
        <span class="crumb-ch">{{ chapter.title }}</span>
        <span class="crumb-slash">/</span>
        <h1 class="lesson-title">{{ lesson.title }}</h1>
        <span class="lesson-pos mono">第 {{ lesson.index }}/{{ totalLessons }} 课</span>
      </div>
    </div>

    <div class="bar-right">
      <!-- Compact unified instrument meter bar -->
      <div
        class="meter-strip mono"
        :class="{
          active: snapshot.energized && !snapshot.fault,
          fault: snapshot.fault,
        }"
        aria-label="实时电气仪表读数"
      >
        <span class="m-item">
          <i class="m-dot" />
          {{ snapshot.voltageV }} V
        </span>
        <span class="m-div" />
        <span class="m-item">{{ snapshot.currentA.toFixed(2) }} A</span>
        <span class="m-div" />
        <span class="m-item">{{ snapshot.powerW }} W</span>
        <template v-for="extra in (snapshot.extraPills ?? []).slice(0, 1)" :key="extra.label">
          <span class="m-div extra-m" />
          <span class="m-item extra-m" :class="`tone-${extra.tone ?? 'idle'}`">
            {{ extra.value }}
          </span>
        </template>
      </div>

      <button
        type="button"
        class="tool-btn"
        :class="{ active: focusMode }"
        :title="focusMode ? '退出专注模式' : '专注模式（隐藏左右面板）'"
        @click="emit('toggleFocus')"
      >
        <Minimize2 v-if="focusMode" :size="15" />
        <Maximize2 v-else :size="15" />
      </button>

      <button
        type="button"
        class="tool-btn hide-mobile"
        :class="{ active: inspectorOpen }"
        title="展开或收起右侧教学栏"
        @click="emit('toggleInspector')"
      >
        <PanelRight :size="15" />
      </button>

      <button
        type="button"
        class="tool-btn"
        :title="theme === 'light' ? '切换暗色主题' : '切换亮色主题'"
        @click="emit('toggleTheme')"
      >
        <Moon v-if="theme === 'light'" :size="15" />
        <Sun v-else :size="15" />
      </button>
    </div>
  </header>
</template>

<style scoped>
.hiw-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 56px;
  padding: 0 16px;
  background: var(--bg-page);
  border-bottom: 1px solid var(--border);
  z-index: 25;
  flex-shrink: 0;
}

.bar-left,
.bar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex-shrink: 0;
}

.brand-icon {
  display: inline-flex;
  align-items: center;
}

.brand-copy {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.brand-name {
  font-size: 14.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--text-primary);
}

.brand-sub {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.16em;
  color: var(--text-muted);
}

.sep {
  width: 1px;
  height: 18px;
  background: var(--border);
  flex-shrink: 0;
}

.icon-text-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  font-size: 12.5px;
  font-weight: 600;
  background: transparent;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  transition: all 0.16s ease;
  white-space: nowrap;
}

.icon-text-btn:hover,
.icon-text-btn.active {
  background: var(--bg-subtle);
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.crumb-ch {
  font-size: 12.5px;
  color: var(--text-muted);
  white-space: nowrap;
}

.crumb-slash {
  color: var(--border-strong);
  font-size: 12px;
}

.lesson-title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lesson-pos {
  font-size: 11.5px;
  color: var(--text-muted);
  background: var(--bg-subtle);
  padding: 2px 7px;
  border-radius: 6px;
  white-space: nowrap;
}

/* Prototype Dark Instrument Readout Capsule */
.meter-strip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px;
  font-size: 12px;
  font-weight: 700;
  border-radius: var(--radius-pill);
  background: #1a1f2c;
  border: 1.5px solid #1c1a17;
  color: #f8f5ec;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.meter-strip.active {
  background: #1a1f2c;
  border-color: var(--accent);
  color: #fff6d6;
}

.meter-strip.fault {
  background: #8f1d1d;
  border-color: #ef4444;
  color: #fff;
}

.m-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.m-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--wire-idle);
}

.meter-strip.active .m-dot {
  background: var(--wire-earth);
}

.meter-strip.fault .m-dot {
  background: var(--wire-fault);
}

.m-div {
  width: 1px;
  height: 12px;
  background: currentColor;
  opacity: 0.22;
}

.tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-secondary);
  transition: all 0.16s ease;
}

.tool-btn:hover,
.tool-btn.active {
  background: var(--bg-subtle);
  color: var(--text-primary);
  border-color: var(--border-strong);
}

@media (max-width: 1024px) {
  .crumb-ch,
  .crumb-slash,
  .extra-m {
    display: none;
  }
}

@media (max-width: 960px) {
  .hiw-topbar {
    height: auto;
    min-height: 50px;
    padding: 8px 12px;
    flex-wrap: wrap;
  }
  .brand-name,
  .sep,
  .lesson-pos,
  .hide-mobile {
    display: none;
  }
  .meter-strip {
    padding: 4px 9px;
    font-size: 12px;
  }
}
</style>
