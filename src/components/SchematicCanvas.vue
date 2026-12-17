<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { Maximize2, X } from 'lucide-vue-next';
import type { SchematicState } from '@/types/lesson';

const props = defineProps<{
  schematic: SchematicState;
  inModal?: boolean;
}>();

const emit = defineEmits<{
  hoverWire: [kind: string | null];
}>();

const zoomed = ref(false);

function handleEsc(ev: KeyboardEvent): void {
  if (ev.key === 'Escape') zoomed.value = false;
}

watch(zoomed, (open) => {
  if (open) window.addEventListener('keydown', handleEsc);
  else window.removeEventListener('keydown', handleEsc);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleEsc);
});

const liveColor = computed(() => {
  if (props.schematic.fault) return 'var(--wire-fault)';
  return props.schematic.liveOn ? 'var(--wire-live)' : 'var(--wire-idle)';
});

const neutralColor = computed(() =>
  props.schematic.neutralOn && props.schematic.flowActive
    ? 'var(--wire-neutral)'
    : props.schematic.neutralOn
      ? '#6b8cc7'
      : 'var(--wire-idle)',
);

const earthColor = computed(() =>
  props.schematic.earthOn ? 'var(--wire-earth)' : 'var(--wire-idle)',
);

const isFlowing = computed(() => Boolean(props.schematic.flowActive));
const extra = computed(() => props.schematic.extra ?? {});

const isDualLamp = computed(() => props.schematic.archetype === 'dual-lamp');
const isFanChoke = computed(() => props.schematic.archetype === 'fan-choke');
const isTwoOrThreeWay = computed(
  () => props.schematic.archetype === 'two-way' || props.schematic.archetype === 'three-way',
);
const isRcdCore = computed(() => props.schematic.archetype === 'rcd-core');
const isMultiBranch = computed(() =>
  ['house-feeder', 'consumer-unit', 'trip-hunt'].includes(props.schematic.archetype),
);
const isTransformer = computed(() => props.schematic.archetype === 'transformer');
const isSolarOrBackup = computed(() =>
  ['solar-lamp', 'solar-roof', 'ups-cutover', 'generator-interlock'].includes(
    props.schematic.archetype,
  ),
);
const isDC = computed(
  () =>
    props.schematic.archetype === 'electromagnet' ||
    props.schematic.archetype === 'dc-motor',
);
const isMotorOrCoil = computed(() =>
  ['electromagnet', 'dc-motor', 'fan-choke', 'water-tank', 'sliding-gate', 'doorbell'].includes(
    props.schematic.archetype,
  ),
);
const isThermal = computed(() =>
  ['thermostat', 'toaster', 'hot-water', 'incubator', 'fridge', 'aircon'].includes(
    props.schematic.archetype,
  ),
);

const centerBlockLabel = computed(() => {
  const map: Record<string, string> = {
    'single-lamp': '墙壁开关',
    'plug-wire': '13A 保险管',
    'extension-lead': '13A 插线板',
    'ceiling-rose': '吸顶接线盒',
    'socket-spur': '并联分支',
    'energy-meter': 'kWh 电度表',
    'fault-types': 'MCB + RCD',
    'fuse-link': '10A 熔断丝',
    'mcb-breaker': '热/磁双脱扣',
    'earthing-fault': '空开 + PE',
    'timer-lamp': '气动延时',
    'pir-sensor': 'PIR + 光敏',
    'dimmer-phase': extra.value.mode === 'triac' ? 'TRIAC 斩波' : '电阻分压',
    electromagnet: '铁芯线圈',
    'dc-motor': '换向器电刷',
    'water-tank': '浮球滞回',
    'sliding-gate': '左右限位',
    doorbell: '自断触点',
    thermostat: '双金属温控',
    toaster: '电磁吸合',
    'hot-water': '时钟 ∧ 温控',
    incubator: 'PWM 占空比',
    fridge: '反作用温控',
    aircon: extra.value.inverter ? '变频逆变器' : '定频继电器',
  };
  return map[props.schematic.archetype] ?? '控制单元';
});

const loadSymbolLabel = computed(() => {
  if (isMotorOrCoil.value) return 'M';
  if (isThermal.value) return 'R';
  return '×';
});

