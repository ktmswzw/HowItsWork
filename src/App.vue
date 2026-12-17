<script setup lang="ts">
import { ref } from 'vue';
import { useWorkbench } from '@/composables/useWorkbench';
import TopBar from '@/components/TopBar.vue';
import LessonDrawer from '@/components/LessonDrawer.vue';
import StageViewport from '@/components/StageViewport.vue';
import ChapterStrip from '@/components/ChapterStrip.vue';
import InspectorPanel from '@/components/InspectorPanel.vue';

const stageRef = ref<InstanceType<typeof StageViewport> | null>(null);

const {
  chapters,
  allLessons,
  currentLesson,
  currentChapter,
  currentSlug,
  theme,
  activeTab,
  drawerOpen,
  inspectorOpen,
  focusMode,
  cutawayMode,
  annotationLevel,
  highlightedPart,
  highlightedWire,
  activeGuideStep,
  guideDismissed,
  completedSlugs,
  controls,
  snapshot,
  achievedGoals,
  goalsDoneCount,
  selectLesson,
  goPrev,
  goNext,
  setControl,
  triggerAction,
  handleSceneInteract,
  resetCircuit,
  toggleTheme,
  toggleFocusMode,
  cycleAnnotationLevel,
} = useWorkbench();

function handleFocusPart(partId: string): void {
  highlightedPart.value = partId;
  stageRef.value?.focusPart(partId);
}
</script>

<template>
  <div class="hiw-app">
    <TopBar
      :lesson="currentLesson"
      :chapter="currentChapter"
      :total-lessons="allLessons.length"
      :snapshot="snapshot"
      :theme="theme"
      :drawer-open="drawerOpen"
      :inspector-open="inspectorOpen"
      :focus-mode="focusMode"
      @toggle-drawer="drawerOpen = !drawerOpen"
      @toggle-inspector="inspectorOpen = !inspectorOpen"
      @toggle-focus="toggleFocusMode"
      @toggle-theme="toggleTheme"
    />

    <main
      class="hiw-workspace"
      :class="{
        'has-left': drawerOpen,
        'has-right': inspectorOpen,
      }"
    >
      <LessonDrawer
        :open="drawerOpen"
        :chapters="chapters"
        :lessons="allLessons"
        :current-slug="currentSlug"
        :completed-slugs="completedSlugs"
        @close="drawerOpen = false"
        @select="selectLesson"
      />

      <StageViewport
        ref="stageRef"
        :lesson="currentLesson"
        :controls="controls"
        :snapshot="snapshot"
        :theme="theme"
        :cutaway-mode="cutawayMode"
        :annotation-level="annotationLevel"
        :highlighted-part="highlightedPart"
        :highlighted-wire="highlightedWire"
        :active-guide-step="activeGuideStep"
        @cycle-annotation="cycleAnnotationLevel"
        @toggle-cutaway="cutawayMode = !cutawayMode"
        @dismiss-guide="guideDismissed = true"
        @reset-circuit="resetCircuit"
        @scene-interact="handleSceneInteract"
        @set-control="setControl"
        @trigger-action="triggerAction"
      >
        <template #bottom-strip>
          <ChapterStrip
            :chapter="currentChapter"
            :lessons="allLessons"
            :current-slug="currentSlug"
            :completed-slugs="completedSlugs"
            @select="selectLesson"
          />
        </template>
      </StageViewport>

      <InspectorPanel
        :open="inspectorOpen"
        :lesson="currentLesson"
        :total-lessons="allLessons.length"
        :active-tab="activeTab"
        :snapshot="snapshot"
        :achieved-goals="achievedGoals"
        :goals-done-count="goalsDoneCount"
        :highlighted-part="highlightedPart"
        @update:active-tab="activeTab = $event"
        @focus-part="handleFocusPart"
        @hover-part="highlightedPart = $event"
        @hover-wire="highlightedWire = $event"
        @prev="goPrev"
        @next="goNext"
      />
    </main>
  </div>
</template>
