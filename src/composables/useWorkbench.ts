import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import type {
  AnnotationLevel,
  ControlState,
  ControlValue,
  InspectorTab,
  RuntimeState,
  SimSnapshot,
  ThemeMode,
} from '@/types/lesson';
import { ALL_LESSONS, CHAPTERS, getLessonBySlug } from '@/lessons';

const STORAGE_COMPLETED = 'hiw_completed_lessons_v1';
const STORAGE_THEME = 'hiw_theme_v1';

function loadCompleted(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_COMPLETED);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((s) => typeof s === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_THEME);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    /* ignore */
  }
  return 'light';
}

function getSlugFromUrl(): string {
  const params = new URLSearchParams(window.location.search);
  return getLessonBySlug(params.get('lesson')).slug;
}

export function useWorkbench() {
  const isDesktop = () => typeof window !== 'undefined' && window.innerWidth > 1100;

  const currentSlug = ref<string>(getSlugFromUrl());
  const theme = ref<ThemeMode>(loadTheme());
  const activeTab = ref<InspectorTab>('circuit');
  const drawerOpen = ref(isDesktop());
  const inspectorOpen = ref(true);
  const cutawayMode = ref(false);
  const annotationLevel = ref<AnnotationLevel>('basic');
  const highlightedPart = ref<string | null>(null);
  const highlightedWire = ref<string | null>(null);
  const guideDismissed = ref(false);
  const completedSlugs = ref<Set<string>>(loadCompleted());

  const currentLesson = computed(() => getLessonBySlug(currentSlug.value));
  const currentChapter = computed(
    () => CHAPTERS.find((c) => c.id === currentLesson.value.chapterId) ?? CHAPTERS[0],
  );
  const currentIndex = computed(() => currentLesson.value.index);
  const focusMode = computed(() => !drawerOpen.value && !inspectorOpen.value);

  const controls = reactive<ControlState>({});
  let runtime: RuntimeState = {};
  const achievedGoals = ref<[boolean, boolean, boolean]>([false, false, false]);
  const snapshot = ref<SimSnapshot>(
    currentLesson.value.simulate(
      { ...currentLesson.value.defaultControls },
      currentLesson.value.initialRuntime ? currentLesson.value.initialRuntime() : {},
      0,
      0,
    ),
  );

  // Lightweight guided step index per lesson
  const guideStepIndex = ref(0);
  const activeGuideStep = computed(() => {
    if (guideDismissed.value) return null;
    const steps = currentLesson.value.guideSteps;
    if (!steps || guideStepIndex.value >= steps.length) return null;
    return steps[guideStepIndex.value];
  });

  function applyThemeDom(t: ThemeMode): void {
    document.documentElement.setAttribute('data-theme', t);
    try {
      localStorage.setItem(STORAGE_THEME, t);
    } catch {
      /* ignore */
    }
  }

  function persistCompleted(): void {
    try {
      localStorage.setItem(STORAGE_COMPLETED, JSON.stringify([...completedSlugs.value]));
    } catch {
      /* ignore */
    }
  }

  function initLessonState(): void {
    const lesson = currentLesson.value;
    Object.keys(controls).forEach((k) => delete controls[k]);
    Object.assign(controls, lesson.defaultControls);
    runtime = lesson.initialRuntime ? lesson.initialRuntime() : {};
    achievedGoals.value = [false, false, false];
    cutawayMode.value = false;
    highlightedPart.value = null;
    highlightedWire.value = null;
    guideStepIndex.value = 0;
    guideDismissed.value = false;
    evaluate(0, 0);
    syncSimLoop();
  }

  function evaluate(dt: number, elapsed: number): void {
    const lesson = currentLesson.value;
    const snap = lesson.simulate(controls, runtime, dt, elapsed);
    snapshot.value = snap;

    // Advance guided steps automatically as user explores
    const steps = lesson.guideSteps;
    if (steps && guideStepIndex.value < steps.length) {
      while (
        guideStepIndex.value < steps.length &&
        steps[guideStepIndex.value].check(controls, snap)
      ) {
        guideStepIndex.value++;
      }
    }

    let changed = false;
    const nextGoals: [boolean, boolean, boolean] = [...achievedGoals.value];
    for (let i = 0; i < 3; i++) {
      if (snap.goalsMet[i] && !nextGoals[i]) {
        nextGoals[i] = true;
        changed = true;
      }
    }
    if (changed) {
      achievedGoals.value = nextGoals;
      if (nextGoals[0] && nextGoals[1] && nextGoals[2]) {
        if (!completedSlugs.value.has(lesson.slug)) {
          const next = new Set(completedSlugs.value);
          next.add(lesson.slug);
          completedSlugs.value = next;
          persistCompleted();
        }
      }
    }
  }

  function selectLesson(slug: string): void {
    const target = getLessonBySlug(slug);
    currentSlug.value = target.slug;
    if (!isDesktop()) {
      drawerOpen.value = false;
    }
    const url = new URL(window.location.href);
    url.searchParams.set('lesson', target.slug);
    window.history.pushState({}, '', url.toString());
  }

  function goPrev(): void {
    const idx = currentLesson.value.index - 1;
    if (idx > 0) selectLesson(ALL_LESSONS[idx - 1].slug);
  }

  function goNext(): void {
    const idx = currentLesson.value.index - 1;
    if (idx < ALL_LESSONS.length - 1) selectLesson(ALL_LESSONS[idx + 1].slug);
  }

  function setControl(id: string, value: ControlValue): void {
    controls[id] = value;
    evaluate(0, simElapsed);
  }

  function triggerAction(actionId: string): void {
    currentLesson.value.onAction?.(actionId, controls, runtime);
    evaluate(0, simElapsed);
  }

  /**
   * Handles 3D raycasted actions:
   * - `toggle:<controlId>` flips boolean control
   * - `set:<controlId>:<value>` sets segmented/string control directly (e.g. fan piano keys!)
   * - `action:<actionId>` fires imperative lesson action
   */
  function handleSceneInteract(rawAction: string): void {
    if (rawAction.startsWith('toggle:')) {
      const id = rawAction.slice('toggle:'.length);
      if (typeof controls[id] === 'boolean') {
        setControl(id, !controls[id]);
      }
    } else if (rawAction.startsWith('set:')) {
      const parts = rawAction.split(':');
      if (parts.length >= 3) {
        const id = parts[1];
        const val = parts.slice(2).join(':');
        setControl(id, val);
      }
    } else if (rawAction.startsWith('action:')) {
      triggerAction(rawAction.slice('action:'.length));
    }
  }

  function resetCircuit(): void {
    initLessonState();
  }

  function toggleTheme(): void {
    theme.value = theme.value === 'light' ? 'dark' : 'light';
  }

  function toggleFocusMode(): void {
    if (focusMode.value) {
      drawerOpen.value = isDesktop();
      inspectorOpen.value = true;
    } else {
      drawerOpen.value = false;
      inspectorOpen.value = false;
    }
  }

  function cycleAnnotationLevel(): void {
    const order: AnnotationLevel[] = ['basic', 'detailed', 'off'];
    const idx = order.indexOf(annotationLevel.value);
    annotationLevel.value = order[(idx + 1) % order.length];
  }

  watch(theme, (t) => applyThemeDom(t), { immediate: true });
  watch(currentSlug, () => initLessonState());

  // Performance Optimization: only run continuous simulation RAF loop for time-dependent lessons!
  let rafId: number | null = null;
  let lastTs = 0;
  let simElapsed = 0;

  function stopSimLoop(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function step(ts: number): void {
    if (!currentLesson.value.dynamicSim) {
      rafId = null;
      return;
    }
    rafId = requestAnimationFrame(step);
    if (document.hidden) {
      lastTs = ts;
      return;
    }
    const dt = Math.max(0, Math.min((ts - lastTs) / 1000, 0.05));
    lastTs = ts;
    simElapsed += dt;
    evaluate(dt, simElapsed);
  }

  function syncSimLoop(): void {
    stopSimLoop();
    if (currentLesson.value.dynamicSim) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(step);
    }
  }

  function handlePopState(): void {
    currentSlug.value = getSlugFromUrl();
  }

  function handleKeydown(ev: KeyboardEvent): void {
    const target = ev.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }
    if (ev.key === '1') activeTab.value = 'overview';
    else if (ev.key === '2') activeTab.value = 'parts';
    else if (ev.key === '3') activeTab.value = 'circuit';
    else if (ev.key === '4') activeTab.value = 'maths';
    else if (ev.key === '[') goPrev();
    else if (ev.key === ']') goNext();
    else if ((ev.key === 'c' || ev.key === 'C') && currentLesson.value.supportsCutaway) {
      cutawayMode.value = !cutawayMode.value;
    }
  }

  onMounted(() => {
    initLessonState();
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeydown);
  });

  onUnmounted(() => {
    stopSimLoop();
    window.removeEventListener('popstate', handlePopState);
    window.removeEventListener('keydown', handleKeydown);
  });

  const goalsDoneCount = computed(() => achievedGoals.value.filter(Boolean).length);

  return {
    chapters: CHAPTERS,
    allLessons: ALL_LESSONS,
    currentLesson,
    currentChapter,
    currentIndex,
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
  };
}