const sourceTopLabel = computed(() => {
  if (props.schematic.archetype === 'solar-lamp' || props.schematic.archetype === 'solar-roof') {
    return '光伏 PV';
  }
  if (isDC.value) return '直流源';
  return '市电';
});

const sourceSubLabel = computed(() => {
  if (isSolarOrBackup.value) return 'DC / AC';
  if (isDC.value) return 'DC 直流';
  return '50 Hz AC';
});
</script>

<template>
  <div class="hiw-schematic-wrap">
    <div class="hiw-schematic-box">
      <div class="sch-top-bar">
        <span
          v-if="schematic.badge"
          class="hiw-sch-badge"
          :class="{
            danger: schematic.fault || schematic.tripped,
            ok: !schematic.fault && !schematic.tripped && isFlowing,
          }"
        >
          {{ schematic.badge }}
        </span>
        <button
          v-if="!inModal"
          type="button"
          class="zoom-btn"
          title="放大查看电路原理图"
          @click="zoomed = true"
        >
          <Maximize2 :size="13" />
        </button>
      </div>

      <svg
        viewBox="0 0 360 206"
        class="hiw-sch-svg"
        role="img"
        aria-label="实时电路原理图"
        @mouseleave="emit('hoverWire', null)"
      >
        <!-- Source Box -->
        <rect x="14" y="58" width="62" height="74" rx="8" class="sch-box" :class="{ fault: schematic.fault }" />
        <text x="45" y="79" class="sch-txt-sm">{{ sourceTopLabel }}</text>
        <text x="45" y="99" class="sch-txt-bold">{{ isFanChoke ? '230 V' : (schematic.voltageText ?? '230 V') }}</text>
        <text x="45" y="116" class="sch-txt-xs">{{ sourceSubLabel }}</text>

        <!-- BESPOKE 1: Lesson 23 Tapped Choke Coil Fan Speed Schematic -->
        <template v-if="isFanChoke">
          <!-- Incoming Live into tap selector -->
          <path
            d="M 76 76 L 106 76"
            fill="none"
            :stroke="liveColor"
            stroke-width="3"
            class="sch-hit"
            :class="{ 'sch-flow-ac': isFlowing }"
            @mouseenter="emit('hoverWire', 'live')"
          />
          <!-- 3-Tap Inductor Coil Block -->
          <rect x="128" y="46" width="94" height="62" rx="8" class="sch-box" />
          <text x="175" y="40" class="sch-txt-xs">抽头扼流电感线圈</text>
          <!-- Coil half A (Tap 1 -> Tap 2) -->
          <path
            d="M 138 66 Q 146 53 154 66 Q 162 53 170 66"
            fill="none"
            :stroke="Number(extra.gear) === 1 ? 'var(--wire-live)' : 'var(--wire-idle)'"
            stroke-width="2.8"
          />
          <!-- Coil half B (Tap 2 -> Tap 3) -->
          <path
            d="M 170 66 Q 178 53 186 66 Q 194 53 202 66"
            fill="none"
            :stroke="Number(extra.gear) === 1 || Number(extra.gear) === 2 ? 'var(--wire-live)' : 'var(--wire-idle)'"
            stroke-width="2.8"
          />
          <!-- Tap points 1, 2, 3 -->
          <circle cx="138" cy="86" r="3.5" :fill="Number(extra.gear) === 1 ? 'var(--wire-live)' : 'var(--wire-idle)'" />
          <circle cx="170" cy="86" r="3.5" :fill="Number(extra.gear) === 2 ? 'var(--wire-live)' : 'var(--wire-idle)'" />
          <circle cx="202" cy="86" r="3.5" :fill="Number(extra.gear) === 3 ? 'var(--wire-live)' : 'var(--wire-idle)'" />
          <text x="138" y="101" class="sch-txt-xs">1档</text>
          <text x="170" y="101" class="sch-txt-xs">2档</text>
          <text x="202" y="101" class="sch-txt-xs">3档</text>

          <!-- Selector wiper arm pointing to active gear tap -->
          <line
            x1="106"
            y1="76"
            :x2="Number(extra.gear) === 0 ? 120 : Number(extra.gear) === 1 ? 138 : Number(extra.gear) === 2 ? 170 : 202"
            :y2="Number(extra.gear) === 0 ? 64 : 86"
            :stroke="Number(extra.gear) > 0 ? 'var(--wire-live)' : 'var(--text-muted)'"
            stroke-width="2.8"
          />
          <!-- Tap feed up into coil -->
          <line x1="138" y1="66" x2="138" y2="83" stroke="var(--border-strong)" stroke-width="1.5" />
          <line x1="170" y1="66" x2="170" y2="83" stroke="var(--border-strong)" stroke-width="1.5" />
          <line x1="202" y1="66" x2="202" y2="83" stroke="var(--border-strong)" stroke-width="1.5" />

          <!-- Output from coil end to Fan AC Motor -->
          <path
            d="M 202 66 L 298 66 L 298 92"
            fill="none"
            :stroke="isFlowing ? 'var(--wire-control)' : 'var(--wire-idle)'"
            stroke-width="3"
            class="sch-hit"
            :class="{ 'sch-flow-ac': isFlowing }"
            @mouseenter="emit('hoverWire', 'live')"
          />
          <!-- Fan Motor Symbol -->
          <circle cx="298" cy="112" r="21" class="sch-lamp" :class="{ lit: isFlowing }" />
          <text x="298" y="118" class="sch-sym">M</text>
          <text x="298" y="150" class="sch-txt-bold">{{ extra.vMotor ?? 0 }} V</text>
          <text x="298" y="167" class="sch-txt-xs">{{ schematic.powerText }}</text>

          <!-- Neutral Return -->
          <path
            d="M 278 124 L 278 148 L 76 148 L 76 118"
            fill="none"
            :stroke="neutralColor"
            stroke-width="3"
            class="sch-hit"
            :class="{ 'sch-flow-ac': isFlowing }"
            @mouseenter="emit('hoverWire', 'neutral')"
          />
          <text x="176" y="162" class="sch-txt-neut">N 零线完整回路</text>

          <!-- Protective Earth -->
          <path
            d="M 45 132 L 45 184 L 298 184 L 298 138"
            fill="none"
            :stroke="earthColor"
            stroke-width="2"
            stroke-dasharray="5 4"
            class="sch-hit"
            @mouseenter="emit('hoverWire', 'earth')"
          />
          <text x="176" y="196" class="sch-txt-earth">PE 保护地线 (机壳接地)</text>
        </template>

        <!-- BESPOKE 2: Dual Lamp Series vs Parallel -->
        <template v-else-if="isDualLamp">
          <template v-if="!extra.isParallel">
            <path
              d="M 76 76 L 146 76"
              fill="none"
              :stroke="liveColor"
              stroke-width="3"
              class="sch-hit"
              :class="{ 'sch-flow-ac': isFlowing }"
              @mouseenter="emit('hoverWire', 'live')"
            />
            <path
              d="M 190 76 L 244 76"
              fill="none"
              :stroke="isFlowing ? 'var(--wire-control)' : 'var(--wire-idle)'"
              stroke-width="3"
              class="sch-hit"
              :class="{ 'sch-flow-ac': isFlowing }"
              @mouseenter="emit('hoverWire', 'live')"
            />
            <path
              d="M 288 76 L 326 76 L 326 148 L 76 148"
              fill="none"
              :stroke="neutralColor"
              stroke-width="3"
              class="sch-hit"
              :class="{ 'sch-flow-ac': isFlowing }"
              @mouseenter="emit('hoverWire', 'neutral')"
            />
            <circle cx="168" cy="76" r="20" class="sch-lamp" :class="{ lit: Number(extra.brightA) > 0, missing: !extra.aIn }" />
            <text x="168" y="82" class="sch-sym">×</text>
            <text x="168" y="112" class="sch-txt-xs">灯泡 A {{ extra.aIn ? '' : '(旋下)' }}</text>
            <circle cx="266" cy="76" r="20" class="sch-lamp" :class="{ lit: Number(extra.brightB) > 0, missing: !extra.bIn }" />
            <text x="266" y="82" class="sch-sym">×</text>
            <text x="266" y="112" class="sch-txt-xs">灯泡 B {{ extra.bIn ? '' : '(旋下)' }}</text>
          </template>
          <template v-else>
            <path
              d="M 76 66 L 284 66"
              fill="none"
              :stroke="liveColor"
              stroke-width="3"
              class="sch-hit"
              :class="{ 'sch-flow-ac': isFlowing }"
              @mouseenter="emit('hoverWire', 'live')"
            />
            <path
              d="M 176 66 L 176 86 M 176 126 L 176 148"
              fill="none"
              :stroke="extra.aIn ? liveColor : 'var(--wire-idle)'"
              stroke-width="2.6"
              :class="{ 'sch-flow-ac': Boolean(extra.aIn) }"
            />
            <path
              d="M 284 66 L 284 86 M 284 126 L 284 148"
              fill="none"
              :stroke="extra.bIn ? liveColor : 'var(--wire-idle)'"
              stroke-width="2.6"
              :class="{ 'sch-flow-ac': Boolean(extra.bIn) }"
            />
            <path
              d="M 284 148 L 76 148"
              fill="none"
              :stroke="neutralColor"
              stroke-width="3"
              class="sch-hit"
              :class="{ 'sch-flow-ac': isFlowing }"
              @mouseenter="emit('hoverWire', 'neutral')"
            />
            <circle cx="176" cy="106" r="20" class="sch-lamp" :class="{ lit: Number(extra.brightA) > 0, missing: !extra.aIn }" />
            <text x="176" y="112" class="sch-sym">×</text>
            <text x="176" y="168" class="sch-txt-xs">支路 A {{ extra.aIn ? '230V' : '旋下' }}</text>
            <circle cx="284" cy="106" r="20" class="sch-lamp" :class="{ lit: Number(extra.brightB) > 0, missing: !extra.bIn }" />
            <text x="284" y="112" class="sch-sym">×</text>
            <text x="284" y="168" class="sch-txt-xs">支路 B {{ extra.bIn ? '230V' : '旋下' }}</text>
          </template>
        </template>

        <!-- BESPOKE 3: RCD Toroidal Core Schematic -->
        <template v-else-if="isRcdCore">
          <path d="M 76 74 L 278 74 L 278 92" fill="none" :stroke="liveColor" stroke-width="3" :class="{ 'sch-flow-ac': isFlowing }" />
          <path d="M 278 134 L 278 148 L 76 148" fill="none" :stroke="neutralColor" stroke-width="3" :class="{ 'sch-flow-ac': isFlowing }" />
          <!-- Toroid encircling both Live & Neutral -->
          <ellipse
            cx="176"
            cy="111"
            rx="16"
            ry="48"
            fill="none"
            :stroke="schematic.fault || schematic.tripped ? 'var(--wire-fault)' : 'var(--text-secondary)'"
            stroke-width="4"
          />
          <text x="176" y="54" class="sch-txt-xs">零序磁环 (对比 I_L 与 I_N)</text>
          <circle cx="278" cy="113" r="20" class="sch-lamp" :class="{ lit: isFlowing, danger: schematic.fault }" />
          <text x="278" y="119" class="sch-sym">R</text>
          <!-- Earth leakage bypass arrow -->
          <path
            d="M 298 113 L 330 113 L 330 176"
            fill="none"
            :stroke="Number(extra.leakMa) > 0 ? 'var(--wire-fault)' : 'var(--wire-earth)'"
            stroke-width="2.2"
            stroke-dasharray="4 3"
          />
          <line x1="318" y1="176" x2="342" y2="176" stroke="var(--wire-earth)" stroke-width="2.5" />
          <line x1="323" y1="182" x2="337" y2="182" stroke="var(--wire-earth)" stroke-width="2" />
          <text x="322" y="196" class="sch-txt-earth">漏电 ΔI</text>
        </template>

        <!-- BESPOKE 4: Multi-Branch Consumer Unit / House Feeder -->
        <template v-else-if="isMultiBranch">
          <path d="M 76 62 L 296 62" fill="none" :stroke="liveColor" stroke-width="3.2" :class="{ 'sch-flow-ac': isFlowing }" />
          <text x="186" y="52" class="sch-txt-live">配电箱铜汇流排 (L)</text>
          <path d="M 148 62 L 148 152 M 222 62 L 222 152 M 296 62 L 296 152" fill="none" :stroke="liveColor" stroke-width="2.2" stroke-dasharray="4 3" />
          <circle cx="148" cy="108" r="16" class="sch-lamp" :class="{ lit: isFlowing }" />
          <text x="148" y="113" class="sch-txt-bold">照明</text>
          <circle cx="222" cy="108" r="16" class="sch-lamp" :class="{ lit: isFlowing }" />
          <text x="222" y="113" class="sch-txt-bold">插座</text>
          <circle cx="296" cy="108" r="16" class="sch-lamp" :class="{ lit: isFlowing, danger: schematic.fault }" />
          <text x="296" y="113" class="sch-txt-bold">专线</text>
          <path d="M 296 152 L 76 152" fill="none" :stroke="neutralColor" stroke-width="3.2" :class="{ 'sch-flow-ac': isFlowing }" />
          <text x="186" y="168" class="sch-txt-neut">零线总汇流排 (N-Bar)</text>
        </template>

        <!-- BESPOKE 5: Two-Way & Three-Way Switching -->
        <template v-else-if="isTwoOrThreeWay">
          <path d="M 76 78 L 112 78" fill="none" :stroke="liveColor" stroke-width="3" :class="{ 'sch-flow-ac': isFlowing }" />
          <!-- Left traveler pair (or full pair in two-way) -->
          <path
            :d="schematic.archetype === 'three-way' ? 'M 136 62 L 162 62' : 'M 136 62 L 222 62'"
            fill="none"
            :stroke="!extra.s1 ? 'var(--wire-live)' : 'var(--wire-idle)'"
            stroke-width="2.8"
            :class="{ 'sch-flow-ac': isFlowing && !extra.s1 }"
          />
          <path
            :d="schematic.archetype === 'three-way' ? 'M 136 96 L 162 96' : 'M 136 96 L 222 96'"
            fill="none"
            :stroke="extra.s1 ? 'var(--wire-control)' : 'var(--wire-idle)'"
            stroke-width="2.8"
            :class="{ 'sch-flow-ac': isFlowing && Boolean(extra.s1) }"
          />
          <!-- Switch 1 blade -->
          <line x1="112" y1="78" x2="136" :y2="extra.s1 ? 96 : 62" stroke="var(--text-primary)" stroke-width="3" />
          <circle cx="112" cy="78" r="3.5" fill="var(--wire-live)" />
          <!-- Intermediate switch internal straight (=) vs crossover (×) lines + right traveler pair -->
          <g v-if="schematic.archetype === 'three-way'">
            <rect x="162" y="52" width="34" height="54" rx="6" class="sch-box" />
            <template v-if="!extra.sm">
              <line x1="162" y1="62" x2="196" y2="62" :stroke="!extra.s1 ? 'var(--wire-live)' : 'var(--wire-idle)'" stroke-width="2.6" />
              <line x1="162" y1="96" x2="196" y2="96" :stroke="extra.s1 ? 'var(--wire-control)' : 'var(--wire-idle)'" stroke-width="2.6" />
            </template>
            <template v-else>
              <line x1="162" y1="62" x2="196" y2="96" :stroke="!extra.s1 ? 'var(--wire-live)' : 'var(--wire-idle)'" stroke-width="2.6" />
              <line x1="162" y1="96" x2="196" y2="62" :stroke="extra.s1 ? 'var(--wire-control)' : 'var(--wire-idle)'" stroke-width="2.6" />
            </template>
            <!-- Right traveler pair (post-crossover polarity) -->
            <path
              d="M 196 62 L 222 62"
              fill="none"
              :stroke="(extra.sm ? Boolean(extra.s1) : !extra.s1) ? 'var(--wire-live)' : 'var(--wire-idle)'"
              stroke-width="2.8"
              :class="{ 'sch-flow-ac': isFlowing && (extra.sm ? Boolean(extra.s1) : !extra.s1) }"
            />
            <path
              d="M 196 96 L 222 96"
              fill="none"
              :stroke="(extra.sm ? !extra.s1 : Boolean(extra.s1)) ? 'var(--wire-control)' : 'var(--wire-idle)'"
              stroke-width="2.8"
              :class="{ 'sch-flow-ac': isFlowing && (extra.sm ? !extra.s1 : Boolean(extra.s1)) }"
            />
          </g>
          <line x1="246" y1="78" x2="222" :y2="(schematic.archetype === 'three-way' ? extra.s3 : extra.s2) ? 96 : 62" stroke="var(--text-primary)" stroke-width="3" />
          <circle cx="246" cy="78" r="3.5" fill="var(--wire-live)" />
          <path d="M 246 78 L 304 78 L 304 92" fill="none" :stroke="isFlowing ? liveColor : 'var(--wire-idle)'" stroke-width="3" :class="{ 'sch-flow-ac': isFlowing }" />
          <circle cx="304" cy="112" r="20" class="sch-lamp" :class="{ lit: isFlowing }" />
          <text x="304" y="118" class="sch-sym">×</text>
          <path d="M 304 132 L 304 156 L 76 156" fill="none" :stroke="neutralColor" stroke-width="3" :class="{ 'sch-flow-ac': isFlowing }" />
          <text x="179" y="42" class="sch-txt-xs">双控联线 A / B</text>
          <text x="304" y="150" class="sch-txt-xs">{{ schematic.powerText }}</text>
        </template>

        <!-- BESPOKE 6: Transformer Isolated Coils -->
        <template v-else-if="isTransformer">
          <path d="M 76 76 L 142 76 L 142 138 L 76 138" fill="none" :stroke="liveColor" stroke-width="3" :class="{ 'sch-flow-ac': isFlowing }" />
          <line x1="164" y1="60" x2="164" y2="152" stroke="var(--text-secondary)" stroke-width="4" />
          <line x1="176" y1="60" x2="176" y2="152" stroke="var(--text-secondary)" stroke-width="4" />
          <text x="170" y="50" class="sch-txt-xs">硅钢铁芯磁耦合</text>
          <path d="M 198 76 L 300 76 L 300 92 M 300 132 L 300 138 L 198 138 L 198 76" fill="none" :stroke="isFlowing ? 'var(--wire-neutral)' : 'var(--wire-idle)'" stroke-width="3" :class="{ 'sch-flow-ac': isFlowing }" />
          <circle cx="300" cy="112" r="20" class="sch-lamp" :class="{ lit: isFlowing }" />
          <text x="300" y="118" class="sch-sym">×</text>
          <text x="142" y="166" class="sch-txt-xs">N₁={{ extra.n1 }}</text>
          <text x="205" y="166" class="sch-txt-xs">N₂={{ extra.n2 }}</text>
          <text x="300" y="166" class="sch-txt-bold">{{ schematic.voltageText }}</text>
        </template>

        <!-- BESPOKE 7: Solar / UPS / Generator Dual-Source -->
        <template v-else-if="isSolarOrBackup">
          <rect x="14" y="138" width="62" height="44" rx="8" class="sch-box" />
          <text x="45" y="158" class="sch-txt-xs">{{ schematic.archetype === 'generator-interlock' ? '备用发电' : '储能电池' }}</text>
          <text x="45" y="173" class="sch-txt-xs">{{ schematic.archetype === 'generator-interlock' ? (extra.genRun ? '运行中' : '停机') : `${Math.round(Number(extra.soc ?? 80))}%` }}</text>
          <path d="M 76 82 L 140 82" fill="none" :stroke="liveColor" stroke-width="3" :class="{ 'sch-flow-ac': isFlowing }" />
          <path d="M 76 160 L 140 160 L 140 118" fill="none" :stroke="isFlowing ? 'var(--wire-earth)' : 'var(--wire-idle)'" stroke-width="3" :class="{ 'sch-flow-ac': isFlowing }" />
          <rect x="140" y="66" width="84" height="58" rx="9" class="sch-box" :class="{ fault: schematic.fault }" />
          <text x="182" y="92" class="sch-txt-bold">{{ schematic.archetype === 'generator-interlock' ? '1-0-2 互锁' : schematic.archetype === 'ups-cutover' ? '自动切换' : '逆变调度' }}</text>
          <text x="182" y="110" class="sch-txt-xs">{{ schematic.powerText }}</text>
          <path d="M 224 95 L 278 95" fill="none" :stroke="isFlowing ? liveColor : 'var(--wire-idle)'" stroke-width="3" :class="{ 'sch-flow-ac': isFlowing }" />
          <circle cx="300" cy="95" r="22" class="sch-lamp" :class="{ lit: isFlowing }" />
          <text x="300" y="101" class="sch-sym">⌂</text>
          <text x="300" y="135" class="sch-txt-xs">家庭负荷</text>
          <text x="300" y="150" class="sch-txt-bold">{{ schematic.currentText }}</text>
        </template>

        <!-- Standard Control Loop -->
        <template v-else>
          <path
            d="M 76 76 L 142 76"
            fill="none"
            :stroke="liveColor"
            stroke-width="3"
            class="sch-hit"
            :class="{ 'sch-flow-dc': isFlowing && isDC, 'sch-flow-ac': isFlowing && !isDC }"
            @mouseenter="emit('hoverWire', 'live')"
          />
          <text x="108" y="66" class="sch-txt-live">{{ isDC ? '+ 正极' : 'L 火线' }}</text>

          <rect x="142" y="54" width="76" height="44" rx="8" class="sch-box" :class="{ fault: schematic.fault || schematic.tripped }" />
          <text x="180" y="72" class="sch-txt-xs">{{ centerBlockLabel }}</text>
          <line
            x1="158"
            y1="86"
            x2="202"
            :y2="schematic.tripped || (schematic.archetype === 'single-lamp' && !extra.switchClosed) ? 75 : 86"
            :stroke="schematic.tripped ? 'var(--wire-fault)' : 'var(--wire-live)'"
            stroke-width="2.6"
          />
          <circle cx="158" cy="86" r="2.8" fill="var(--wire-live)" />
          <circle cx="202" cy="86" r="2.8" fill="var(--wire-live)" />

          <path
            d="M 218 76 L 302 76 L 302 92"
            fill="none"
            :stroke="isFlowing || (schematic.liveOn && !schematic.tripped && schematic.archetype !== 'single-lamp') ? liveColor : 'var(--wire-idle)'"
            stroke-width="3"
            class="sch-hit"
            :class="{ 'sch-flow-dc': isFlowing && isDC, 'sch-flow-ac': isFlowing && !isDC }"
            @mouseenter="emit('hoverWire', 'live')"
          />

          <circle cx="302" cy="114" r="22" class="sch-lamp" :class="{ lit: isFlowing, danger: schematic.fault }" />
          <text x="302" y="121" class="sch-sym">{{ loadSymbolLabel }}</text>
          <text x="302" y="152" class="sch-txt-bold">{{ schematic.powerText ?? '0 W' }}</text>
          <text x="302" y="166" class="sch-txt-xs">{{ schematic.currentText ?? '0.00 A' }}</text>

          <path
            d="M 282 124 L 282 146 L 76 146 L 76 118"
            fill="none"
            :stroke="neutralColor"
            stroke-width="3"
            class="sch-hit"
            :class="{ 'sch-flow-dc': isFlowing && isDC, 'sch-flow-ac': isFlowing && !isDC }"
            @mouseenter="emit('hoverWire', 'neutral')"
          />
          <text x="180" y="160" class="sch-txt-neut">{{ isDC ? '− 负极回流' : 'N 零线回路 (蓝)' }}</text>

          <path
            v-if="!isDC"
            d="M 45 132 L 45 182 L 302 182 L 302 138"
            fill="none"
            :stroke="earthColor"
            stroke-width="2"
            stroke-dasharray="5 4"
            class="sch-hit"
            :opacity="schematic.earthOn ? 0.95 : 0.45"
            @mouseenter="emit('hoverWire', 'earth')"
          />
          <text v-if="!isDC" x="176" y="195" class="sch-txt-earth">PE 保护地线 (黄绿)</text>
        </template>
      </svg>
    </div>

    <div class="hiw-sch-legend">
      <span class="leg-item" @mouseenter="emit('hoverWire', 'live')" @mouseleave="emit('hoverWire', null)">
        <i class="swatch live" />{{ isDC ? '正极' : '火线' }}
      </span>
      <span class="leg-item" @mouseenter="emit('hoverWire', 'neutral')" @mouseleave="emit('hoverWire', null)">
        <i class="swatch neutral" />{{ isDC ? '负极' : '零线' }}
      </span>
      <span v-if="!isDC" class="leg-item" @mouseenter="emit('hoverWire', 'earth')" @mouseleave="emit('hoverWire', null)">
        <i class="swatch earth" />地线
      </span>
      <span class="leg-tip">悬停线路联动高亮 3D</span>
    </div>

    <!-- Lightbox Modal for Enlarged Schematic Reading -->
    <Teleport to="body">
      <div v-if="zoomed" class="sch-modal-backdrop" @click.self="zoomed = false">
        <div class="sch-modal-card">
          <div class="sch-modal-head">
            <span>动态电路原理图（放大视图）</span>
            <button type="button" class="sch-close" @click="zoomed = false">
              <X :size="16" />
            </button>
          </div>
          <div class="sch-modal-body">
            <SchematicCanvas :schematic="schematic" :in-modal="true" />
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.hiw-schematic-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.hiw-schematic-box {
  position: relative;
  background: var(--bg-page);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 6px;
  overflow: hidden;
}

