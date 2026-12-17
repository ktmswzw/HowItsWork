<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { Check, ChevronDown, ChevronRight, Search, X } from 'lucide-vue-next';
import type { ChapterMeta, LessonDefinition } from '@/types/lesson';

const props = defineProps<{
  open: boolean;
  chapters: ChapterMeta[];
  lessons: LessonDefinition[];
  currentSlug: string;
  completedSlugs: Set<string>;
}>();

const emit = defineEmits<{
  close: [];
  select: [slug: string];
}>();

const query = ref('');
const bodyEl = ref<HTMLElement | null>(null);
const collapsedChapters = reactive<Record<string, boolean>>({});

const activeLesson = computed(() => props.lessons.find((l) => l.slug === props.currentSlug));

const grouped = computed(() => {
  const q = query.value.trim().toLowerCase();
  return props.chapters
    .map((ch) => ({
      chapter: ch,
      items: props.lessons.filter(
        (l) =>
          l.chapterId === ch.id &&
          (!q ||
            l.title.toLowerCase().includes(q) ||
            l.subtitle.toLowerCase().includes(q) ||
            String(l.index) === q),
      ),
    }))
    .filter((g) => g.items.length > 0);
});

const completedCount = computed(() => props.completedSlugs.size);
const pct = computed(() => Math.round((completedCount.value / props.lessons.length) * 100));

function toggleChapter(chId: string): void {
  collapsedChapters[chId] = !collapsedChapters[chId];
}

watch(
  () => props.currentSlug,
  async () => {
    const chId = activeLesson.value?.chapterId;
    if (chId) collapsedChapters[chId] = false;
    await nextTick();
    const activeRow = bodyEl.value?.querySelector<HTMLElement>('.lesson-row.active');
    activeRow?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  },
  { immediate: true },
);
</script>

<template>
  <div v-if="open" class="mobile-backdrop" @click="emit('close')" />

  <aside v-show="open" class="curriculum-sidebar" aria-label="课程目录">
    <div class="sidebar-head">
      <div class="head-top">
        <span class="sidebar-title">学习进度</span>
        <div class="head-right">
          <span class="done-counter mono">已完成 {{ completedCount }}/{{ lessons.length }}</span>
          <button type="button" class="close-btn" aria-label="关闭目录" @click="emit('close')">
            <X :size="15" />
          </button>
        </div>
      </div>
      <div class="progress-track">
        <div class="progress-fill" :style="{ width: `${pct}%` }" />
      </div>
      <div class="search-wrap">
        <Search :size="13" class="search-icon" />
        <input
          v-model="query"
          type="text"
          class="search-input"
          placeholder="搜索课程或编号..."
        />
      </div>
    </div>

    <div ref="bodyEl" class="sidebar-body">
      <div v-for="group in grouped" :key="group.chapter.id" class="chapter-block">
        <button
          type="button"
          class="chapter-btn"
          @click="toggleChapter(group.chapter.id)"
        >
          <ChevronRight v-if="collapsedChapters[group.chapter.id] && !query" :size="13" />
          <ChevronDown v-else :size="13" />
          <span class="ch-name">{{ group.chapter.number }}. {{ group.chapter.title }}</span>
        </button>

        <div v-show="!collapsedChapters[group.chapter.id] || Boolean(query)" class="chapter-items">
          <button
            v-for="item in group.items"
            :key="item.slug"
            type="button"
            class="lesson-row"
            :class="{
              active: item.slug === currentSlug,
              done: completedSlugs.has(item.slug),
            }"
            :title="item.subtitle"
            @click="emit('select', item.slug)"
          >
            <span class="row-num mono">{{ String(item.index).padStart(2, '0') }}</span>
            <span class="row-title">{{ item.title }}</span>
            <span v-if="completedSlugs.has(item.slug)" class="row-done" title="已完成">
              <Check :size="13" :stroke-width="2.8" />
            </span>
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.mobile-backdrop {
  display: none;
}

.curriculum-sidebar {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border);
  overflow: hidden;
  z-index: 15;
}

.sidebar-head {
  padding: 12px 12px 10px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.head-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sidebar-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-secondary);
}

.head-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.done-counter {
  font-size: 12px;
  font-weight: 600;
  color: var(--wire-earth);
}

.close-btn {
  display: none;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--bg-subtle);
  color: var(--text-secondary);
}

.progress-track {
  height: 4px;
  margin-top: 7px;
  background: var(--bg-subtle);
  border-radius: 999px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--wire-earth);
  transition: width 0.25s ease;
}

.search-wrap {
  position: relative;
  margin-top: 9px;
}

.search-icon {
  position: absolute;
  left: 9px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
}

.search-input {
  width: 100%;
  padding: 6px 9px 6px 28px;
  font-size: 12.5px;
  background: var(--bg-page);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  outline: none;
  transition: border-color 0.16s ease;
}

.search-input:focus {
  border-color: var(--accent);
}

.sidebar-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 8px 8px 20px;
}

.chapter-block {
  margin-bottom: 8px;
}

.chapter-btn {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 6px;
  border: none;
  background: transparent;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  text-align: left;
  border-radius: 6px;
}

.chapter-btn:hover {
  color: var(--text-primary);
  background: var(--bg-page);
}

.chapter-items {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin-top: 2px;
}

.lesson-row {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
  padding: 7px 10px 7px 12px;
  border-radius: var(--radius-sm);
  border: none;
  background: transparent;
  transition: background 0.15s ease, color 0.15s ease;
}

.lesson-row:hover {
  background: var(--bg-page);
}

/* Prototype manual active row: crisp white card paper + teal accent border */
.lesson-row.active {
  background: var(--bg-elevated);
  border: 1px solid var(--accent);
  box-shadow: var(--shadow-sm);
}

.lesson-row.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 5px;
  bottom: 5px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--accent);
}

.row-num {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-muted);
  min-width: 18px;
  flex-shrink: 0;
}

.lesson-row.active .row-num {
  color: var(--accent);
}

.row-title {
  flex: 1 1 auto;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lesson-row.active .row-title {
  font-weight: 600;
  color: var(--accent);
}

.row-done {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  border-radius: 50%;
  background: var(--ok-bg);
  color: var(--wire-earth);
  flex-shrink: 0;
}

@media (max-width: 1100px) {
  .mobile-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.34);
    backdrop-filter: blur(2px);
    z-index: 45;
  }

  .curriculum-sidebar {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    width: min(296px, 86vw);
    z-index: 50;
    box-shadow: var(--shadow-lg);
  }

  .close-btn {
    display: inline-flex;
  }
}
</style>
