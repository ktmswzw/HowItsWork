<script setup lang="ts">
import { computed } from 'vue';
import { Check, ChevronRight } from 'lucide-vue-next';
import type { ChapterMeta, LessonDefinition } from '@/types/lesson';

const props = defineProps<{
  chapter: ChapterMeta;
  lessons: LessonDefinition[];
  currentSlug: string;
  completedSlugs: Set<string>;
}>();

const emit = defineEmits<{
  select: [slug: string];
}>();

const chapterLessons = computed(() =>
  props.lessons.filter((l) => l.chapterId === props.chapter.id),
);

function thumbKind(slug: string): string {
  if (slug === 'light-a-lamp') return 'bulb';
  if (slug === 'second-lamp') return 'dual-bulb';
  if (slug === 'wire-a-plug') return 'plug';
  if (slug === 'lead-load') return 'strip';
  if (slug === 'follow-power' || slug === 'solar-roof') return 'house';
  if (slug === 'board-tour' || slug === 'trip-hunt') return 'db';
  if (slug === 'two-way' || slug === 'three-switches') return 'stairs';
  if (slug === 'fan-speed') return 'fan';
  if (slug === 'solar-lamp') return 'solar';
  if (slug === 'power-cut') return 'relay';
  if (slug === 'generator') return 'gen';
  if (slug === 'transformer') return 'xfmr';
  if (slug === 'magnet' || slug === 'motor' || slug === 'doorbell') return 'coil';
  if (slug === 'fuse' || slug === 'trip-switch' || slug === 'rcd' || slug === 'faults' || slug === 'earthing') return 'breaker';
  return 'circuit';
}
</script>