.sch-top-bar {
  position: absolute;
  top: 7px;
  right: 7px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  z-index: 2;
}

.hiw-sch-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  color: var(--text-secondary);
}

.hiw-sch-badge.ok {
  background: var(--ok-bg);
  border-color: var(--ok-border);
  color: var(--ok-text);
}

.hiw-sch-badge.danger {
  background: var(--danger-bg);
  border-color: var(--danger-border);
  color: var(--danger-text);
}

.zoom-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-muted);
}

.zoom-btn:hover {
  color: var(--accent);
  border-color: var(--accent);
}

.hiw-sch-svg {
  width: 100%;
  height: auto;
  display: block;
}

.sch-hit {
  cursor: pointer;
}

.sch-box {
  fill: var(--bg-surface);
  stroke: var(--border-strong);
  stroke-width: 1.5;
}

.sch-box.fault {
  stroke: var(--wire-fault);
  fill: var(--danger-bg);
}

.sch-lamp {
  fill: var(--bg-surface);
  stroke: var(--border-strong);
  stroke-width: 2;
  transition: fill 0.2s ease, stroke 0.2s ease;
}

.sch-lamp.lit {
  fill: #f6c97a;
  stroke: var(--wire-live);
}

.sch-lamp.danger {
  fill: var(--danger-bg);
  stroke: var(--wire-fault);
}

