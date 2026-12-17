import type { LessonDefinition } from '@/types/lesson';
import { V_MAINS, asBool, asStr, fmtCurrent } from './helpers';

export const CHAPTER_1_LESSONS: LessonDefinition[] = [
  /* 1. 点亮一盏灯 */
  {
    index: 1,
    chapterId: 'ch1',
    slug: 'light-a-lamp',
    title: '点亮一盏灯',
    subtitle: '有去路，也要有回路',
    lede: '从尚未接线的市电电源、墙壁开关和一盏 60 W 灯泡开始。分别接上棕色火线和蓝色零线，再合上开关，构成完整回路点亮灯泡。',
    overview: {
      summary:
        '电流必须形成完整的闭合回路才能做功。交流市电通过棕色火线（L）将电能送至开关与灯泡，再经蓝色零线（N）流回电源。墙壁开关总是串联在火线侧，以确保关灯后灯座不带危险电压。',
      howToInteract:
        '在右侧「电路」面板或左下角快捷栏中接通棕色火线与蓝色零线，也可以直接在 3D 实验台中点击铜片墙壁开关来控制通断。',
      keyPoints: [
        '仅有火线没有零线无法形成电流，灯泡不会亮。',
        '墙壁开关必须断开火线（L），而不是零线（N），这样换灯泡才更安全。',
        '一盏 230 V / 60 W 的白炽灯工作电流约为 0.26 A（260 mA）。',
      ],
    },
    goals: [
      '同时接上棕色火线与蓝色零线',
      '合上墙壁开关，点亮 60 W 灯泡',
      '断开开关或拆掉一根导线，切断电流回路',
    ],
    controls: [
      { id: 'liveConnected', label: '火线（棕色）', kind: 'toggle', offLabel: '断开', onLabel: '接通', quick: true },
      { id: 'neutralConnected', label: '零线（蓝色）', kind: 'toggle', offLabel: '断开', onLabel: '接通', quick: true },
      { id: 'switchClosed', label: '墙壁开关', kind: 'toggle', offLabel: '断开', onLabel: '接通', quick: true },
    ],
    defaultControls: {
      liveConnected: false,
      neutralConnected: false,
      switchClosed: false,
    },
    initialRuntime: () => ({ everLit: false }),
    sceneType: 'light-a-lamp',
    simulate(controls, runtime) {
      const live = asBool(controls, 'liveConnected');
      const neutral = asBool(controls, 'neutralConnected');
      const sw = asBool(controls, 'switchClosed');
      const closedLoop = live && neutral && sw;
      if (closedLoop) runtime.everLit = true;
      const everLit = asBool(runtime, 'everLit');
      const powerW = closedLoop ? 60 : 0;
      const currentA = closedLoop ? powerW / V_MAINS : 0;
      const lampR = (V_MAINS * V_MAINS) / 60;

      let statusText = '回路未接通：请先接上棕色火线与蓝色零线，再合上墙壁开关。';
      let tone: 'idle' | 'ok' | 'warn' = 'idle';
      if (closedLoop) {
        statusText = `回路闭合：${currentA.toFixed(2)} A 电流沿棕色火线流出，经蓝色零线返回`;
        tone = 'ok';
      } else if (live && neutral && !sw) {
        statusText = '火线与零线已接好，但墙壁开关处于断开状态，尚无电流流过。';
      } else if (live && !neutral) {
        statusText = '仅接了火线，缺少蓝色零线回路——灯座虽可能带电，但无法形成电流！';
        tone = 'warn';
      } else if (!live && neutral) {
        statusText = '仅接了蓝色零线，尚未引入棕色火线供电。';
      }

      return {
        voltageV: V_MAINS,
        currentA,
        powerW,
        energized: closedLoop,
        status: { tone, text: statusText },
        parts: [
          {
            name: '230 V 市电电源',
            role: '50 Hz 单相交流供电',
            status: '带电待命',
            tone: 'ok',
            detail: '火线对零线维持 230 V 有效值交流电压。',
          },
          {
            name: '墙壁开关',
            role: '串联在火线上的通断器',
            status: sw ? '已闭合' : '已断开',
            tone: sw ? 'ok' : 'idle',
            detail: sw ? '动触片已接通，火线直达灯座。' : '在火线侧物理切断电路，灯座安全不带电。',
          },
          {
            name: '60 W 灯泡',
            role: '白炽灯丝负载',
            status: closedLoop ? `明亮发光 (${fmtCurrent(currentA)})` : '熄灭',
            tone: closedLoop ? 'ok' : 'idle',
            detail: closedLoop
              ? `热态灯丝电阻约 ${Math.round(lampR)} Ω，电能转化为光与热。`
              : '两端无电位差或回路断开，无电流通过。',
          },
        ],
        maths: [
          {
            title: '回路电流（功率公式变形）',
            formula: 'I = P / V',
            substitution: closedLoop ? `I = 60 W / 230 V` : `I = 0 W / 230 V`,
            result: closedLoop ? `${currentA.toFixed(2)} A (${Math.round(currentA * 1000)} mA)` : '0.00 A',
            note: '功率不变时，电压越高，所需导线电流越小。',
          },
          {
            title: '热态灯丝电阻（欧姆定律）',
            formula: 'R = V² / P',
            substitution: `R = 230² / 60`,
            result: `${Math.round(lampR)} Ω`,
            note: '灯泡点亮时灯丝温度超过 2500 °C，电阻远高于冷态。',
          },
        ],
        goalsMet: [live && neutral, closedLoop, everLit && !closedLoop],
        schematic: {
          archetype: 'single-lamp',
          badge: closedLoop ? '回路闭合' : '回路断开',
          liveOn: live,
          neutralOn: neutral,
          flowActive: closedLoop,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { switchClosed: sw },
        },
        scene: {
          liveConnected: live,
          neutralConnected: neutral,
          switchClosed: sw,
          flowSpeed: closedLoop ? 1.0 : 0,
          brightness: closedLoop ? 1.0 : 0,
        },
      };
    },
  },

  /* 2. 再加一盏灯 */
  {
    index: 2,
    chapterId: 'ch1',
    slug: 'second-lamp',
    title: '再加一盏灯',
    subtitle: '串联接线还是并联接线',
    question: '家里所有房间的灯为什么彼此独立、关掉一盏不会让全家一起灭灯？',
    takeaway: '家庭照明全部采用并联，确保每盏灯获得满额 230 V 电压且单灯损坏互不影响。',
    lede: '用两盏 60 W 灯泡对比串接（串联）与并列（并联）两种接法。切换接线方式并拧下一只灯泡，亲眼看清为何真实家庭照明总是采用并联电路。',
    guideSteps: [
      {
        title: '步骤 1/4 · 观察串联亮度',
        hint: '当前为串联模式，两盏灯平分 230 V（各 115 V），灯丝微亮。点击下方切至「并联」对比！',
        check: (c) => c.topology === 'parallel',
      },
      {
        title: '步骤 2/4 · 并联全亮',
        hint: '两盏灯已独立接在 230 V 支路上同时全亮（120 W）。试试直接点击 3D 中的灯泡 A 将其拧下！',
        check: (c) => c.topology === 'parallel' && (!c.bulbA || !c.bulbB),
      },
      {
        title: '步骤 3/4 · 独立支路验证',
        hint: '拧下一只灯泡后，另一条支路依然全亮！现在保持缺灯状态切回「串联」看看会发生什么。',
        check: (c) => c.topology === 'series' && (!c.bulbA || !c.bulbB),
      },
    ],
    overview: {
      summary:
        '串联电路中，两盏灯共享同一条路径与 230 V 总电压，每盏灯只分得 115 V，光线明显发暗；一旦拧下任意一盏灯，整条回路立即断电。并联电路中，每盏灯拥有独立支路，均获得完整 230 V 电压，且互不影响。',
      howToInteract:
        '切换「接线方式」对比串联与并联，同时可以在右侧面板或直接点击 3D 灯泡将灯泡拧下/装回，观察另一盏灯与总功率的变化。',
      keyPoints: [
        '串联分压：两盏相同灯泡各得 115 V，总电流减半，总功率仅 30 W。',
        '并联分流：每盏灯均得满额 230 V，总功率为两灯之和（120 W）。',
        '家庭所有灯具与插座均采用并联，确保单个电器故障或关闭不影响其余房间。',
      ],
    },
    goals: [
      '从串联切换为并联，让两盏灯同时达到全亮状态',
      '在并联模式下取下一只灯泡，确认另一盏灯仍然亮着',
      '切回串联并在缺少一只灯泡时观察整条线路熄灭',
    ],
    controls: [
      {
        id: 'topology',
        label: '接线方式',
        kind: 'segmented',
        options: [
          { value: 'series', label: '串联（首尾相接）' },
          { value: 'parallel', label: '并联（各自独立支路）' },
        ],
        quick: true,
      },
      { id: 'bulbA', label: '第一只灯泡已装入', kind: 'toggle', offLabel: '取下', onLabel: '装入', quick: true },
      { id: 'bulbB', label: '第二只灯泡已装入', kind: 'toggle', offLabel: '取下', onLabel: '装入', quick: true },
    ],
    defaultControls: {
      topology: 'series',
      bulbA: true,
      bulbB: true,
    },
    sceneType: 'second-lamp',
    simulate(controls) {
      const topology = asStr(controls, 'topology', 'series');
      const isParallel = topology === 'parallel';
      const aIn = asBool(controls, 'bulbA', true);
      const bIn = asBool(controls, 'bulbB', true);
      const rLamp = (V_MAINS * V_MAINS) / 60; // ~881.7 Ω

      let currentA = 0;
      let powerW = 0;
      let vEach = 0;
      let brightA = 0;
      let brightB = 0;
      let flowA = 0;
      let flowB = 0;

      if (isParallel) {
        const iOne = V_MAINS / rLamp;
        flowA = aIn ? 1.0 : 0;
        flowB = bIn ? 1.0 : 0;
        brightA = aIn ? 1.0 : 0;
        brightB = bIn ? 1.0 : 0;
        currentA = (aIn ? iOne : 0) + (bIn ? iOne : 0);
        powerW = (aIn ? 60 : 0) + (bIn ? 60 : 0);
        vEach = aIn || bIn ? V_MAINS : 0;
      } else {
        if (aIn && bIn) {
          currentA = V_MAINS / (2 * rLamp);
          powerW = V_MAINS * currentA;
          vEach = V_MAINS / 2;
          brightA = 0.36;
          brightB = 0.36;
          flowA = 0.5;
          flowB = 0.5;
        }
      }

      let tone: 'idle' | 'ok' | 'warn' = 'idle';
      let statusText = '';
      if (isParallel) {
        if (aIn && bIn) {
          tone = 'ok';
          statusText = '并联支路：每只装好的灯泡均获得完整 230 V 电压（总功率 120 W）';
        } else if (aIn || bIn) {
          tone = 'ok';
          statusText = '并联独立工作：取下一只灯泡后，另一条支路依然保持 230 V 全亮（60 W）';
        } else {
          statusText = '两只灯泡均已拧下，所有支路断开（0 W）';
        }
      } else {
        if (aIn && bIn) {
          tone = 'warn';
          statusText = '串联分压：两盏灯平分 230 V，每盏仅得 115 V，亮度暗淡（总功率 30 W）';
        } else {
          tone = 'warn';
          statusText = '串联断路：缺少任意一只灯泡都会切断整条路径，两盏灯同时熄灭！';
        }
      }

      return {
        voltageV: V_MAINS,
        currentA,
        powerW: Math.round(powerW),
        energized: powerW > 0,
        status: { tone, text: statusText },
        parts: [
          {
            id: 'power',
            name: '230 V 交流电源',
            role: '稳定提供 230 V 教学标称电源',
            status: '供电中',
            tone: 'ok',
            detail: '无论串联或并联，电源输出端维持 230 V / 50 Hz 标称电压。',
          },
          {
            id: 'bulbA',
            name: '灯泡 A (60 W)',
            role: isParallel ? '独立并联支路 1' : '串联支路第 1 级',
            status: !aIn ? '已拧下' : brightA >= 0.9 ? '全亮 (230 V)' : brightA > 0 ? '微亮 (115 V)' : '断路熄灭',
            tone: !aIn ? 'idle' : brightA >= 0.9 ? 'ok' : 'warn',
            detail: aIn ? `两端分压 ${vEach} V，教学模型功率约 ${isParallel ? 60 : brightA > 0 ? 15 : 0} W。` : '灯座空置，点击可装回。',
          },
          {
            id: 'bulbB',
            name: '灯泡 B (60 W)',
            role: isParallel ? '独立并联支路 2' : '串联支路第 2 级',
            status: !bIn ? '已拧下' : brightB >= 0.9 ? '全亮 (230 V)' : brightB > 0 ? '微亮 (115 V)' : '断路熄灭',
            tone: !bIn ? 'idle' : brightB >= 0.9 ? 'ok' : 'warn',
            detail: bIn ? `两端分压 ${vEach} V，教学模型功率约 ${isParallel ? 60 : brightB > 0 ? 15 : 0} W。` : '灯座空置，点击可装回。',
          },
        ],
        maths: [
          {
            title: isParallel ? '并联总电阻' : '串联总电阻',
            formula: isParallel ? 'R_total = R / n' : 'R_total = R₁ + R₂',
            substitution: isParallel
              ? aIn && bIn
                ? 'R_total = 882 Ω / 2'
                : aIn || bIn
                  ? 'R_total = 882 Ω'
                  : '开路 (∞)'
              : aIn && bIn
                ? 'R_total = 882 Ω + 882 Ω'
                : '开路 (∞)',
            result:
              powerW === 0
                ? '∞ Ω (无回路)'
                : isParallel
                  ? `${Math.round(rLamp / ((aIn ? 1 : 0) + (bIn ? 1 : 0)))} Ω`
                  : `${Math.round(2 * rLamp)} Ω`,
          },
          {
            title: '总电流与单灯压降',
            formula: 'I_total = V / R_total',
            substitution: isParallel
              ? `单灯压降 230 V，总电流 ${currentA.toFixed(2)} A`
              : `单灯压降 ${vEach} V，总电流 ${currentA.toFixed(2)} A`,
            result: `${Math.round(powerW)} W (${currentA.toFixed(2)} A)`,
          },
        ],
        goalsMet: [
          isParallel && aIn && bIn,
          isParallel && aIn !== bIn,
          !isParallel && (!aIn || !bIn),
        ],
        schematic: {
          archetype: 'dual-lamp',
          badge: isParallel ? '并联 (全压 230 V)' : '串联 (分压 115 V)',
          liveOn: true,
          neutralOn: true,
          flowActive: powerW > 0,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${Math.round(powerW)} W`,
          extra: { isParallel, aIn, bIn, brightA, brightB },
        },
        scene: {
          topology,
          bulbA: aIn,
          bulbB: bIn,
          brightA,
          brightB,
          flowA,
          flowB,
          flowTotal: isParallel ? (flowA + flowB) * 0.75 : flowA,
        },
      };
    },
  },

  /* 3. 给插头接线 */
  {
    index: 3,
    chapterId: 'ch1',
    slug: 'wire-a-plug',
    title: '给插头接线',
    subtitle: '三根导线、三个插脚与一枚保险管',
    lede: '拆开三脚插头透明上盖，识别棕色火线（L）、蓝色零线（N）和黄绿地线（E）各自的位置，并理解为什么火线插脚旁内置了一枚 13 A 保险管。',
    overview: {
      summary:
        '标准三脚插头的顶脚最长，是保护地线（E），插入插座时最先接通接地保护、拔出时最后断开。右侧接棕色火线（L）并串联保险管，左侧接蓝色零线（N）。若火零反接，虽然普通电器仍会运转，但内部开关与保险管会失效在零线侧，留下触电隐患。',
      howToInteract:
        '尝试装入/拔出内置保险管、接通或断开黄绿地线，并测试「火零反接」会带来怎样的安全警告。',
      keyPoints: [
        '记口诀：左零（蓝 N）、右火（棕 L）、上接地（黄绿 E）。',
        '保险管紧邻火线插脚，保护插头后端软线不因短路烧毁。',
        '地线插脚更长，确保金属外壳先接地、后通电。',
      ],
    },
    goals: [
      '装入火线侧保险管并正常接通 L/N 极性，点亮负载灯',
      '接好黄绿保护地线（E），消除外壳接地缺失告警',
      '模拟一次「火零反接」，观察安全极性诊断警告',
    ],
    controls: [
      { id: 'fuseInstalled', label: '内置 13 A 保险管', kind: 'toggle', offLabel: '拔出', onLabel: '装入', quick: true },
      { id: 'earthConnected', label: '黄绿保护地线 (E)', kind: 'toggle', offLabel: '未接', onLabel: '已接', quick: true },
      { id: 'swapped', label: '火零极性接线', kind: 'toggle', offLabel: '正常 (右火左零)', onLabel: '反接错误', tone: 'danger', quick: true },
    ],
    defaultControls: {
      fuseInstalled: true,
      earthConnected: false,
      swapped: false,
    },
    sceneType: 'wire-a-plug',
    simulate(controls) {
      const fuse = asBool(controls, 'fuseInstalled', true);
      const earth = asBool(controls, 'earthConnected');
      const swapped = asBool(controls, 'swapped');
      const powered = fuse;
      const powerW = powered ? 60 : 0;
      const currentA = powered ? powerW / V_MAINS : 0;

      let tone: 'idle' | 'ok' | 'warn' | 'danger' = 'idle';
      let text = '';
      if (!fuse) {
        tone = 'idle';
        text = '未装入保险管：火线路径在插头内部被切断，负载无法通电。';
      } else if (swapped) {
        tone = 'danger';
        text = '危险！火线与零线反接：虽然灯泡能亮，但保险管落在了零线侧，电器关断后仍带 230 V 高压！';
      } else if (!earth) {
        tone = 'warn';
        text = '基本通电正常，但黄绿地线（E）悬空：金属外壳电器将失去防触电接地保护。';
      } else {
        tone = 'ok';
        text = '标准接线完成：右火（带保险管）、左零、上接地，安全可靠供电。';
      }

      return {
        voltageV: V_MAINS,
        currentA,
        powerW,
        energized: powered,
        fault: swapped,
        status: { tone, text },
        parts: [
          {
            name: 'L 火线插脚 + 13 A 保险管',
            role: '右侧带电输入与过流保护',
            status: !fuse ? '缺少保险管' : swapped ? '极性反接!' : '正常保护',
            tone: !fuse ? 'idle' : swapped ? 'danger' : 'ok',
            detail: '棕色导线应接入 L 端，使保险管位于供电最前端。',
          },
          {
            name: 'N 零线插脚',
            role: '左侧蓝色回流端',
            status: swapped ? '误接了火线!' : '正常回流',
            tone: swapped ? 'danger' : 'ok',
            detail: '正常状态下零线电位接近大地（约 0 V）。',
          },
          {
            name: 'E 地线插脚（加长铜脚）',
            role: '先接后断的安全接地',
            status: earth ? '已可靠接地' : '悬空未接',
            tone: earth ? 'ok' : 'warn',
            detail: '正常时不流过工作电流，仅在漏电故障时提供低阻泄放通道。',
          },
        ],
        maths: [
          {
            title: '插头保险管额定承载功率',
            formula: 'P_max = V × I_fuse',
            substitution: 'P_max = 230 V × 13 A',
            result: '2990 W (约 3 kW)',
            note: '日常小家电可选用 3 A (690 W) 或 5 A 保险管提供更精细的软线保护。',
          },
        ],
        goalsMet: [fuse && !swapped, fuse && earth && !swapped, swapped],
        schematic: {
          archetype: 'plug-wire',
          badge: swapped ? '极性反接警告' : earth && fuse ? '标准三线安全' : '待完善接线',
          liveOn: fuse,
          neutralOn: fuse,
          earthOn: earth,
          flowActive: powered,
          fault: swapped,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { fuse, earth, swapped },
        },
        scene: {
          fuseInstalled: fuse,
          earthConnected: earth,
          swapped,
          brightness: powered ? 1 : 0,
          flowSpeed: powered ? 1 : 0,
        },
      };
    },
  },

  /* 4. 插线板带得动吗？ */
  {
    index: 4,
    chapterId: 'ch1',
    slug: 'lead-load',
    title: '插线板带得动吗？',
    subtitle: '所有大功率电器的电流都会汇聚到同一只插头',
    lede: '多孔插线板上的每个插孔都是并联关系，每多插一件大功率电器，总电流就会叠加在唯一的主电源线与 13 A 墙插上。试试同时开启水壶、暖风机与烤面包机。',
    overview: {
      summary:
        '插线板虽然提供多个插孔，但它们最终都通过同一根主电缆接入一个额定 13 A（约 2990 W）的墙壁插座。大功率电热器具（水壶、暖风机、烤箱）电流极大，同时开启会导致插线板主线急剧发热，甚至触发保护跳闸或引发火灾。',
      howToInteract:
        '依次点击开启 3D 实验台上的电水壶（2000 W）、暖风机（2200 W）与烤面包机（1000 W），观察总电流如何突破 13 A 红线。',
      keyPoints: [
        '并联支路的总电流等于各电器电流之和：I_total = I₁ + I₂ + I₃。',
        '导线发热量与电流的平方成正比（P_heat = I²R），电流翻倍，发热量变成 4 倍！',
        '电暖器、电水壶等大功率电器应直插墙插，避免共用普通插线板。',
      ],
    },
    goals: [
      '单独开启电水壶（2000 W），确认在 13 A 安全限值内运行',
      '同时开启电水壶与烤面包机（3000 W），感受临界满载预警',
      '再开启暖风机触发超载保护跳闸，观察主线过热危险',
    ],
    controls: [
      { id: 'kettle', label: '电水壶 (2000 W)', kind: 'toggle', offLabel: '关闭', onLabel: '开启', quick: true },
      { id: 'heater', label: '暖风机 (2200 W)', kind: 'toggle', offLabel: '关闭', onLabel: '开启', quick: true },
      { id: 'toaster', label: '烤面包机 (1000 W)', kind: 'toggle', offLabel: '关闭', onLabel: '开启', quick: true },
    ],
    defaultControls: {
      kettle: true,
      heater: false,
      toaster: false,
    },
    sceneType: 'lead-load',
    simulate(controls) {
      const k = asBool(controls, 'kettle', true);
      const h = asBool(controls, 'heater');
      const t = asBool(controls, 'toaster');
      const demandW = (k ? 2000 : 0) + (h ? 2200 : 0) + (t ? 1000 : 0);
      const demandA = demandW / V_MAINS;
      const tripped = demandA > 14.5;
      const overheat = Math.min(1, Math.max(0, (demandA - 9) / 6));
      const actualW = tripped ? 0 : demandW;
      const actualA = tripped ? 0 : demandA;

      let tone: 'idle' | 'ok' | 'warn' | 'danger' = 'idle';
      let text = '所有电器已关闭，插线板空载。';
      if (tripped) {
        tone = 'danger';
        text = `严重过载跳闸！请求总负荷 ${demandW} W (${demandA.toFixed(1)} A) 远超 13 A 上限，保护装置已切断电源！`;
      } else if (demandA >= 12.5) {
        tone = 'warn';
        text = `接近满载红线：总电流 ${demandA.toFixed(1)} A / 13 A，主线开始明显发热，切勿再接入大功率电器！`;
      } else if (demandW > 0) {
        tone = 'ok';
        text = `安全运行中：当前总功率 ${demandW} W，插头主线电流 ${demandA.toFixed(1)} A（限值 13 A）。`;
      }

      return {
        voltageV: V_MAINS,
        currentA: actualA,
        powerW: actualW,
        energized: actualW > 0,
        fault: tripped,
        extraPills: [
          {
            label: '负荷率',
            value: `${Math.round((demandA / 13) * 100)}%`,
            tone: tripped ? 'danger' : demandA >= 12.5 ? 'warn' : 'ok',
          },
        ],
        status: { tone, text },
        parts: [
          {
            name: '13 A 主插头与软线',
            role: '汇聚所有支路电流',
            status: tripped ? '过载跳闸' : demandA >= 12.5 ? '高温预警' : '温升正常',
            tone: tripped ? 'danger' : demandA >= 12.5 ? 'warn' : 'ok',
            detail: `承受总请求电流 ${demandA.toFixed(1)} A（焦耳发热相对基准 ${(demandA * demandA / 75).toFixed(1)}×）。`,
          },
          {
            name: '电水壶 / 暖风机 / 烤面包机',
            role: '并联发热负荷',
            status: `${(k ? 1 : 0) + (h ? 1 : 0) + (t ? 1 : 0)} 台开启`,
            tone: tripped ? 'danger' : 'ok',
            detail: `电水壶 8.7 A · 暖风机 9.6 A · 烤面包机 4.3 A。`,
          },
        ],
        maths: [
          {
            title: '插线板总电流叠加',
            formula: 'I_total = (P₁ + P₂ + P₃) / 230 V',
            substitution: `I_total = ${demandW} W / 230 V`,
            result: `${demandA.toFixed(2)} A (限值 13.0 A)`,
          },
          {
            title: '主线焦耳发热损耗 (设线阻 0.15 Ω)',
            formula: 'P_wire = I² × R_wire',
            substitution: `P_wire = ${demandA.toFixed(1)}² × 0.15 Ω`,
            result: `${(demandA * demandA * 0.15).toFixed(1)} W 发热`,
            note: '电流翻倍时导线发热量变为原来的 4 倍，这就是超载容易起火的物理根源。',
          },
        ],
        goalsMet: [k && !h && !t, k && t && !h, tripped],
        schematic: {
          archetype: 'extension-lead',
          badge: tripped ? '超载跳闸!' : `${demandA.toFixed(1)} A / 13 A`,
          liveOn: !tripped,
          neutralOn: !tripped,
          flowActive: actualW > 0,
          fault: tripped || demandA >= 12.5,
          tripped,
          voltageText: '230 V',
          currentText: `${actualA.toFixed(1)} A`,
          powerText: `${actualW} W`,
          extra: { k, h, t, demandA },
        },
        scene: {
          kettle: k,
          heater: h,
          toaster: t,
          tripped,
          overheat,
          flowSpeed: tripped ? 0 : Math.min(2.4, demandA / 6),
        },
      };
    },
  },
];