<template>
  <div class="chapter-strip" aria-label="本章课程卡片导航">
    <div class="strip-head">
      <span class="strip-label">
        当前章节：<strong>第 {{ chapter.number }} 章 · {{ chapter.title }}</strong>
      </span>
      <span class="strip-count mono">{{ chapterLessons.length }} 课</span>
    </div>

    <div class="strip-cards">
      <button
        v-for="(item, idx) in chapterLessons"
        :key="item.slug"
        type="button"
        class="strip-card"
        :class="{ active: item.slug === currentSlug, done: completedSlugs.has(item.slug) }"
        @click="emit('select', item.slug)"
      >
        <!-- Crisp Hand-Inked Technical Miniature Illustration -->
        <span class="card-thumb" aria-hidden="true">
          <svg v-if="thumbKind(item.slug) === 'bulb'" viewBox="0 0 44 34" width="38" height="30">
            <rect x="7" y="24" width="30" height="6" rx="1.5" fill="#c9965c" stroke="#1c1a17" stroke-width="1.6" />
            <rect x="17" y="19" width="10" height="6" fill="#d9a84c" stroke="#1c1a17" stroke-width="1.5" />
            <circle cx="22" cy="12" r="7.5" fill="#fff3b0" stroke="#1c1a17" stroke-width="1.7" />
            <path d="M19 14c1-3 5-3 6 0" fill="none" stroke="#c9681e" stroke-width="1.4" />
          </svg>
          <svg v-else-if="thumbKind(item.slug) === 'dual-bulb'" viewBox="0 0 44 34" width="38" height="30">
            <rect x="3" y="24" width="17" height="5" rx="1" fill="#c9965c" stroke="#1c1a17" stroke-width="1.5" />
            <rect x="24" y="24" width="17" height="5" rx="1" fill="#c9965c" stroke="#1c1a17" stroke-width="1.5" />
            <circle cx="11.5" cy="15" r="5.5" fill="#fff3b0" stroke="#1c1a17" stroke-width="1.5" />
            <circle cx="32.5" cy="15" r="5.5" fill="#fff3b0" stroke="#1c1a17" stroke-width="1.5" />
            <path d="M17 21h10" stroke="#c9681e" stroke-width="2" />
          </svg>
          <svg v-else-if="thumbKind(item.slug) === 'plug'" viewBox="0 0 44 34" width="38" height="30">
            <rect x="8" y="5" width="28" height="24" rx="4" fill="#f2ebdb" stroke="#1c1a17" stroke-width="1.7" />
            <rect x="20" y="8" width="4" height="6" fill="#d9a84c" stroke="#1c1a17" stroke-width="1.2" />
            <rect x="12" y="16" width="4" height="5" fill="#2b6cb0" stroke="#1c1a17" stroke-width="1.2" />
            <rect x="28" y="16" width="4" height="5" fill="#c9681e" stroke="#1c1a17" stroke-width="1.2" />
            <line x1="22" y1="14" x2="22" y2="27" stroke="#1f7a68" stroke-width="2" />
          </svg>
          <svg v-else-if="thumbKind(item.slug) === 'house'" viewBox="0 0 44 34" width="38" height="30">
            <polygon points="6,15 22,4 38,15" fill="#646e7a" stroke="#1c1a17" stroke-width="1.6" stroke-linejoin="round" />
            <rect x="9" y="15" width="26" height="15" fill="#f0e7d5" stroke="#1c1a17" stroke-width="1.6" />
            <rect x="13" y="19" width="7" height="6" fill="#ffe072" stroke="#1c1a17" stroke-width="1.3" />
            <rect x="24" y="19" width="7" height="11" fill="#c9965c" stroke="#1c1a17" stroke-width="1.3" />
          </svg>
          <svg v-else-if="thumbKind(item.slug) === 'db'" viewBox="0 0 44 34" width="38" height="30">
            <rect x="12" y="5" width="26" height="24" rx="2" fill="#4b5360" stroke="#1c1a17" stroke-width="1.7" />
            <rect x="4" y="6" width="8" height="22" rx="1" fill="#cfd6de" stroke="#1c1a17" stroke-width="1.5" />
            <rect x="15" y="9" width="5" height="11" fill="#f8f5ec" stroke="#1c1a17" stroke-width="1.1" />
            <rect x="21" y="9" width="5" height="11" fill="#f8f5ec" stroke="#1c1a17" stroke-width="1.1" />
            <rect x="27" y="9" width="5" height="11" fill="#f8f5ec" stroke="#1c1a17" stroke-width="1.1" />
            <rect x="16" y="13" width="3" height="3" fill="#d93838" />
            <line x1="15" y1="25" x2="34" y2="25" stroke="#d9a84c" stroke-width="2.2" />
          </svg>
          <svg v-else-if="thumbKind(item.slug) === 'stairs'" viewBox="0 0 44 34" width="38" height="30">
            <path d="M6 28h32V7" fill="none" stroke="#1c1a17" stroke-width="1.6" />
            <path d="M8 28v-5h6v-5h6v-5h6v-5h10v20z" fill="#d9b17b" stroke="#1c1a17" stroke-width="1.5" stroke-linejoin="round" />
            <circle cx="19" cy="9" r="3" fill="#ffe072" stroke="#1c1a17" stroke-width="1.3" />
          </svg>
          <svg v-else-if="thumbKind(item.slug) === 'solar'" viewBox="0 0 44 34" width="38" height="30">
            <polygon points="8,24 14,9 36,9 30,24" fill="#1e4273" stroke="#1c1a17" stroke-width="1.7" stroke-linejoin="round" />
            <line x1="19" y1="9" x2="14" y2="24" stroke="#dbeafe" stroke-width="1" />
            <line x1="27" y1="9" x2="22" y2="24" stroke="#dbeafe" stroke-width="1" />
            <line x1="11" y1="16.5" x2="33" y2="16.5" stroke="#dbeafe" stroke-width="1" />
            <line x1="15" y1="24" x2="13" y2="30" stroke="#1c1a17" stroke-width="1.8" />
            <line x1="27" y1="24" x2="29" y2="30" stroke="#1c1a17" stroke-width="1.8" />
          </svg>
          <svg v-else-if="thumbKind(item.slug) === 'relay'" viewBox="0 0 44 34" width="38" height="30">
            <rect x="5" y="18" width="34" height="10" rx="1.5" fill="#f2ebdb" stroke="#1c1a17" stroke-width="1.6" />
            <rect x="10" y="9" width="10" height="9" rx="1" fill="#c87236" stroke="#1c1a17" stroke-width="1.5" />
            <line x1="20" y1="14" x2="34" y2="9" stroke="#d9a84c" stroke-width="2.5" stroke-linecap="round" />
            <circle cx="34" cy="9" r="2.2" fill="#1f7a68" stroke="#1c1a17" stroke-width="1.2" />
          </svg>
          <svg v-else-if="thumbKind(item.slug) === 'fan'" viewBox="0 0 44 34" width="38" height="30">
            <circle cx="22" cy="14" r="10" fill="#f2ebdb" stroke="#1c1a17" stroke-width="1.6" />
            <path d="M22 14L17 8M22 14L28 9M22 14L27 20M22 14L16 19" stroke="#1f7a72" stroke-width="2.4" stroke-linecap="round" />
            <circle cx="22" cy="14" r="2.5" fill="#1c1a17" />
            <path d="M22 24v5M14 29h16" stroke="#1c1a17" stroke-width="2" stroke-linecap="round" />
          </svg>
          <svg v-else viewBox="0 0 44 34" width="38" height="30">
            <rect x="6" y="7" width="32" height="20" rx="3" fill="#f2ebdb" stroke="#1c1a17" stroke-width="1.6" />
            <path d="M12 17h6l2.5-5 3 10 2.5-5h6" fill="none" stroke="#c9681e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>

        <span class="card-meta">
          <span class="card-num mono">{{ idx + 1 }}.</span>
          <span class="card-title">{{ item.title }}</span>
        </span>

        <ChevronRight v-if="item.slug === currentSlug" :size="13" class="card-arrow" />
        <span v-if="completedSlugs.has(item.slug)" class="card-done" title="已完成">
          <Check :size="10" :stroke-width="3" />
        </span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.chapter-strip {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 14px 10px;
  background: var(--bg-page);
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}

.strip-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--text-muted);
}

.strip-label strong {
  color: var(--text-primary);
  font-weight: 700;
}

.strip-count {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
}

.strip-cards {
  display: flex;
  align-items: stretch;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 2px;
}

.strip-card {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px 6px 8px;
  min-width: 148px;
  max-width: 210px;
  background: var(--bg-surface);
  border: 1.5px solid var(--border);
  border-radius: 8px;
  text-align: left;
  flex-shrink: 0;
  transition: border-color 0.16s ease, background 0.16s ease, transform 0.14s ease;
}

.strip-card:hover {
  border-color: var(--border-strong);
  background: var(--bg-elevated);
}

.strip-card.active {
  background: var(--bg-elevated);
  border-color: var(--accent);
  box-shadow: 0 2px 6px rgba(31, 122, 114, 0.16);
}

.card-thumb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.card-meta {
  display: flex;
  align-items: baseline;
  gap: 4px;
  min-width: 0;
  flex: 1 1 auto;
}

.card-num {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-muted);
}

.strip-card.active .card-num {
  color: var(--accent);
}

.card-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-arrow {
  color: var(--accent);
  flex-shrink: 0;
}

.card-done {
  position: absolute;
  top: -5px;
  right: -5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--accent);
  color: #fff;
  border: 1.5px solid var(--bg-page);
}
</style>