.sch-lamp.missing {
  stroke-dasharray: 4 3;
  opacity: 0.45;
}

.sch-txt-bold {
  font-size: 11.5px;
  font-weight: 700;
  fill: var(--text-primary);
  text-anchor: middle;
}

.sch-txt-sm {
  font-size: 10px;
  font-weight: 600;
  fill: var(--text-secondary);
  text-anchor: middle;
}

.sch-txt-xs {
  font-size: 9.5px;
  fill: var(--text-secondary);
  text-anchor: middle;
}

.sch-txt-live {
  font-size: 9.5px;
  font-weight: 600;
  fill: var(--wire-live);
  text-anchor: middle;
}

.sch-txt-neut {
  font-size: 9.5px;
  font-weight: 600;
  fill: var(--wire-neutral);
  text-anchor: middle;
}

.sch-txt-earth {
  font-size: 9px;
  font-weight: 600;
  fill: var(--wire-earth);
  text-anchor: middle;
}

.sch-sym {
  font-size: 17px;
  font-weight: 700;
  fill: var(--text-primary);
  text-anchor: middle;
}

/* Continuous directional current flow animation */
.sch-flow-ac,
.sch-flow-dc {
  stroke-dasharray: 8 5;
  animation: schDcFlow 0.85s linear infinite;
}

@keyframes schDcFlow {
  from {
    stroke-dashoffset: 26;
  }
  to {
    stroke-dashoffset: 0;
  }
}

.hiw-sch-legend {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 11.5px;
  color: var(--text-muted);
  padding: 0 2px;
}

.leg-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
}

.leg-item:hover {
  color: var(--text-primary);
}

.leg-tip {
  margin-left: auto;
  font-size: 11px;
  opacity: 0.75;
}

.swatch {
  display: inline-block;
  width: 11px;
  height: 3px;
  border-radius: 2px;
}

.swatch.live {
  background: var(--wire-live);
}

.swatch.neutral {
  background: var(--wire-neutral);
}

.swatch.earth {
  background: var(--wire-earth);
}

.sch-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(17, 21, 28, 0.56);
  backdrop-filter: blur(4px);
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.sch-modal-card {
  width: min(740px, 94vw);
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 16px;
  box-shadow: var(--shadow-lg);
}

.sch-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 12px;
}

.sch-close {
  border: 1px solid var(--border);
  background: var(--bg-subtle);
  border-radius: 8px;
  width: 30px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
</style>
