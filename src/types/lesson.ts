export type ThemeMode = 'light' | 'dark';
export type StatusTone = 'idle' | 'ok' | 'warn' | 'danger';
export type InspectorTab = 'overview' | 'parts' | 'circuit' | 'maths';
export type AnnotationLevel = 'off' | 'basic' | 'detailed';
export type CameraPreset = 'default' | 'top' | 'front' | 'fit';

export type ControlValue = boolean | number | string;
export type ControlState = Record<string, ControlValue>;
export type RuntimeState = Record<string, number | boolean | string>;

export interface ToggleControlDef {
  id: string;
  label: string;
  kind: 'toggle';
  offLabel?: string;
  onLabel?: string;
  quick?: boolean;
  tone?: 'default' | 'danger' | 'ok';
}

export interface SegmentedControlDef {
  id: string;
  label: string;
  kind: 'segmented';
  options: Array<{ value: string; label: string }>;
  quick?: boolean;
}

export interface SliderControlDef {
  id: string;
  label: string;
  kind: 'slider';
  min: number;
  max: number;
  step: number;
  unit?: string;
  quick?: boolean;
}

export interface ActionControlDef {
  id: string;
  label: string;
  kind: 'action';
  buttonLabel: string;
  tone?: 'default' | 'primary' | 'danger';
  quick?: boolean;
}

export type ControlDef =
  | ToggleControlDef
  | SegmentedControlDef
  | SliderControlDef
  | ActionControlDef;

export interface TelemetryPill {
  label: string;
  value: string;
  tone?: StatusTone;
}

export interface PartDiagnostic {
  id?: string;
  name: string;
  role: string;
  status: string;
  tone: StatusTone;
  detail: string;
}

export interface MathFormula {
  title: string;
  formula: string;
  substitution: string;
  result: string;
  note?: string;
}

export interface AnnotationAnchor {
  id: string;
  label: string;
  detail?: string;
  partId?: string;
  kind?: 'callout' | 'badge';
  hidden?: boolean;
  offsetY?: number;
  priority?: 'primary' | 'secondary';
  position: [number, number, number];
  tone?: 'live' | 'neutral' | 'earth' | 'accent' | 'danger';
}

export interface ProjectedAnnotation {
  id: string;
  label: string;
  detail?: string;
  partId?: string;
  kind: 'callout' | 'badge';
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  visible: boolean;
  faded?: boolean;
  tone: 'live' | 'neutral' | 'earth' | 'accent' | 'danger';
}

export interface GuideStep {
  title: string;
  hint: string;
  check: (controls: ControlState, snapshot: SimSnapshot) => boolean;
}

export interface SchematicState {
  archetype:
    | 'single-lamp'
    | 'dual-lamp'
    | 'plug-wire'
    | 'extension-lead'
    | 'house-feeder'
    | 'ceiling-rose'
    | 'socket-spur'
    | 'energy-meter'
    | 'consumer-unit'
    | 'fault-types'
    | 'fuse-link'
    | 'mcb-breaker'
    | 'rcd-core'
    | 'earthing-fault'
    | 'trip-hunt'
    | 'two-way'
    | 'three-way'
    | 'timer-lamp'
    | 'pir-sensor'
    | 'dimmer-phase'
    | 'electromagnet'
    | 'dc-motor'
    | 'fan-choke'
    | 'water-tank'
    | 'sliding-gate'
    | 'transformer'
    | 'doorbell'
    | 'thermostat'
    | 'toaster'
    | 'hot-water'
    | 'incubator'
    | 'fridge'
    | 'aircon'
    | 'solar-lamp'
    | 'solar-roof'
    | 'ups-cutover'
    | 'generator-interlock';
  badge?: string;
  liveOn?: boolean;
  neutralOn?: boolean;
  earthOn?: boolean;
  flowActive?: boolean;
  fault?: boolean;
  tripped?: boolean;
  voltageText?: string;
  currentText?: string;
  powerText?: string;
  extra?: Record<string, number | boolean | string>;
}

export interface SimSnapshot {
  voltageV: number;
  currentA: number;
  powerW: number;
  energized: boolean;
  fault?: boolean;
  extraPills?: TelemetryPill[];
  status: {
    tone: StatusTone;
    text: string;
  };
  parts: PartDiagnostic[];
  maths: MathFormula[];
  goalsMet: [boolean, boolean, boolean];
  schematic: SchematicState;
  scene: Record<string, unknown>;
}

export interface ChapterMeta {
  id: string;
  number: number;
  title: string;
  subtitle: string;
}

export interface LessonDefinition {
  index: number;
  chapterId: string;
  slug: string;
  title: string;
  subtitle: string;
  lede: string;
  question?: string;
  takeaway?: string;
  dynamicSim?: boolean;
  supportsCutaway?: boolean;
  overview: {
    summary: string;
    howToInteract: string;
    keyPoints: string[];
  };
  goals: [string, string, string];
  guideSteps?: GuideStep[];
  controls: ControlDef[];
  defaultControls: ControlState;
  initialRuntime?: () => RuntimeState;
  onAction?: (actionId: string, controls: ControlState, runtime: RuntimeState) => void;
  sceneType: string;
  simulate: (
    controls: ControlState,
    runtime: RuntimeState,
    dt: number,
    elapsed: number,
  ) => SimSnapshot;
}

export interface SceneController {
  group: import('three').Group;
  annotations: AnnotationAnchor[];
  partMap?: Record<string, import('three').Object3D>;
  wireGroups?: Record<string, import('three').Object3D[]>;
  supportsCutaway?: boolean;
  cameraDir?: [number, number, number];
  cameraPos?: [number, number, number];
  cameraTarget?: [number, number, number];
  update: (
    sceneState: Record<string, unknown>,
    elapsed: number,
    dt: number,
    options?: { cutaway?: boolean; highlightedPart?: string | null; highlightedWire?: string | null; reducedMotion?: boolean },
  ) => void;
  dispose?: () => void;
}
