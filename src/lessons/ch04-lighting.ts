import type { LessonDefinition } from '@/types/lesson';
import { V_MAINS, asBool, asNum, asStr } from './helpers';

export const CHAPTER_4_LESSONS: LessonDefinition[] = [
  /* 16. 楼上楼下双控灯 */
  {
    index: 16,
    chapterId: 'ch4',
    slug: 'two-way',
    title: '楼上楼下双控灯',
    subtitle: '用两只单刀双掷（SPDT）开关与两条联线任意控制一盏灯',
    lede: '楼梯口走上楼后不想再下楼关灯？看看两只单刀双掷开关如何通过两条「联线（Travelers）」组成同或门逻辑，无论按楼下还是楼上开关，都能立刻翻转灯光状态。',
    overview: {
      summary:
        '双控开关并不是普通通断开关，而是“二选一”的切换开关（COM 公共端在 L1 与 L2 之间切换）。当楼下与楼上开关同时指向同一条联线（同上或同下）时回路闭合亮灯；拨动任意一只开关，就会错开联线而关灯。',
      howToInteract:
        '分别点击 3D 实验台中的楼下或楼上开关，观察哪一条联线（橙色上联线 / 琥珀下联线）此刻带电并传递电流。',
      keyPoints: [
        '两只开关处于相同位置（同上或同下）→ 亮灯；相反位置 → 灭灯。',
        '两条联线中总有一条是带电的，另一条悬空待命。',
        '这套机械开关电路无需任何芯片或电源适配器，稳定工作几十年。',
      ],
    },
    goals: [
      '使楼下与楼上开关同时拨至「上联线」，经联线 A 点亮楼梯灯',
      '仅拨动楼上开关至「下联线」，关灭楼梯灯',
      '再拨动楼下开关至「下联线」，改由联线 B 重新点亮楼梯灯',
    ],
    controls: [
      { id: 'sw1', label: '楼下开关 (SPDT)', kind: 'toggle', offLabel: '联线 A (上)', onLabel: '联线 B (下)', quick: true },
      { id: 'sw2', label: '楼上开关 (SPDT)', kind: 'toggle', offLabel: '联线 A (上)', onLabel: '联线 B (下)', quick: true },
    ],
    defaultControls: { sw1: false, sw2: true },
    sceneType: 'two-way',
    simulate(controls) {
      const s1 = asBool(controls, 'sw1');
      const s2 = asBool(controls, 'sw2');
      const lit = s1 === s2;
      const powerW = lit ? 60 : 0;
      const currentA = powerW / V_MAINS;
      const via = !s1 ? '联线 A（上）' : '联线 B（下）';

      return {
        voltageV: V_MAINS,
        currentA,
        powerW,
        energized: lit,
        status: {
          tone: lit ? 'ok' : 'idle',
          text: lit
            ? `楼梯灯点亮：两只开关均拨向${via}，火线顺利贯通至灯泡！`
            : `楼梯灯熄灭：楼下接通${!s1 ? '联线 A' : '联线 B'}，而楼上停在${!s2 ? '联线 A' : '联线 B'}，通路断开。`,
        },
        parts: [
          { name: '楼下双控开关', role: '将常电火线切换至联线 A 或 B', status: !s1 ? '接通联线 A' : '接通联线 B', tone: 'ok', detail: 'COM 端接市电火线。' },
          { name: '楼上双控开关', role: '选择从联线 A 或 B 取电给灯', status: !s2 ? '接通联线 A' : '接通联线 B', tone: lit ? 'ok' : 'idle', detail: 'COM 端接楼梯灯火线端。' },
        ],
        maths: [
          {
            title: '双控逻辑真值（同或 XNOR）',
            formula: 'Lamp = (S₁ == S₂)',
            substitution: `S₁ = ${s1 ? 'B' : 'A'}，S₂ = ${s2 ? 'B' : 'A'}`,
            result: lit ? '1（亮灯 · 60 W）' : '0（熄灭 · 0 W）',
          },
        ],
        goalsMet: [!s1 && !s2, !s1 && s2, s1 && s2],
        schematic: {
          archetype: 'two-way',
          badge: lit ? `经${via}亮灯` : '联线错开熄灭',
          liveOn: true,
          neutralOn: true,
          flowActive: lit,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { s1, s2, lit },
        },
        scene: { sw1: s1, sw2: s2, lit, flowSpeed: lit ? 1.0 : 0 },
      };
    },
  },

  /* 17. 三个开关控制一盏灯 */
  {
    index: 17,
    chapterId: 'ch4',
    slug: 'three-switches',
    title: '三个开关控制一盏灯',
    subtitle: '在两条联线之间插入一只“中途交叉开关”',
    lede: '长走廊或三层复式楼梯需要三个位置控同一盏灯？只需在两只双控开关之间串入一只「中途开关（双刀交叉换向）」，它可以把两条联线直通或交叉对调，从而无限扩展控灯点位！',
    overview: {
      summary:
        '中途开关（Intermediate Switch）有 4 个接线端子：拨在“直通”位时，上接上、下接下；拨在“交叉”位时，把上联线与下联线交叉互换。无论你增加 1 只还是 5 只中途开关，拨动任意一只都会翻转整个奇偶校验逻辑，立刻开关灯。',
      howToInteract:
        '点击一楼、二楼（中途开关）或三楼任意开关，验证每次拨动都必然反转灯光状态。',
      keyPoints: [
        '两头用双控开关（3 端子），中间任意多个位置都用中途交叉开关（4 端子）。',
        '中途开关实质是一次“线路交叉器”，把带电联线从上换到下或从下换到上。',
        '多控系统的开关状态满足奇偶校验（XOR/XNOR 链）规律。',
      ],
    },
    goals: [
      '在中途开关「直通」模式下调整一楼与三楼开关点亮灯光',
      '拨动二楼「中途交叉开关」变为交叉态，直接关灭灯光',
      '再拨动一楼或三楼开关，在交叉态下重新点亮灯光',
    ],
    controls: [
      { id: 'sw1', label: '一楼双控开关', kind: 'toggle', offLabel: '位置 A', onLabel: '位置 B', quick: true },
      { id: 'swMid', label: '二楼中途开关', kind: 'toggle', offLabel: '直通 (=)', onLabel: '交叉 (×)', quick: true },
      { id: 'sw3', label: '三楼双控开关', kind: 'toggle', offLabel: '位置 A', onLabel: '位置 B', quick: true },
    ],
    defaultControls: { sw1: false, swMid: false, sw3: true },
    sceneType: 'three-switches',
    simulate(controls) {
      const s1 = asBool(controls, 'sw1');
      const sm = asBool(controls, 'swMid');
      const s3 = asBool(controls, 'sw3');
      // Track which traveler enters sw3: start upper = !s1; if crossed (sm), flip
      const upperAfterMid = sm ? s1 : !s1;
      const lit = upperAfterMid === !s3;
      const powerW = lit ? 60 : 0;
      const currentA = powerW / V_MAINS;

      return {
        voltageV: V_MAINS,
        currentA,
        powerW,
        energized: lit,
        status: {
          tone: lit ? 'ok' : 'idle',
          text: lit
            ? `三控通路闭合 (${sm ? '二楼交叉' : '二楼直通'})：拨动 1/2/3 楼任意开关都可立刻熄灯！`
            : `三控通路断开 (${sm ? '二楼交叉' : '二楼直通'})：拨动任意一只开关即可点亮楼梯灯。`,
        },
        parts: [
          { name: '二楼中途交叉开关', role: '4 端子双刀换向器', status: sm ? '交叉换线 (×)' : '平行直通 (=)', tone: 'ok', detail: '可在双控干线中间无限串联多个中途开关实现四控、五控。' },
          { name: '三控楼梯灯', role: '60 W 照明', status: lit ? '点亮' : '熄灭', tone: lit ? 'ok' : 'idle', detail: '三条通道互不干扰，任意楼层独立切换。' },
        ],
        maths: [
          {
            title: '三控奇偶翻转公式',
            formula: 'Lamp = ¬(S₁ ⊕ S_mid ⊕ S₃)',
            substitution: `S₁=${s1 ? 1 : 0}, S_mid=${sm ? 1 : 0}, S₃=${s3 ? 1 : 0}`,
            result: lit ? '1 (亮灯 · 60 W)' : '0 (熄灭 · 0 W)',
          },
        ],
        goalsMet: [!sm && lit, sm && !lit, sm && lit],
        schematic: {
          archetype: 'three-way',
          badge: sm ? '中途交叉 (×)' : '中途直通 (=)',
          liveOn: true,
          neutralOn: true,
          flowActive: lit,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { s1, sm, s3, lit },
        },
        scene: { sw1: s1, swMid: sm, sw3: s3, lit, flowSpeed: lit ? 1.0 : 0 },
      };
    },
  },

  /* 18. 会自动熄灭的灯 */
  {
    index: 18,
    chapterId: 'ch4',
    slug: 'timer-switch',
    title: '会自动熄灭的灯',
    subtitle: '靠微小进气孔缓慢回弹的气动延时按钮',
    lede: '老式单元楼道里的机械延时开关没有任何芯片，却能在按下后亮灯一段时间再自动熄灭。秘密在于内部的橡皮气囊与微调进气螺丝：按下瞬间排空空气闭合触点，随后空气缓缓渗入推回按钮断开电路。',
    overview: {
      summary:
        '气动延时开关是一种纯机械时间继电器。调节进气针阀开度即可设定延时时长（通常 10 秒到数分钟）。在倒计时期间重复按下，会再次排空活塞并重置倒计时，避免摸黑走楼梯。',
      howToInteract:
        '设定延时秒数，点击 3D 红色气动按钮（或面板按钮），观察按钮缓慢升起直至自动熄灯。',
      keyPoints: [
        '纯机械气阻阻尼定时，静态待机零功耗（0 W）。',
        '无需额外零线，可直接替换单火线墙壁开关。',
        '现代电子延时开关采用 RC 充放电或微控制器，原理异曲同工。',
      ],
    },
    goals: [
      '按下气动延时按钮，点亮楼道灯并观察倒计时开始',
      '等待倒计时自然归零，观察按钮回弹并自动切断电路熄灯',
      '将设定时长调至 ≥ 8 秒并再次触发验证更长延时',
    ],
    controls: [
      { id: 'durationSec', label: '延时进气阀设定', kind: 'slider', min: 3, max: 12, step: 1, unit: '秒', quick: true },
      { id: 'pressTimer', label: '楼梯延时按钮', kind: 'action', buttonLabel: '按下延时开关', tone: 'primary', quick: true },
    ],
    defaultControls: { durationSec: 5 },
    initialRuntime: () => ({ remaining: 0, everTriggered: false, everAutoOff: false, testedLong: false }),
    onAction(actionId, controls, runtime) {
      if (actionId === 'pressTimer') {
        const dur = asNum(controls, 'durationSec', 5);
        runtime.remaining = dur;
        runtime.everTriggered = true;
        if (dur >= 8) runtime.testedLong = true;
      }
    },
    sceneType: 'timer-switch',
    simulate(controls, runtime, dt) {
      const dur = Math.max(1, asNum(controls, 'durationSec', 5));
      let rem = asNum(runtime, 'remaining', 0);
      if (rem > 0) {
        rem = Math.max(0, rem - dt);
        if (rem === 0 && asBool(runtime, 'everTriggered')) {
          runtime.everAutoOff = true;
        }
      }
      runtime.remaining = rem;
      const lit = rem > 0;
      const powerW = lit ? 40 : 0;
      const currentA = powerW / V_MAINS;

      return {
        voltageV: V_MAINS,
        currentA,
        powerW,
        energized: lit,
        extraPills: [{ label: '剩余延时', value: `${rem.toFixed(1)} s`, tone: lit ? 'ok' : 'idle' }],
        status: {
          tone: lit ? 'ok' : 'idle',
          text: lit
            ? `延时亮灯中：气囊正在缓慢进气回弹，剩余 ${rem.toFixed(1)} 秒后自动熄灯。`
            : '活塞已完全复位，触点断开（静态待机功耗 0 W）。点击按钮再次点亮。',
        },
        parts: [
          { name: '气动阻尼活塞', role: '机械延时执行机构', status: lit ? `回弹中 (${rem.toFixed(1)} s)` : '已复位断开', tone: lit ? 'ok' : 'idle', detail: '通过调节针阀孔径控制空气回流速率。' },
          { name: '40 W 楼道灯', role: '受控照明负载', status: lit ? '点亮' : '自动熄灭', tone: lit ? 'ok' : 'idle', detail: '彻底杜绝“长明灯”浪费。' },
        ],
        maths: [
          {
            title: '单次亮灯耗电量',
            formula: 'E = P × t',
            substitution: `E = 40 W × ${dur} s`,
            result: `${(40 * dur).toFixed(0)} J (${((40 * dur) / 3600000).toFixed(6)} kWh)`,
            note: '按每次 5 秒计算，亮灯 18,000 次才消耗 1 度电。',
          },
        ],
        goalsMet: [asBool(runtime, 'everTriggered'), asBool(runtime, 'everAutoOff'), asBool(runtime, 'testedLong')],
        schematic: {
          archetype: 'timer-lamp',
          badge: lit ? `倒计时 ${rem.toFixed(1)}s` : '自动熄灭',
          liveOn: true,
          neutralOn: true,
          flowActive: lit,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { lit, ratio: rem / dur },
        },
        scene: {
          timerRatio: rem / dur,
          lit,
          flowSpeed: lit ? 0.9 : 0,
        },
      };
    },
  },

  /* 19. 人来自动亮的灯 */
  {
    index: 19,
    chapterId: 'ch4',
    slug: 'sensor-light',
    title: '人来自动亮的灯',
    subtitle: '串在火线上的被动红外（PIR）人体感应与光控开关',
    lede: '玄关与阳台感应灯既能感知人体走近，又能识别白天黑夜避免大白天误亮。它内部结合了「菲涅尔透镜 + 被动红外热释电传感器（PIR）」和「光敏电阻（LUX）」双重条件。',
    overview: {
      summary:
        '人体体温约 37 °C，会持续辐射波长约 9–10 μm 的远红外线。当人走过菲涅尔透镜分割的扇区时，传感器接收到剧烈变化的红外热信号，若同时满足“环境照度低于阈值（夜晚）”，内部继电器便自动吸合接通火线点亮灯光。',
      howToInteract:
        '切换白天/夜晚环境光照并点击 3D 人偶模拟进出感应区，验证“天黑 + 有人”的与门（AND）逻辑。',
      keyPoints: [
        'PIR 是“被动”接收红外热辐射，不主动发射任何射线，节能且安全。',
        '光敏门槛（LUX）防止大白天人路过时白白开灯。',
        '人静止不动超过延时时间后，红外信号不再变化，灯会自动熄灭。',
      ],
    },
    goals: [
      '在「白天」模式下模拟人经过，确认光控闭锁不会误开灯',
      '切换为「夜晚」并让人员进入感应区，触发自动亮灯',
      '让人员离开感应区，确认感应灯自动关闭节能',
    ],
    controls: [
      { id: 'isNight', label: '环境光照 (LUX)', kind: 'toggle', offLabel: '白天 (亮)', onLabel: '夜晚 (暗)', quick: true },
      { id: 'motionDetected', label: '红外感应区人员', kind: 'toggle', offLabel: '无人移动', onLabel: '有人经过', quick: true },
    ],
    defaultControls: { isNight: false, motionDetected: false },
    initialRuntime: () => ({ sawDayBlock: false, sawNightLit: false }),
    sceneType: 'sensor-light',
    simulate(controls, runtime) {
      const night = asBool(controls, 'isNight');
      const motion = asBool(controls, 'motionDetected');
      const lit = night && motion;
      if (!night && motion) runtime.sawDayBlock = true;
      if (lit) runtime.sawNightLit = true;

      const powerW = lit ? 18 : 0.4;
      const currentA = powerW / V_MAINS;

      return {
        voltageV: V_MAINS,
        currentA,
        powerW: lit ? 18 : 0,
        energized: lit,
        status: {
          tone: lit ? 'ok' : !night && motion ? 'warn' : 'idle',
          text: lit
            ? '自动亮灯：检测到夜晚暗光 + 37 °C 人体移动红外变化，内置继电器闭合！'
            : !night && motion
              ? '白天防误触发：PIR 虽检测到有人经过，但光敏电路判断环境明亮，禁止开灯。'
              : night
                ? '夜间警戒待机：光敏已允许开灯，等待感应区检测到移动热源（待机仅 0.4 W）。'
                : '白天休眠中：未满足开灯条件。',
        },
        parts: [
          { name: 'PIR 热释电红外头', role: '感应人体 9.4 μm 红外变化', status: motion ? '检测到移动!' : '无移动信号', tone: motion ? 'ok' : 'idle', detail: '白色多面菲涅尔透镜将视野切割成明暗交替区。' },
          { name: '光敏电阻 (LDR)', role: '白天/黑夜阈值开关', status: night ? '暗光允许触发' : '白天闭锁节能', tone: night ? 'ok' : 'warn', detail: '照度 < 15 lux 时才放行触发信号。' },
        ],
        maths: [
          {
            title: '双条件逻辑门与 LED 电流',
            formula: 'Output = IsNight ∧ MotionDetected',
            substitution: `Output = ${night ? 1 : 0} ∧ ${motion ? 1 : 0}`,
            result: lit ? '1 (18 W LED 点亮 · 78 mA)' : '0 (待机 0.4 W)',
          },
        ],
        goalsMet: [asBool(runtime, 'sawDayBlock'), asBool(runtime, 'sawNightLit'), asBool(runtime, 'sawNightLit') && !motion],
        schematic: {
          archetype: 'pir-sensor',
          badge: lit ? '夜间感应触发' : !night && motion ? '白天光控闭锁' : '待机监测',
          liveOn: true,
          neutralOn: true,
          flowActive: lit,
          voltageText: '230 V',
          currentText: lit ? '0.08 A' : '0.00 A',
          powerText: lit ? '18 W' : '0 W',
          extra: { night, motion, lit },
        },
        scene: { motionDetected: motion, lit, flowSpeed: lit ? 0.85 : 0 },
      };
    },
  },

  /* 20. 调节灯光亮度 */
  {
    index: 20,
    chapterId: 'ch4',
    slug: 'dimmer',
    title: '调节灯光亮度',
    subtitle: '串联电阻发热浪费 vs 双向可控硅（TRIAC）相位斩波',
    lede: '早期调光器靠串联大电阻分压，把省下来的电全变成了烤手的热量！现代电子调光器使用双向可控硅，在每半个 50 Hz 交流波中“按时截断”一部分波形，几乎不浪费一丝热量。',
    overview: {
      summary:
        '当需要 50% 亮度时，电阻式调光器自身会像电炉丝一样消耗十几瓦甚至几十瓦无用热能；而前沿斩波调光器（Phase-cut TRIAC）每秒开关 100 次，只在每个半波后段导通，几乎没有自身热损耗，效率高达 97% 以上。',
      howToInteract:
        '切换「电阻调光」与「斩波调光」并将亮度滑到 40%–50%，观察 3D 散热片发红与计算标签里的效率对比。',
      keyPoints: [
        '串联电阻在 50% 压降时发热最严重（此时调光器功耗等于灯泡功耗！）。',
        '可控硅（TRIAC）只在每个 10 ms 半波延时触发导通，利用高速开关而非发热来降压。',
        '普通 LED 灯泡需标注“可调光（Dimmable）”才兼容斩波调光器。',
      ],
    },
    goals: [
      '在「电阻分压调光」下将亮度调至 40%–60%，观察散热片发红浪费大量热量',
      '切换为「可控硅相位斩波调光」，确认相同亮度下散热片冷却、效率飙升',
      '将亮度旋至 100% 满载与 0% 熄灭，体验平滑连续调光',
    ],
    controls: [
      {
        id: 'mode',
        label: '调光技术原理',
        kind: 'segmented',
        options: [
          { value: 'resistive', label: '老式串联电阻调光' },
          { value: 'triac', label: '现代可控硅斩波 (TRIAC)' },
        ],
        quick: true,
      },
      { id: 'level', label: '目标灯光亮度', kind: 'slider', min: 0, max: 100, step: 5, unit: '%', quick: true },
    ],
    defaultControls: { mode: 'resistive', level: 50 },
    initialRuntime: () => ({ sawHotResistor: false, sawCoolTriac: false }),
    sceneType: 'dimmer',
    simulate(controls, runtime) {
      const mode = asStr(controls, 'mode', 'resistive');
      const level = asNum(controls, 'level', 50);
      const frac = level / 100;
      const rLamp = (V_MAINS * V_MAINS) / 60;

      let lampW = 0;
      let wasteW = 0;
      let vLamp = 0;
      if (level > 0) {
        if (mode === 'resistive') {
          vLamp = V_MAINS * Math.sqrt(frac);
          const i = vLamp / rLamp;
          lampW = vLamp * i;
          wasteW = (V_MAINS - vLamp) * i;
        } else {
          lampW = 60 * frac;
          vLamp = V_MAINS * Math.sqrt(frac);
          wasteW = Math.max(0.4, lampW * 0.025);
        }
      }
      const totalW = lampW + wasteW;
      const currentA = totalW / V_MAINS;
      const eff = totalW > 0 ? (lampW / totalW) * 100 : 100;

      if (mode === 'resistive' && level >= 35 && level <= 65) runtime.sawHotResistor = true;
      if (mode === 'triac' && level >= 35 && level <= 65) runtime.sawCoolTriac = true;

      return {
        voltageV: Math.round(vLamp),
        currentA,
        powerW: Math.round(totalW),
        energized: level > 0,
        extraPills: [
          { label: '调光器发热', value: `${wasteW.toFixed(1)} W`, tone: wasteW > 8 ? 'danger' : 'ok' },
          { label: '效率', value: `${Math.round(eff)}%`, tone: eff < 75 ? 'warn' : 'ok' },
        ],
        status: {
          tone: wasteW > 8 ? 'warn' : level > 0 ? 'ok' : 'idle',
          text:
            level === 0
              ? '调光旋钮已旋至 0%，回路切断。'
              : mode === 'resistive'
                ? `电阻发热浪费严重！灯泡消耗 ${lampW.toFixed(1)} W，调光器本身白白发热 ${wasteW.toFixed(1)} W（效率仅 ${Math.round(eff)}%）！`
                : `高效相位斩波：每 10 ms 半波延后导通，灯泡输出 ${lampW.toFixed(1)} W，自身损耗仅 ${wasteW.toFixed(1)} W（效率 ${Math.round(eff)}%）。`,
        },
        parts: [
          { name: mode === 'resistive' ? '大功率可变电阻' : '双向可控硅 (TRIAC)', role: '亮度控制核心', status: wasteW > 8 ? `烫手发热 ${wasteW.toFixed(1)} W` : `清凉高效 ${wasteW.toFixed(1)} W`, tone: wasteW > 8 ? 'danger' : 'ok', detail: mode === 'resistive' ? '靠电阻分压吃掉多余电压，全部转化为废热。' : '利用高速斩波控制导通角，几乎无阻性耗散。' },
          { name: '60 W 白炽灯', role: '受控照明负载', status: `${level}% 亮度 (${lampW.toFixed(1)} W)`, tone: level > 0 ? 'ok' : 'idle', detail: `有效电压约 ${Math.round(vLamp)} V RMS。` },
        ],
        maths: [
          {
            title: '调光系统能量效率',
            formula: 'η = P_lamp / (P_lamp + P_waste)',
            substitution: `η = ${lampW.toFixed(1)} / (${lampW.toFixed(1)} + ${wasteW.toFixed(1)})`,
            result: `${eff.toFixed(1)}%（废热 ${wasteW.toFixed(1)} W）`,
          },
        ],
        goalsMet: [asBool(runtime, 'sawHotResistor'), asBool(runtime, 'sawCoolTriac'), level === 100 || level === 0],
        schematic: {
          archetype: 'dimmer-phase',
          badge: mode === 'triac' ? `斩波 ${level}%` : `电阻热损 ${wasteW.toFixed(0)}W`,
          liveOn: true,
          neutralOn: true,
          flowActive: level > 0,
          fault: wasteW > 10,
          voltageText: `${Math.round(vLamp)} V`,
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${Math.round(totalW)} W`,
          extra: { mode, level, wasteW },
        },
        scene: {
          level,
          brightness: frac,
          wasteHeatNorm: Math.min(1, wasteW / 16),
          flowSpeed: frac * 1.1,
        },
      };
    },
  },
];
