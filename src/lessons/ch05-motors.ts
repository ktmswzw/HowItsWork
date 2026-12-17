import type { LessonDefinition } from '@/types/lesson';
import { V_MAINS, asBool, asNum, asStr } from './helpers';

export const CHAPTER_5_LESSONS: LessonDefinition[] = [
  /* 21. 用电制造磁铁 */
  {
    index: 21,
    chapterId: 'ch5',
    slug: 'magnet',
    title: '用电制造磁铁',
    subtitle: '线圈、电流与软铁芯构成可随时开关的电磁铁',
    lede: '任何通电导线周围都会产生磁场；把导线绕成密匝螺线管并插入软铁芯，磁场立刻增强数百倍！这是继电器、空开磁脱扣、电门铃和一切电动机的共同基石。',
    overview: {
      summary:
        '磁动势（安匝数 $MMF = N \cdot I$）决定电磁铁的基础磁力，而插入高磁导率软铁芯能将磁感线高度汇聚，使磁通密度瞬间跃升一个数量级，足以克服弹簧拉力吸合右侧钢制衔铁。',
      howToInteract:
        '通电后调节「线圈电流」并切换「插入/抽出软铁芯」，观察 3D 蓝色磁感线光环与右侧钢块被吸合的瞬间。',
      keyPoints: [
        '电磁铁的最大优势：通电有磁、断电消磁，且磁力强弱可精准调节。',
        '磁场强度与线圈匝数 N 和电流 I 的乘积（安匝数）成正比。',
        '软铁芯“易磁化、也易退磁”，确保断电后衔铁立刻弹回不粘连。',
      ],
    },
    goals: [
      '通电但抽出软铁芯，观察空心线圈磁力很弱、难以吸动衔铁',
      '插入软铁芯并调大电流至 ≥ 2 A，观察磁场剧增吸合衔铁',
      '切断电源或归零电流，观察衔铁立刻释放复位',
    ],
    controls: [
      { id: 'current', label: '线圈直流电流', kind: 'slider', min: 0, max: 4, step: 0.5, unit: 'A', quick: true },
      { id: 'ironCore', label: '软铁芯', kind: 'toggle', offLabel: '空心线圈', onLabel: '插入软铁芯', quick: true },
      { id: 'turns', label: '线圈匝数 (N)', kind: 'slider', min: 100, max: 500, step: 100, unit: '匝' },
    ],
    defaultControls: { current: 2, ironCore: false, turns: 300 },
    initialRuntime: () => ({ sawAirCore: false, sawPulled: false }),
    sceneType: 'magnet',
    simulate(controls, runtime) {
      const amps = asNum(controls, 'current', 2);
      const core = asBool(controls, 'ironCore');
      const turns = asNum(controls, 'turns', 300);
      const mmf = amps * turns;
      const coreBoost = core ? 1.0 : 0.14;
      const strength = Math.min(1, (mmf / 800) * coreBoost);
      const pulled = strength >= 0.45;
      const powerW = Math.round(amps * 12);

      if (amps > 0 && !core) runtime.sawAirCore = true;
      if (pulled) runtime.sawPulled = true;

      return {
        voltageV: amps > 0 ? 12 : 0,
        currentA: amps,
        powerW,
        energized: amps > 0,
        extraPills: [{ label: '磁动势', value: `${Math.round(mmf)} A·匝`, tone: pulled ? 'ok' : 'idle' }],
        status: {
          tone: pulled ? 'ok' : amps > 0 ? 'warn' : 'idle',
          text: pulled
            ? `强磁吸合！软铁芯汇聚 ${Math.round(mmf)} 安匝磁动势，轻松吸住右侧钢制衔铁！`
            : amps > 0
              ? '空心线圈或电流偏小：磁感线发散，吸力不足以拉动衔铁（试试插入软铁芯！）。'
              : '断电消磁：电流归零，软铁芯退磁，衔铁复位。',
        },
        parts: [
          { name: `铜绕组 (${turns} 匝)`, role: '产生安匝磁动势', status: `${amps.toFixed(1)} A`, tone: amps > 0 ? 'ok' : 'idle', detail: `安匝数 N·I = ${Math.round(mmf)} A·turns。` },
          { name: '软铁芯', role: '高磁导率聚磁核心', status: core ? '已插入 (磁力放大)' : '已抽出 (空心弱磁)', tone: core ? 'ok' : 'warn', detail: '将磁感线集中引导至磁极气隙。' },
        ],
        maths: [
          {
            title: '磁动势（安匝数）',
            formula: 'MMF = N × I',
            substitution: `MMF = ${turns} 匝 × ${amps.toFixed(1)} A`,
            result: `${Math.round(mmf)} A·turns (${core ? '含铁芯高磁通' : '空心低磁通'})`,
          },
        ],
        goalsMet: [asBool(runtime, 'sawAirCore'), asBool(runtime, 'sawPulled'), asBool(runtime, 'sawPulled') && amps === 0],
        schematic: {
          archetype: 'electromagnet',
          badge: pulled ? '衔铁已吸合' : amps > 0 ? '弱磁场' : '断电消磁',
          liveOn: amps > 0,
          neutralOn: amps > 0,
          flowActive: amps > 0,
          voltageText: '12 V DC',
          currentText: `${amps.toFixed(1)} A`,
          powerText: `${powerW} W`,
          extra: { core, strength, pulled },
        },
        scene: { strength, ironCore: core, flowSpeed: amps * 0.5 },
      };
    },
  },

  /* 22. 电动机如何旋转 */
  {
    index: 22,
    chapterId: 'ch5',
    slug: 'motor',
    title: '电动机如何旋转',
    subtitle: '永磁定子、通电转子与每半圈翻转一次电流的裂环换向器',
    lede: '同极相斥、异极相吸，但如果不改变电流方向，转子转到半圈就会卡死不动！观察黄铜「裂环换向器」如何在每转过 180° 时自动反转线圈电流，让电动机持续飞速旋转。',
    overview: {
      summary:
        '直流电动机由红蓝 N/S 永磁定子、可旋转的铜线圈转子与裂环换向器构成。电刷紧贴换向器两片半圆铜环，每当线圈转过平衡点，两片铜环互换接触的电刷，线圈内电流瞬间反向，电磁转矩始终朝同一方向推着转子旋转！反转电源极性即可让电机倒转。',
      howToInteract:
        '调节直流供电电压体验转速变化，并点击「反转电源极性」观察电流方向与 3D 扇叶转向同步倒转。',
      keyPoints: [
        '没有换向器，转子只会在磁极对齐处晃动半圈后锁死。',
        '电压越高，电枢电流和反电动势平衡点越高，转速越快。',
        '对调正负极（极性反转），洛伦兹力方向翻转，电机立即反转。',
      ],
    },
    goals: [
      '接通电源并调高电压至 ≥ 9 V，让电动机高速正转',
      '切换「电源极性」为反向，观察电流方向与扇叶立刻倒转',
      '将电压调回 0 V，让电机平稳停转',
    ],
    controls: [
      { id: 'voltage', label: '直流供电电压', kind: 'slider', min: 0, max: 12, step: 3, unit: 'V', quick: true },
      {
        id: 'polarity',
        label: '电源极性',
        kind: 'segmented',
        options: [
          { value: 'fwd', label: '正接 (顺时针正转)' },
          { value: 'rev', label: '反接 (逆时针反转)' },
        ],
        quick: true,
      },
    ],
    defaultControls: { voltage: 6, polarity: 'fwd' },
    initialRuntime: () => ({ sawFastFwd: false, sawRev: false }),
    sceneType: 'motor',
    simulate(controls, runtime) {
      const v = asNum(controls, 'voltage', 6);
      const rev = asStr(controls, 'polarity', 'fwd') === 'rev';
      const rpm = Math.round((v / 12) * 1800);
      const currentA = v > 0 ? Number((0.4 + (v / 12) * 1.4).toFixed(2)) : 0;
      const powerW = Math.round(v * currentA);

      if (v >= 9 && !rev) runtime.sawFastFwd = true;
      if (v > 0 && rev) runtime.sawRev = true;

      return {
        voltageV: v,
        currentA,
        powerW,
        energized: v > 0,
        extraPills: [{ label: '转速', value: `${rev && rpm > 0 ? '-' : ''}${rpm} RPM`, tone: v > 0 ? 'ok' : 'idle' }],
        status: {
          tone: v > 0 ? 'ok' : 'idle',
          text:
            v === 0
              ? '直流电源 0 V，转子静止。'
              : `电机${rev ? '反转' : '正转'}中 (${rpm} RPM)：裂环换向器每半圈自动翻转一次线圈电流，维持连续单向转矩！`,
        },
        parts: [
          { name: '裂环换向器 + 碳刷', role: '每 180° 自动换向', status: v > 0 ? `换向 ${(rpm / 30).toFixed(0)} 次/秒` : '静止', tone: v > 0 ? 'ok' : 'idle', detail: '防止转子转到对极处锁死的关键机械机关。' },
          { name: '定子 N/S 磁极与转子', role: '电磁转矩输出', status: `${rpm} RPM (${rev ? '反转' : '正转'})`, tone: v > 0 ? 'ok' : 'idle', detail: '安培力 F = B·I·L 推动线圈绕轴旋转。' },
        ],
        maths: [
          {
            title: '直流电机转速与功率',
            formula: 'RPM ∝ V_supply  |  P = V × I',
            substitution: `P = ${v} V × ${currentA.toFixed(2)} A`,
            result: `${powerW} W（转速 ${rpm} RPM）`,
          },
        ],
        goalsMet: [asBool(runtime, 'sawFastFwd'), asBool(runtime, 'sawRev'), (asBool(runtime, 'sawFastFwd') || asBool(runtime, 'sawRev')) && v === 0],
        schematic: {
          archetype: 'dc-motor',
          badge: v > 0 ? `${rpm} RPM ${rev ? '↺' : '↻'}` : '停转',
          liveOn: v > 0,
          neutralOn: v > 0,
          flowActive: v > 0,
          voltageText: `${v} V DC`,
          currentText: `${currentA.toFixed(1)} A`,
          powerText: `${powerW} W`,
          extra: { rev, rpm },
        },
        scene: {
          rpmNorm: v / 12,
          direction: rev ? -1 : 1,
          flowSpeed: v / 10,
        },
      };
    },
  },

  /* 23. 电风扇调速原理 */
  {
    index: 23,
    chapterId: 'ch5',
    slug: 'fan-speed',
    title: '电风扇调速原理',
    subtitle: '1、2、3 档琴键如何切换抽头扼流线圈降压',
    question: '按下风扇的 1、2、3 档琴键时，内部并没有电子调速芯片，电机为何能顺畅变慢？',
    takeaway: '电风扇利用多抽头铁芯电感的交流感抗分压：串入匝数越多、电机分压越低，风速越柔和且发热远小于电阻。',
    supportsCutaway: true,
    lede: '直接点击 3D 调速器上的 0/1/2/3 机械琴键，透过顶窗（或开启「剖视模式」）观察内部铜线绕组如何按档位分节接入，以交流感抗温和降压调速。',
    guideSteps: [
      {
        title: '步骤 1/3 · 按下 1 档低速',
        hint: '直接点击 3D 调速器上的「1 低」琴键（或底部按钮），观察两段铜绕组全部接入工作！',
        check: (c) => c.gear === '1',
      },
      {
        title: '步骤 2/3 · 切至 2 档中速',
        hint: '按下「2 中」琴键，前键自动弹起，仅剩一半绕组参与分压，风扇加速旋转。',
        check: (c) => c.gear === '2',
      },
      {
        title: '步骤 3/3 · 切至 3 档直通高速',
        hint: '按下「3 高」琴键，绕组完全旁路直通 230 V！也可点击右上角「剖视模式」透视电机定子。',
        check: (c) => c.gear === '3',
      },
    ],
    overview: {
      summary:
        '交流电通过电感线圈时会遇到感抗 $X_L = 2\pi f L$。1 档串联最多线圈匝数，感抗最大，风扇分得电压最低、风速最柔；2 档切入一半匝数；3 档直通 230 V 市电，风扇全速运转。电感主要储存并归还磁场能量，发热量远低于大电阻。',
      howToInteract:
        '切换琴键 0 / 1 / 2 / 3 档，观察 3D 风扇转速、实际加在电机两端的电压以及感抗分压比例变化。',
      keyPoints: [
        '3 档（高速）绕过全部调速线圈，电机直连 230 V。',
        '1 档（低速）串入全部调速线圈匝数，感抗吃掉约 90 V 压降。',
        '电感降压属于无功分压，比电阻调速更省电、温升更低。',
      ],
    },
    goals: [
      '切至 1 档（微风），观察抽头电感全接入分压降速',
      '切至 2 档（中风），对比电压与转速提升',
      '切至 3 档（强风直通 230 V），达到最高风速',
    ],
    controls: [
      {
        id: 'gear',
        label: '风扇琴键档位',
        kind: 'segmented',
        options: [
          { value: '0', label: '0 关' },
          { value: '1', label: '1 档微风' },
          { value: '2', label: '2 档中风' },
          { value: '3', label: '3 档强风' },
        ],
        quick: true,
      },
    ],
    defaultControls: { gear: '0' },
    initialRuntime: () => ({ g1: false, g2: false, g3: false }),
    sceneType: 'fan-speed',
    simulate(controls, runtime) {
      const gear = asStr(controls, 'gear', '0');
      if (gear === '1') runtime.g1 = true;
      if (gear === '2') runtime.g2 = true;
      if (gear === '3') runtime.g3 = true;

      const specs: Record<string, { vMotor: number; rpm: number; powerW: number; chokeTurns: number }> = {
        '0': { vMotor: 0, rpm: 0, powerW: 0, chokeTurns: 0 },
        '1': { vMotor: 140, rpm: 650, powerW: 24, chokeTurns: 100 },
        '2': { vMotor: 185, rpm: 1020, powerW: 40, chokeTurns: 50 },
        '3': { vMotor: 230, rpm: 1400, powerW: 58, chokeTurns: 0 },
      };
      const s = specs[gear] ?? specs['0'];
      const currentA = s.powerW / V_MAINS;

      return {
        voltageV: s.vMotor,
        currentA,
        powerW: s.powerW,
        energized: gear !== '0',
        extraPills: [{ label: '风速', value: `${s.rpm} RPM`, tone: gear !== '0' ? 'ok' : 'idle' }],
        status: {
          tone: gear !== '0' ? 'ok' : 'idle',
          text:
            gear === '0'
              ? '风扇已关闭（0 档断开）。'
              : `当前 ${gear} 档：串入 ${s.chokeTurns}% 扼流线圈，电机实际分压 ${s.vMotor} V，转速 ${s.rpm} RPM。`,
        },
        parts: [
          {
            id: 'power',
            name: '230 V 交流电源',
            role: '50 Hz 单相市电供电',
            status: '230 V 输出',
            tone: 'ok',
            detail: '提供 50 Hz 交流电，这是电感产生感抗分压的前提。',
          },
          {
            id: 'regulator',
            name: '抽头扼流调速器',
            role: '多抽头铁芯电感分压',
            status: gear === '0' ? '0 档断开' : gear === '3' ? '3 档旁路直通 (0%)' : `接入 ${s.chokeTurns}% 铜绕组`,
            tone: gear !== '0' ? 'ok' : 'idle',
            detail: gear === '3' ? '3 档直接经铜排旁路，绕组不接入，零压降。' : '利用感抗 X_L = 2πfL 温和降压，发热量远低于大电阻。',
          },
          {
            id: 'fan',
            name: '单相交流风扇电机',
            role: '感应电机 + 四叶曲面风轮',
            status: `${s.rpm} RPM (${s.vMotor} V)`,
            tone: gear !== '0' ? 'ok' : 'idle',
            detail: `教学简化模型估算输入功率 ${s.powerW} W（点击模型可聚焦观察定子与转子）。`,
          },
        ],
        maths: [
          {
            title: '交流感抗分压（教学简化模型）',
            formula: 'X_L = 2π · f · L  (f = 50 Hz)',
            substitution: `标称 230 V → 绕组介入 ${s.chokeTurns}% → 电机分压 ≈ ${s.vMotor} V`,
            result: `稳态约 ${s.rpm} RPM（模型估算 ${s.powerW} W）`,
            note: '注：本参数为便于教学对比的简化稳态仿真值，真实电风扇视扇叶尺寸与功率因数略有差异。',
          },
        ],
        goalsMet: [asBool(runtime, 'g1'), asBool(runtime, 'g2'), asBool(runtime, 'g3')],
        schematic: {
          archetype: 'fan-choke',
          badge: gear === '0' ? '已关闭' : `${gear} 档 (${s.vMotor} V)`,
          liveOn: gear !== '0',
          neutralOn: gear !== '0',
          flowActive: gear !== '0',
          voltageText: `${s.vMotor} V`,
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${s.powerW} W`,
          extra: { gear: Number(gear), vMotor: s.vMotor },
        },
        scene: {
          gear: Number(gear),
          rpmNorm: s.rpm / 1400,
          flowSpeed: gear === '0' ? 0 : 0.45 + Number(gear) * 0.25,
        },
      };
    },
  },

  /* 24. 会自动补水的水箱 */
  {
    index: 24,
    chapterId: 'ch5',
    slug: 'water-tank',
    title: '会自动补水的水箱',
    subtitle: '带有上限与下限滞回死区的浮球开关控制水泵',
    lede: '如果水箱一满就停、稍微掉一滴水又立刻启泵，水泵会在几分钟内频繁启停烧毁！观察浮球开关如何设置「30% 低液位启动、85% 高液位停止」的滞回区间（Hysteresis），让水泵从容补水。',
    overview: {
      summary:
        '楼顶水箱自动供水采用经典的双限位浮球滞回控制：当用水导致水位跌破 30% 时，浮球下坠扣合水泵开关开始全力抽水；即使水位回升超过 30%，水泵依然保持运行，直到水位到达 85% 顶限才可靠断开。',
      howToInteract:
        '打开「开启家庭用水放水」让水位下降触发 30% 自动启泵，再关小用水观察水泵一直抽到 85% 自动停机。',
      keyPoints: [
        '滞回控制（30% 启 / 85% 停）彻底消除临界点高频抖动，延长电机寿命。',
        '30%–85% 之间水泵的状态取决于“历史记忆”（正在加水还是正在放水）。',
        '同样的滞回思想也广泛应用于冰箱、热水器与恒温空调！',
      ],
    },
    goals: [
      '打开用水阀门使水位跌破 30%，触发浮球开关自动启动水泵',
      '关闭用水阀门，让水泵持续补水直到达到 85% 自动停泵',
      '观察水位处于 50% 附近时，在“未启泵”和“补水中”可保持不同状态（滞回记忆）',
    ],
    controls: [
      { id: 'drainOpen', label: '家庭放水龙头', kind: 'toggle', offLabel: '关闭放水', onLabel: '快速放水', quick: true },
      { id: 'pumpPower', label: '水泵总电源', kind: 'toggle', offLabel: '断电', onLabel: '供电', quick: true },
    ],
    defaultControls: { drainOpen: true, pumpPower: true },
    initialRuntime: () => ({ level: 55, pumpLatched: false, sawAutoStart: false, sawAutoStop: false, sawMidIdle: true, sawMidPumping: false }),
    sceneType: 'water-tank',
    simulate(controls, runtime, dt) {
      const drain = asBool(controls, 'drainOpen', true);
      const power = asBool(controls, 'pumpPower', true);
      let level = asNum(runtime, 'level', 55);
      let latched = asBool(runtime, 'pumpLatched', false);

      if (level <= 30 && !latched) {
        latched = true;
        runtime.sawAutoStart = true;
      } else if (level >= 85 && latched) {
        latched = false;
        runtime.sawAutoStop = true;
      }

      const pumpRunning = power && latched;
      const inflow = pumpRunning ? 22 : 0;
      const outflow = drain ? 14 : 0;
      level = Math.max(5, Math.min(95, level + (inflow - outflow) * dt));

      if (level > 42 && level < 65) {
        if (pumpRunning) runtime.sawMidPumping = true;
        else runtime.sawMidIdle = true;
      }

      runtime.level = level;
      runtime.pumpLatched = latched;

      const powerW = pumpRunning ? 550 : 0;
      const currentA = powerW / V_MAINS;

      return {
        voltageV: power ? V_MAINS : 0,
        currentA,
        powerW,
        energized: pumpRunning,
        extraPills: [
          { label: '水位', value: `${Math.round(level)}%`, tone: level <= 30 ? 'warn' : 'ok' },
          { label: '水泵', value: pumpRunning ? '抽水中' : '待机', tone: pumpRunning ? 'ok' : 'idle' },
        ],
        status: {
          tone: pumpRunning ? 'ok' : level <= 30 ? 'warn' : 'idle',
          text: pumpRunning
            ? `浮球低位已触发 → 水泵全力补水中（当前水位 ${Math.round(level)}%，达 85% 自动停泵）`
            : `水泵休眠待机（当前水位 ${Math.round(level)}%，跌破 30% 时自动启泵）`,
        },
        parts: [
          { name: '双止点浮球开关', role: '30% 闭合 / 85% 断开', status: latched ? '触点闭合 (补水态)' : '触点断开 (满水态)', tone: latched ? 'ok' : 'idle', detail: '55% 宽滞回死区避免水泵频繁启停。' },
          { name: '550 W 离心抽水泵', role: '高扬程供水电机', status: pumpRunning ? '运行中 (2.39 A)' : '停止', tone: pumpRunning ? 'ok' : 'idle', detail: '抽水速率大于放水速率以确保水箱能补满。' },
        ],
        maths: [
          {
            title: '滞回控制带宽',
            formula: 'ΔH = Level_high − Level_low',
            substitution: `ΔH = 85% − 30% (当前 ${Math.round(level)}%)`,
            result: '55% 缓冲死区（保护电机不频启）',
          },
        ],
        goalsMet: [
          asBool(runtime, 'sawAutoStart'),
          asBool(runtime, 'sawAutoStop'),
          asBool(runtime, 'sawMidIdle') && asBool(runtime, 'sawMidPumping'),
        ],
        schematic: {
          archetype: 'water-tank',
          badge: `水位 ${Math.round(level)}% · ${pumpRunning ? '抽水' : '停泵'}`,
          liveOn: power,
          neutralOn: power,
          flowActive: pumpRunning,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { level, pumpRunning },
        },
        scene: { levelPct: level, pumpOn: pumpRunning },
      };
    },
  },

  /* 25. 自动开关的电动门 */
  {
    index: 25,
    chapterId: 'ch5',
    slug: 'gate',
    title: '自动开关的电动门',
    subtitle: '靠两端机械限位微动开关精准刹停正反转电机',
    lede: '庭院电动平移门怎么知道自己已经完全打开或关紧、不会一头撞坏门柱烧毁电机？答案是轨道两端的两只常闭（NC）「限位微动开关」：门体一碰到挡块，立刻顶断对应方向的供电回路！',
    overview: {
      summary:
        '电动门控制由两条独立方向的回路组成：开门指令串联“全开限位开关”，关门指令串联“全关限位开关”。即使指令持续按下，一旦门体抵达终点压下限位微动开关，电机该方向立刻失电刹停，且仍允许反方向启动。',
      howToInteract:
        '切换「遥控指令」为开门、停止或关门，观察门体滑动到轨道尽头时对应红色限位开关如何自动切断电机电流。',
      keyPoints: [
        '限位开关串联在对应方向的电机支路中，属于硬件级刚性防撞保护。',
        '左端全关限位只切断“关门”回路，不影响再次“开门”；右端同理。',
        '工业电梯、卷帘门、车库门与 3D 打印机均采用同样的限位归零原理。',
      ],
    },
    goals: [
      '发出「开门」指令，观察电动门滑行至 100% 触碰右限位自动停机',
      '发出「关门」指令，观察电动门滑回 0% 触碰左限位自动停机',
      '在门体运动中途切至「暂停」，验证可停在任意半开位置',
    ],
    controls: [
      {
        id: 'command',
        label: '电动门遥控指令',
        kind: 'segmented',
        options: [
          { value: 'close', label: '◀ 关门' },
          { value: 'stop', label: '■ 暂停' },
          { value: 'open', label: '▶ 开门' },
        ],
        quick: true,
      },
    ],
    defaultControls: { command: 'stop' },
    initialRuntime: () => ({ pos: 0, hitOpen: false, hitClose: false, stoppedMid: false }),
    sceneType: 'gate',
    simulate(controls, runtime, dt) {
      const cmd = asStr(controls, 'command', 'stop');
      let pos = asNum(runtime, 'pos', 0);
      let movingDir = 0;

      if (cmd === 'open' && pos < 100) {
        pos = Math.min(100, pos + dt * 36);
        movingDir = pos < 100 ? 1 : 0;
        if (pos >= 100) runtime.hitOpen = true;
      } else if (cmd === 'close' && pos > 0) {
        pos = Math.max(0, pos - dt * 36);
        movingDir = pos > 0 ? -1 : 0;
        if (pos <= 0) runtime.hitClose = true;
      } else if (cmd === 'stop' && pos > 10 && pos < 90) {
        runtime.stoppedMid = true;
      }
      runtime.pos = pos;

      const atLeftLimit = pos <= 0.1;
      const atRightLimit = pos >= 99.9;
      const powerW = movingDir !== 0 ? 320 : 0;
      const currentA = powerW / V_MAINS;

      return {
        voltageV: V_MAINS,
        currentA,
        powerW,
        energized: movingDir !== 0,
        extraPills: [{ label: '开度', value: `${Math.round(pos)}%`, tone: movingDir !== 0 ? 'ok' : 'idle' }],
        status: {
          tone: movingDir !== 0 ? 'ok' : 'idle',
          text:
            movingDir === 1
              ? `正在开门滑行 (${Math.round(pos)}%)，右端全开限位开关监视中...`
              : movingDir === -1
                ? `正在关门滑行 (${Math.round(pos)}%)，左端全关限位开关监视中...`
                : atRightLimit && cmd === 'open'
                  ? '已触碰右端「全开限位开关」！开门回路自动切断，电机安全停机。'
                  : atLeftLimit && cmd === 'close'
                    ? '已触碰左端「全关限位开关」！关门回路自动切断，电机安全停机。'
                    : `电动门静止在 ${Math.round(pos)}% 位置。`,
        },
        parts: [
          { name: '左限位开关 (全关)', role: '常闭防撞保护', status: atLeftLimit ? '已压下断开!' : '常闭导通', tone: atLeftLimit ? 'warn' : 'ok', detail: '抵达 0% 瞬间切断关门方向电流。' },
          { name: '右限位开关 (全开)', role: '常闭防撞保护', status: atRightLimit ? '已压下断开!' : '常闭导通', tone: atRightLimit ? 'warn' : 'ok', detail: '抵达 100% 瞬间切断开门方向电流。' },
        ],
        maths: [
          {
            title: '方向使能逻辑',
            formula: 'Motor_Open = Cmd_Open ∧ ¬Limit_Right',
            substitution: `Open=${cmd === 'open' ? 1 : 0} ∧ ¬(${atRightLimit ? 1 : 0})`,
            result: movingDir !== 0 ? `电机驱动中 (${powerW} W)` : '电机已安全停转 (0 W)',
          },
        ],
        goalsMet: [asBool(runtime, 'hitOpen'), asBool(runtime, 'hitClose'), asBool(runtime, 'stoppedMid')],
        schematic: {
          archetype: 'sliding-gate',
          badge: movingDir === 1 ? '开门中 ▶' : movingDir === -1 ? '◀ 关门中' : `开度 ${Math.round(pos)}%`,
          liveOn: true,
          neutralOn: true,
          flowActive: movingDir !== 0,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { pos, movingDir, atLeftLimit, atRightLimit },
        },
        scene: { posPct: pos, movingDir },
      };
    },
  },

  /* 26. 变压器的工作原理 */
  {
    index: 26,
    chapterId: 'ch5',
    slug: 'transformer',
    title: '变压器的工作原理',
    subtitle: '两个完全绝缘的线圈，仅靠铁芯中的交变磁场隔空传能',
    lede: '手机充电器、门铃降压器与小区配电变压器为何能改变电压并实现安全电气隔离？观察原边与副边匝数比如何按严格比例决定输出电压，同时切到直流（DC）看看为什么变压器只认交流电！',
    overview: {
      summary:
        '根据法拉第电磁感应定律，只有“不断变化的磁场”才能在副边线圈感应出电压。50 Hz 交流电在叠片硅钢铁芯中每秒建立并翻转 100 次交变磁通，使副边精确输出 $V_2 = V_1 \cdot (N_2 / N_1)$。而直流电产生的磁场恒定不变，磁通变化率为零，副边输出瞬间跌为 0 V！',
      howToInteract:
        '调节「副边线圈匝数 N₂」观察输出电压与灯泡亮度变化，再把电源切为「直流 DC」验证电磁感应瞬间消失。',
      keyPoints: [
        '变压比严格等于匝数比：V₂ / V₁ = N₂ / N₁。',
        '能量守恒：降压的同时允许输出更大电流（V₁·I₁ ≈ V₂·I₂）。',
        '原副边之间没有任何金属导线相连，提供宝贵的电气安全隔离。',
      ],
    },
    goals: [
      '在交流（AC）模式下调节副边匝数降至 100 匝，实现降压输出',
      '提高副边匝数至 ≥ 400 匝，观察副边升压并显著提亮灯泡',
      '切换输入电源为「直流 DC」，验证稳恒磁场无法感应出电压（0 V）',
    ],
    controls: [
      {
        id: 'sourceType',
        label: '输入电源类型',
        kind: 'segmented',
        options: [
          { value: 'ac', label: '230 V 交流电 (50 Hz AC)' },
          { value: 'dc', label: '230 V 直流电 (0 Hz DC)' },
        ],
        quick: true,
      },
      { id: 'n2', label: '副边匝数 N₂ (原边固定 400 匝)', kind: 'slider', min: 100, max: 500, step: 50, unit: '匝', quick: true },
    ],
    defaultControls: { sourceType: 'ac', n2: 200 },
    initialRuntime: () => ({ sawStepDown: false, sawHigh: false, sawDcFail: false }),
    sceneType: 'transformer',
    simulate(controls, runtime) {
      const ac = asStr(controls, 'sourceType', 'ac') === 'ac';
      const n1 = 400;
      const n2 = asNum(controls, 'n2', 200);
      const ratio = n2 / n1;
      const v2 = ac ? V_MAINS * ratio : 0;
      const rLoad = 882;
      const i2 = v2 / rLoad;
      const powerW = v2 * i2;
      const i1 = ac ? powerW / V_MAINS : 0;

      if (ac && n2 <= 150) runtime.sawStepDown = true;
      if (ac && n2 >= 400) runtime.sawHigh = true;
      if (!ac) runtime.sawDcFail = true;

      return {
        voltageV: Math.round(v2),
        currentA: i2,
        powerW: Math.round(powerW),
        energized: ac && v2 > 0,
        extraPills: [{ label: '匝数比', value: `1 : ${ratio.toFixed(2)}`, tone: ac ? 'ok' : 'warn' }],
        status: {
          tone: !ac ? 'warn' : 'ok',
          text: !ac
            ? '直流电失效！直流磁场恒定不变（dΦ/dt = 0），副边无法感应出任何电压（0 V），灯泡完全熄灭！'
            : `交变磁通隔空传能：匝数比 ${n1}:${n2}，将 230 V AC 精准变换为 ${v2.toFixed(0)} V AC（副边 ${Math.round(powerW)} W）。`,
        },
        parts: [
          { name: `原边线圈 (${n1} 匝) + 硅钢叠片铁芯`, role: '建立交变主磁通', status: ac ? '50 Hz 交变磁通' : '直流稳恒磁场 (失效)', tone: ac ? 'ok' : 'warn', detail: '采用绝缘硅钢片叠压以大幅降低涡流发热。' },
          { name: `副边隔离线圈 (${n2} 匝)`, role: '感应输出目标电压', status: `${v2.toFixed(0)} V (${i2.toFixed(2)} A)`, tone: ac ? 'ok' : 'idle', detail: '与原边市电完全物理绝缘隔离。' },
        ],
        maths: [
          {
            title: '理想变压器电压与匝数比',
            formula: 'V₂ = V₁ × (N₂ / N₁)',
            substitution: ac ? `V₂ = 230 V × (${n2} / ${n1})` : '直流 dΦ/dt = 0 → V₂ = 0 V',
            result: `${v2.toFixed(1)} V（原边电流 ${i1.toFixed(2)} A）`,
          },
        ],
        goalsMet: [asBool(runtime, 'sawStepDown'), asBool(runtime, 'sawHigh'), asBool(runtime, 'sawDcFail')],
        schematic: {
          archetype: 'transformer',
          badge: ac ? `${Math.round(v2)} V AC` : 'DC 无法变压 (0 V)',
          liveOn: true,
          neutralOn: true,
          flowActive: ac,
          fault: !ac,
          voltageText: `${Math.round(v2)} V`,
          currentText: `${i2.toFixed(2)} A`,
          powerText: `${Math.round(powerW)} W`,
          extra: { ac, n1, n2, v2 },
        },
        scene: {
          acMode: ac,
          turnsRatio: ratio,
          brightness: Math.min(1.25, Math.pow(v2 / 230, 1.4)),
          flowPri: ac ? 0.8 : 0.2,
          flowSec: ac ? Math.max(0.3, ratio) : 0,
        },
      };
    },
  },

  /* 27. 电门铃如何叮当作响 */
  {
    index: 27,
    chapterId: 'ch5',
    slug: 'doorbell',
    title: '电门铃如何叮当作响',
    subtitle: '一个专门把自己电路断开又接通的低压自激电磁铁',
    lede: '按住门铃按钮，锤头为什么不是只敲一下而是持续疯狂“叮铃铃”连响？秘密在于弹簧锤臂本身充当了常闭断续触点：电磁铁吸走锤头敲响铜铃的瞬间，自己把电断了，锤头弹回重新通电，周而复始！',
    overview: {
      summary:
        '传统电门铃通过 12 V 门铃变压器降压以确保户外按钮防雨安全。按下门口按钮后，电磁铁得电吸拉弹簧衔铁撞向铜铃；衔铁离开背后的调节螺钉瞬间切断回路；电磁铁失磁，弹簧把衔铁拉回螺钉重新通电——每秒循环十几到二十次！',
      howToInteract:
        '按住 3D 按钮或开关「按住门铃按钮」，并尝试「卡住自断触点」看看失去自断机构后为何只会闷响一声。',
      keyPoints: [
        '门口按钮位于户外潮湿环境，必须由降压变压器提供 8–12 V 安全特低电压（SELV）。',
        '自断式断续触点构成了人类历史上最早的机电振荡器。',
        '如果触点粘连卡死，锤头只会敲一下铜铃并一直吸死在上面。',
      ],
    },
    goals: [
      '按住门口门铃按钮，触发自激电磁铁连续高频打铃',
      '模拟「自断触点粘连」，观察门铃失去振荡仅敲一声吸死',
      '恢复触点并松开门铃按钮，安静待机',
    ],
    controls: [
      { id: 'buttonPressed', label: '门口门铃按钮', kind: 'toggle', offLabel: '松开', onLabel: '按住不放', quick: true },
      { id: 'contactStuck', label: '内部自断触点状态', kind: 'toggle', offLabel: '正常弹性自断', onLabel: '触点粘连卡死', tone: 'danger', quick: true },
    ],
    defaultControls: { buttonPressed: false, contactStuck: false },
    initialRuntime: () => ({ sawRing: false, sawStuck: false }),
    sceneType: 'doorbell',
    simulate(controls, runtime) {
      const pressed = asBool(controls, 'buttonPressed');
      const stuck = asBool(controls, 'contactStuck');
      const ringing = pressed && !stuck;
      if (ringing) runtime.sawRing = true;
      if (pressed && stuck) runtime.sawStuck = true;

      const currentA = pressed ? (stuck ? 1.2 : 0.65) : 0;
      const powerW = Math.round(12 * currentA);

      return {
        voltageV: 12,
        currentA,
        powerW,
        energized: pressed,
        status: {
          tone: ringing ? 'ok' : pressed && stuck ? 'warn' : 'idle',
          text: ringing
            ? '叮铃铃——！电磁铁吸合敲钟 → 触点断开失磁 → 弹簧复位重通，每秒自激振铃约 18 次！'
            : pressed && stuck
              ? '触点粘连故障：仅敲响“咚”一声后锤头被死死吸住不再震动，且线圈持续发热（1.2 A）！'
              : '安全 12 V 门铃待机中，按住按钮体验自断振荡！',
        },
        parts: [
          { name: '12 V 安全降压变压器', role: '隔离市电保障户外安全', status: '12 V~ SELV', tone: 'ok', detail: '即使门口按钮淋雨也不会发生触电危险。' },
          { name: '弹簧衔铁 + 自断触点', role: '机电自激振荡核心', status: ringing ? '18 Hz 高频振铃' : pressed && stuck ? '吸死卡滞!' : '常闭待机', tone: ringing ? 'ok' : pressed && stuck ? 'warn' : 'idle', detail: '用自身位移切断自身供电的负反馈闭环。' },
        ],
        maths: [
          {
            title: '安全特低电压功率',
            formula: 'P = V_bell × I_avg',
            substitution: `P = 12 V × ${currentA.toFixed(2)} A`,
            result: `${powerW} W（远低于人体 50 V 安全限值）`,
          },
        ],
        goalsMet: [asBool(runtime, 'sawRing'), asBool(runtime, 'sawStuck'), asBool(runtime, 'sawRing') && !pressed && !stuck],
        schematic: {
          archetype: 'doorbell',
          badge: ringing ? '叮铃铃 18 Hz' : pressed && stuck ? '触点粘连!' : '12 V 待机',
          liveOn: pressed,
          neutralOn: pressed,
          flowActive: pressed,
          fault: pressed && stuck,
          voltageText: '12 V~',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { pressed, ringing, stuck },
        },
        scene: { buttonPressed: pressed, ringing },
      };
    },
  },
];
