import type { LessonDefinition } from '@/types/lesson';
import { V_MAINS, asBool, asNum, asStr } from './helpers';

export const CHAPTER_3_LESSONS: LessonDefinition[] = [
  /* 9. 配电箱内部结构 */
  {
    index: 9,
    chapterId: 'ch3',
    slug: 'board-tour',
    title: '配电箱内部结构',
    subtitle: '总开、漏保、铜汇流排与按线径匹配的分路空开',
    lede: '打开强电配电箱面板，逐一操作总隔离开关、总漏保（RCD）和照明/插座/厨房三路不同安培数的微型断路器（MCB）。',
    overview: {
      summary:
        '配电箱是家庭电网的大脑与盾牌：进户线先经过总隔离开关与漏电保护器，再通过铜质汇流排（Busbar）分配到各支路空开。照明回路线细（1.5 mm²）配 B6 空开，插座（2.5 mm²）配 B16，厨房大功率专线（4 mm²）配 B20，空开的额定电流核心是“保护墙内电线不过热”。',
      howToInteract:
        '直接在 3D 配电箱上点击各开关拨柄，理解总开关与分路开关的上下级控制关系。',
      keyPoints: [
        '空开的首要任务不是保护电器本身，而是防止墙内暗敷电线过热起火。',
        '导线截面积越大，允许通过的持续电流越高，匹配更大安培数的空开。',
        '所有支路零线汇总至零线排（N-Bar），地线汇总至接地排（PE-Bar）。',
      ],
    },
    goals: [
      '合上总开关、漏保与全部 3 条支路空开，观察全屋总电流',
      '单独关闭厨房 B20 专线，确认照明与普通插座不受影响',
      '拉下漏保开关，验证其下级所有支路同时失电',
    ],
    controls: [
      { id: 'mainSw', label: '总隔离开关 (63 A)', kind: 'toggle', offLabel: '分闸', onLabel: '合闸', quick: true },
      { id: 'rcdSw', label: '漏电保护器 (30 mA)', kind: 'toggle', offLabel: '分闸', onLabel: '合闸', quick: true },
      { id: 'lightMcb', label: '照明空开 B6 (60 W)', kind: 'toggle', offLabel: '分闸', onLabel: '合闸', quick: true },
      { id: 'socketMcb', label: '插座空开 B16 (800 W)', kind: 'toggle', offLabel: '分闸', onLabel: '合闸' },
      { id: 'kitchenMcb', label: '厨房空开 B20 (2400 W)', kind: 'toggle', offLabel: '分闸', onLabel: '合闸', quick: true },
    ],
    defaultControls: { mainSw: true, rcdSw: true, lightMcb: true, socketMcb: true, kitchenMcb: false },
    sceneType: 'board-tour',
    simulate(controls) {
      const mainSw = asBool(controls, 'mainSw', true);
      const rcdSw = asBool(controls, 'rcdSw', true);
      const l = asBool(controls, 'lightMcb', true);
      const s = asBool(controls, 'socketMcb', true);
      const k = asBool(controls, 'kitchenMcb');
      const busAlive = mainSw && rcdSw;
      const powerW = busAlive ? (l ? 60 : 0) + (s ? 800 : 0) + (k ? 2400 : 0) : 0;
      const currentA = powerW / V_MAINS;

      return {
        voltageV: busAlive ? V_MAINS : 0,
        currentA,
        powerW,
        energized: powerW > 0,
        status: {
          tone: !busAlive ? 'idle' : 'ok',
          text: !mainSw
            ? '总隔离开关已断开，整箱无电。'
            : !rcdSw
              ? '总漏保（RCD）已分闸，下级汇流排与全部分路断电。'
              : `汇流排正常带电：当前 ${powerW} W（总电流 ${currentA.toFixed(2)} A / 63 A）。`,
        },
        parts: [
          { name: '铜质汇流排 (Busbar)', role: '将火线分配至各分路空开', status: busAlive ? '230 V 带电' : '0 V', tone: busAlive ? 'ok' : 'idle', detail: '位于空开下端/上端，整齐分配火线。' },
          { name: '照明 B6 / 插座 B16 / 厨房 B20', role: '分级限流保护', status: `${(l ? 1 : 0) + (s ? 1 : 0) + (k ? 1 : 0)} / 3 合闸`, tone: busAlive ? 'ok' : 'idle', detail: '对应 1.5 mm² / 2.5 mm² / 4 mm² 铜芯导线。' },
        ],
        maths: [
          {
            title: '各支路负载电流与空开裕度',
            formula: 'I_kitchen = 2400 W / 230 V',
            substitution: `总电流 = ${powerW} W / 230 V`,
            result: `${currentA.toFixed(2)} A（厨房单路 ${k && busAlive ? '10.4 A / 20 A' : '0 A'}）`,
          },
        ],
        goalsMet: [busAlive && l && s && k, busAlive && l && s && !k, mainSw && !rcdSw],
        schematic: {
          archetype: 'consumer-unit',
          badge: busAlive ? `${powerW} W` : '总闸/漏保断开',
          liveOn: busAlive,
          neutralOn: busAlive,
          flowActive: powerW > 0,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(1)} A`,
          powerText: `${powerW} W`,
          extra: { mainSw, rcdSw, l, s, k },
        },
        scene: {
          mainSw,
          rcdSw,
          lightMcb: l,
          socketMcb: s,
          kitchenMcb: k,
          flowSpeed: powerW > 0 ? Math.min(2.0, 0.4 + currentA * 0.14) : 0,
        },
      };
    },
  },

  /* 10. 电路会出什么故障 */
  {
    index: 10,
    chapterId: 'ch3',
    slug: 'faults',
    title: '电路会出什么故障',
    subtitle: '三种典型电气故障与两道防线',
    lede: '家庭电路最常见的危险分为三类：过载（电流略超上限导致发热）、短路（火零直碰产生数百安巨流）与对地漏电（电流经外壳或人体入地）。切换故障场景，看清 MCB 与 RCD 如何分工防御。',
    overview: {
      summary:
        '没有单一保护器能包打天下：空气开关（MCB）负责防御过载与短路，保护线路不起火；漏电保护器（RCD）则对低至 30 mA 的微小漏电极其敏感，专门保护人身防触电。两者联手构成家庭用电双防线。',
      howToInteract:
        '切换「故障场景」观察正常、过载、短路与漏电时哪一道保护装置会动作跳闸，理解为何漏电时普通空开根本不会跳。',
      keyPoints: [
        '过载（例如 22 A > 16 A）：电线慢慢升温，空开热脱扣在数秒至数分钟内动作。',
        '短路（> 100 A）：火零直接短接，空开电磁脱扣毫秒级瞬间切断。',
        '漏电（30–50 mA）：远低于 16 A 空开阈值，空开毫无反应，必须靠 RCD 毫秒级救命。',
      ],
    },
    goals: [
      '模拟「过载故障」，观察空开 MCB 热脱扣保护',
      '模拟「火零短路」，观察空开 MCB 电磁瞬断',
      '模拟「对地漏电 (45 mA)」，观察漏保 RCD 动作而空开未动作',
    ],
    controls: [
      {
        id: 'faultMode',
        label: '注入故障场景',
        kind: 'segmented',
        options: [
          { value: 'normal', label: '正常运行' },
          { value: 'overload', label: '过载 (24 A)' },
          { value: 'short', label: '短路 (400 A)' },
          { value: 'leakage', label: '漏电 (45 mA)' },
        ],
        quick: true,
      },
    ],
    defaultControls: { faultMode: 'normal' },
    sceneType: 'faults',
    simulate(controls) {
      const mode = asStr(controls, 'faultMode', 'normal');
      const mcbTripped = mode === 'overload' || mode === 'short';
      const rcdTripped = mode === 'leakage';
      const currentA = mode === 'normal' ? 5.2 : 0;
      const powerW = mode === 'normal' ? 1200 : 0;

      const messages: Record<string, { tone: 'ok' | 'warn' | 'danger'; text: string }> = {
        normal: { tone: 'ok', text: '正常运行：5.2 A 电流从火线进、零线出，完全平衡且未超 16 A 限值。' },
        overload: { tone: 'warn', text: '过载保护动作：24 A 持续超载使 MCB 热双金属片弯曲跳闸，防止电线熔化起火！' },
        short: { tone: 'danger', text: '短路瞬断动作：火零直接相碰瞬间涌出 ~400 A 巨流，MCB 电磁线圈 10 ms 内切断！' },
        leakage: { tone: 'danger', text: '漏电救命动作：45 mA 电流经接地/人体泄漏，远不足触发 16 A 空开，由 30 mA RCD 瞬间跳闸！' },
      };

      return {
        voltageV: mcbTripped || rcdTripped ? 0 : V_MAINS,
        currentA,
        powerW,
        energized: mode === 'normal',
        fault: mode !== 'normal',
        status: messages[mode] ?? messages.normal,
        parts: [
          {
            name: '空气开关 MCB (B16)',
            role: '第一道防线：防过载与短路',
            status: mcbTripped ? '已跳闸切断' : '保持合闸',
            tone: mcbTripped ? 'danger' : 'ok',
            detail: mode === 'leakage' ? '45 mA 远小于 16 A，空开感知不到微小漏电。' : '监测回路电流幅值。',
          },
          {
            name: '漏电保护器 RCD (30 mA)',
            role: '第二道防线：防人体触电漏电',
            status: rcdTripped ? '已跳闸切断' : '保持合闸',
            tone: rcdTripped ? 'danger' : 'ok',
            detail: mode === 'overload' || mode === 'short' ? '火线与零线电流仍然相等，RCD 不会因纯过载/短路跳闸。' : '监测火零电流差值。',
          },
        ],
        maths: [
          {
            title: '三类故障电流数量级对比',
            formula: 'I_leak (0.03 A) ≪ I_overload (24 A) ≪ I_short (400 A)',
            substitution:
              mode === 'short'
                ? '短路阻抗 ≈ 0.58 Ω → 230 / 0.58 ≈ 400 A'
                : mode === 'leakage'
                  ? 'ΔI = |I_L - I_N| = 45 mA ≥ 30 mA'
                  : mode === 'overload'
                    ? 'I = 24 A > 16 A (1.5 倍过载)'
                    : 'I_L = I_N = 5.22 A',
            result: mcbTripped ? 'MCB 脱扣保护' : rcdTripped ? 'RCD 脱扣保护' : '安全供电',
          },
        ],
        goalsMet: [mode === 'overload', mode === 'short', mode === 'leakage'],
        schematic: {
          archetype: 'fault-types',
          badge: mcbTripped ? 'MCB 跳闸' : rcdTripped ? 'RCD 跳闸' : '双防线守护中',
          liveOn: mode === 'normal',
          neutralOn: mode === 'normal',
          earthOn: true,
          flowActive: mode === 'normal',
          fault: mode !== 'normal',
          tripped: mcbTripped || rcdTripped,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(1)} A`,
          powerText: `${powerW} W`,
          extra: { mode, mcbTripped, rcdTripped },
        },
        scene: {
          faultMode: mode,
          mcbTripped,
          rcdTripped,
          flowSpeed: mode === 'normal' ? 0.85 : 0,
        },
      };
    },
  },

  /* 11. 保险丝的原理 */
  {
    index: 11,
    chapterId: 'ch3',
    slug: 'fuse',
    title: '保险丝的原理',
    subtitle: '一段刻意设计的细金属丝，用自我熔断换取线路安全',
    lede: '拖动电流负载滑块，观察 10 A 透明玻璃管保险丝内的细金属丝如何在过流时发红积热，最终在墙内电线受损前主动熔断。',
    overview: {
      summary:
        '保险丝（熔断器）是一段截面积极小、熔点较低的金属丝。正常工作电流下热量迅速散失；一旦超载或短路，细丝产热速率 $I^2R$ 超过散热速度，温度急剧飙升至熔点并物理断开电路。熔断后必须查明故障并更换同规格新保险丝，严禁用铜丝替代。',
      howToInteract:
        '缓慢增大「负载电流」至 10 A 以上观察细丝发红积热直至熔断，再点击「更换新保险丝」重新实验。',
      keyPoints: [
        '熔断是非可逆的一次性物理保护，简单可靠、几乎不会卡死失灵。',
        '电流越大，熔断时间呈平方反比急剧缩短（反时限特性）。',
        '严禁用粗铜丝代替保险丝，否则最薄弱点会转移到墙内电线引发火灾。',
      ],
    },
    goals: [
      '在 8 A 以内运行，确认 10 A 保险丝热平衡且不会熔断',
      '将电流提高到 14 A 以上，观察熔丝发红升温并最终物理熔断',
      '降回安全电流并更换一枚新的保险丝恢复供电',
    ],
    controls: [
      { id: 'loadAmps', label: '回路负载电流', kind: 'slider', min: 0, max: 24, step: 1, unit: 'A', quick: true },
      { id: 'replaceFuse', label: '保险丝维护', kind: 'action', buttonLabel: '更换新保险丝 (10 A)', tone: 'primary', quick: true },
    ],
    defaultControls: { loadAmps: 6 },
    initialRuntime: () => ({ heat: 0, blown: false, everBlown: false }),
    onAction(actionId, _controls, runtime) {
      if (actionId === 'replaceFuse') {
        runtime.blown = false;
        runtime.heat = 0;
      }
    },
    sceneType: 'fuse',
    simulate(controls, runtime, dt) {
      const targetA = asNum(controls, 'loadAmps', 6);
      let heat = asNum(runtime, 'heat', 0);
      let blown = asBool(runtime, 'blown', false);

      if (!blown) {
        if (targetA > 10) {
          const rate = Math.pow((targetA - 9.5) / 5.5, 2) * 0.55;
          heat = Math.min(1, heat + dt * rate);
          if (heat >= 1) {
            blown = true;
            runtime.everBlown = true;
          }
        } else {
          const eq = (targetA / 12) * 0.28;
          heat += (eq - heat) * Math.min(1, dt * 3);
        }
      } else {
        heat = Math.max(0, heat - dt * 0.6);
      }
      runtime.heat = heat;
      runtime.blown = blown;

      const actualA = blown ? 0 : targetA;
      const powerW = Math.round(actualA * V_MAINS);

      return {
        voltageV: V_MAINS,
        currentA: actualA,
        powerW,
        energized: !blown && actualA > 0,
        fault: blown,
        extraPills: [
          {
            label: '熔丝温升',
            value: blown ? '已熔断' : `${Math.round(heat * 100)}%`,
            tone: blown ? 'danger' : heat > 0.45 ? 'warn' : 'ok',
          },
        ],
        status: {
          tone: blown ? 'danger' : targetA > 10 ? 'warn' : actualA > 0 ? 'ok' : 'idle',
          text: blown
            ? '啪！细金属丝已达到熔点断开，成功切断危险电流！请降低负载后更换新保险丝。'
            : targetA > 10
              ? `过载积热中 (${targetA} A > 10 A)：熔丝正在发红升温（${Math.round(heat * 100)}%），即将熔断！`
              : `10 A 保险丝安全工作：当前 ${actualA} A 产热小于散热，细丝保持完好。`,
        },
        parts: [
          {
            name: '10 A 玻璃管保险丝',
            role: '牺牲式热熔保护元件',
            status: blown ? '已熔断 (开路)' : heat > 0.4 ? '炽热预警!' : '完好导通',
            tone: blown ? 'danger' : heat > 0.4 ? 'warn' : 'ok',
            detail: '内部细丝是全回路最先到达熔点的“受控弱点”。',
          },
        ],
        maths: [
          {
            title: '熔丝焦耳产热速率 (设丝阻 0.08 Ω)',
            formula: 'P_fuse = I² × R_fuse',
            substitution: `P_fuse = ${actualA}² × 0.08 Ω`,
            result: `${(actualA * actualA * 0.08).toFixed(2)} W`,
            note: '电流从 6 A 翻倍到 12 A 时，产热暴增 4 倍（2.88 W → 11.52 W）。',
          },
        ],
        goalsMet: [!blown && targetA >= 4 && targetA <= 8, blown, asBool(runtime, 'everBlown') && !blown && targetA <= 10 && targetA > 0],
        schematic: {
          archetype: 'fuse-link',
          badge: blown ? '已熔断' : `${actualA} A / 10 A`,
          liveOn: !blown,
          neutralOn: !blown,
          flowActive: !blown && actualA > 0,
          fault: blown || targetA > 10,
          tripped: blown,
          voltageText: '230 V',
          currentText: `${actualA.toFixed(1)} A`,
          powerText: `${powerW} W`,
          extra: { heat, blown },
        },
        scene: {
          heat,
          blown,
          brightness: blown ? 0 : Math.min(1.2, actualA / 8),
          flowSpeed: blown ? 0 : actualA / 6,
        },
      };
    },
  },

  /* 12. 空气开关如何跳闸 */
  {
    index: 12,
    chapterId: 'ch3',
    slug: 'trip-switch',
    title: '空气开关如何跳闸',
    subtitle: '热双金属片管过载，电磁脱扣线圈管短路',
    lede: '透视一枚 B16 空气开关（MCB）的内部结构：左侧双金属片负责在轻微过载时慢慢弯曲脱扣，右侧电磁铁线圈负责在短路巨流时毫秒级瞬间撞开脱扣机构。',
    overview: {
      summary:
        '空气开关无需更换耗材，跳闸后排除故障即可重新合闸。它结合了两种互补物理机制：1）热脱扣（双金属片），允许电器启动瞬间的短暂冲击电流，仅在持续过载时脱扣；2）磁脱扣（螺线管电磁铁），遇到 3–5 倍额定电流以上的短路瞬间吸动撞针跳闸。',
      howToInteract:
        '将电流滑块推至 22 A 观察左侧双金属片缓慢发红弯曲直至跳闸；复位后再点击「注入瞬间短路」体验右侧电磁铁毫秒级跳闸。',
      keyPoints: [
        '热脱扣具有延时特性，避免电机/压缩机启动冲击误跳闸。',
        '磁脱扣响应时间小于 10 毫秒，在短路电弧酿成火灾前迅速灭弧。',
        '“B16” 表示额定 16 A、B 型曲线（3–5 倍额定电流即 48–80 A 触发磁脱扣）。',
      ],
    },
    goals: [
      '将负载调至 20–30 A，观察热双金属片弯曲引发过载跳闸',
      '合闸复位后，点击「注入瞬间短路」触发电磁脱扣跳闸',
      '将负载降回 16 A 以内并成功合闸复位恢复正常供电',
    ],
    controls: [
      { id: 'loadAmps', label: '支路电流负荷', kind: 'slider', min: 0, max: 32, step: 1, unit: 'A', quick: true },
      { id: 'shortBurst', label: '短路测试', kind: 'action', buttonLabel: '注入瞬间短路 (120 A)', tone: 'danger', quick: true },
      { id: 'resetMcb', label: '空开拨柄', kind: 'action', buttonLabel: '合闸复位', tone: 'primary', quick: true },
    ],
    defaultControls: { loadAmps: 10 },
    initialRuntime: () => ({ tripped: false, heat: 0, tripReason: '', hadThermal: false, hadMagnetic: false }),
    onAction(actionId, _controls, runtime) {
      if (actionId === 'shortBurst') {
        runtime.tripped = true;
        runtime.tripReason = 'magnetic';
        runtime.hadMagnetic = true;
      } else if (actionId === 'resetMcb') {
        runtime.tripped = false;
        runtime.heat = 0;
        runtime.tripReason = '';
      }
    },
    sceneType: 'trip-switch',
    simulate(controls, runtime, dt) {
      const targetA = asNum(controls, 'loadAmps', 10);
      let tripped = asBool(runtime, 'tripped', false);
      let heat = asNum(runtime, 'heat', 0);

      if (!tripped) {
        if (targetA > 16) {
          const speed = Math.pow((targetA - 15) / 7, 1.8) * 0.45;
          heat = Math.min(1, heat + dt * speed);
          if (heat >= 1) {
            tripped = true;
            runtime.tripReason = 'thermal';
            runtime.hadThermal = true;
          }
        } else {
          heat = Math.max(0, heat - dt * 0.45);
        }
      } else {
        heat = Math.max(0, heat - dt * 0.3);
      }
      runtime.tripped = tripped;
      runtime.heat = heat;

      const reason = asStr(runtime, 'tripReason');
      const actualA = tripped ? 0 : targetA;
      const powerW = Math.round(actualA * V_MAINS);

      return {
        voltageV: tripped ? 0 : V_MAINS,
        currentA: actualA,
        powerW,
        energized: !tripped && actualA > 0,
        fault: tripped,
        extraPills: [
          {
            label: '脱扣态',
            value: tripped ? (reason === 'magnetic' ? '磁脱扣' : '热脱扣') : '合闸中',
            tone: tripped ? 'danger' : 'ok',
          },
        ],
        status: {
          tone: tripped ? 'danger' : targetA > 16 ? 'warn' : 'ok',
          text: tripped
            ? reason === 'magnetic'
              ? '电磁瞬时脱扣！短路电流（120 A > 80 A）瞬间吸动螺线管撞针拉断触点！'
              : '热双金属片脱扣！持续过载使双金属片受热弯曲顶开脱扣锁扣！'
            : targetA > 16
              ? `过载积热 (${targetA} A > 16 A)：双金属片正在弯曲 (${Math.round(heat * 100)}%)...`
              : `B16 空气开关稳定运行：当前 ${actualA} A ≤ 16 A 额定电流。`,
        },
        parts: [
          {
            name: '热脱扣双金属片',
            role: '反时限过载保护',
            status: reason === 'thermal' ? '已触发脱扣' : heat > 0.15 ? `受热弯曲 ${Math.round(heat * 100)}%` : '平直常温',
            tone: reason === 'thermal' ? 'danger' : heat > 0.15 ? 'warn' : 'ok',
            detail: '由两种热膨胀系数不同的金属压合，发热时向膨胀小的一侧弯曲。',
          },
          {
            name: '电磁脱扣螺线管',
            role: '毫秒级短路瞬断',
            status: reason === 'magnetic' ? '瞬时动作!' : '待命 (< 48 A)',
            tone: reason === 'magnetic' ? 'danger' : 'ok',
            detail: 'B16 型在 48–80 A 以上立刻产生强磁场撞开机械锁扣。',
          },
        ],
        maths: [
          {
            title: 'B16 空开双门槛判据',
            formula: '热脱扣 > 1.13×I_n | 磁脱扣 = (3~5)×I_n',
            substitution: `I_n = 16 A → 热 > 18 A 慢断，磁 > 48~80 A 瞬断`,
            result: tripped ? `已跳闸 (${reason === 'magnetic' ? '磁脱扣' : '热脱扣'})` : `当前 ${actualA} A`,
          },
        ],
        goalsMet: [
          asBool(runtime, 'hadThermal'),
          asBool(runtime, 'hadMagnetic'),
          (asBool(runtime, 'hadThermal') || asBool(runtime, 'hadMagnetic')) && !tripped && targetA <= 16 && targetA > 0,
        ],
        schematic: {
          archetype: 'mcb-breaker',
          badge: tripped ? (reason === 'magnetic' ? '磁脱扣' : '热脱扣') : 'B16 合闸',
          liveOn: !tripped,
          neutralOn: !tripped,
          flowActive: !tripped && actualA > 0,
          fault: tripped || targetA > 16,
          tripped,
          voltageText: '230 V',
          currentText: `${actualA} A`,
          powerText: `${powerW} W`,
          extra: { heat, reason },
        },
        scene: {
          tripped,
          heat,
          magneticPulse: reason === 'magnetic',
          flowSpeed: tripped ? 0 : actualA / 10,
        },
      };
    },
  },

  /* 13. 漏电保护器 (RCD) */
  {
    index: 13,
    chapterId: 'ch3',
    slug: 'rcd',
    title: '漏电保护器（RCD）',
    subtitle: '用磁环精密称量火线流出与零线回流的每一毫安',
    lede: '正常用电时，火线流出的电流与零线流回的电流大小完全相等，在环形铁芯内磁场相互抵消。一旦有 ≥ 30 mA 的电流经人体或地线逃逸，磁环立刻感应出不平衡信号，在 30 毫秒内切断电源救命。',
    overview: {
      summary:
        '漏电保护器（剩余电流动作断路器）内部有一个零序电流互感器磁环：火线和零线反方向同时穿过磁环。正常情况下 $I_L - I_N = 0$，合成磁通为零；当发生漏电时 $I_L > I_N$，剩余电流超过 30 mA 便立即脱扣。面板上的「T」测试按钮通过内置小电阻故意绕过磁环制造 > 30 mA 差值，建议每月按一次检验机构是否灵光。',
      howToInteract:
        '滑动「对地漏电电流」从 0 mA 增至 30 mA 以上观察磁环发光与跳闸；也可直接点击 3D 模型上的黄色「T」测试按钮或合闸拨柄。',
      keyPoints: [
        '30 mA 是人体发生心室颤动的安全保护临界值。',
        'RCD 只关心“去和回是否相等”，不关心总电流本身有多大（故须与空开配合使用）。',
        '每月按一次「T」测试按钮可验证漏保脱扣弹簧没有生锈卡滞。',
      ],
    },
    goals: [
      '调节漏电至 10–20 mA，观察磁环检测到差值但尚未触发 30 mA 跳闸',
      '将漏电增至 ≥ 30 mA，触发 RCD 剩余电流保护跳闸',
      '消除漏电复位后，按下测试按钮「T」完成定期自检',
    ],
    controls: [
      { id: 'leakMa', label: '对地漏电电流 (ΔI)', kind: 'slider', min: 0, max: 60, step: 5, unit: 'mA', quick: true },
      { id: 'pressTest', label: '月度自检', kind: 'action', buttonLabel: '按下测试按钮 T', tone: 'danger', quick: true },
      { id: 'resetRcd', label: '漏保拨柄', kind: 'action', buttonLabel: '合闸复位', tone: 'primary', quick: true },
    ],
    defaultControls: { leakMa: 0 },
    initialRuntime: () => ({ tripped: false, testedBtn: false, trippedByLeak: false }),
    onAction(actionId, controls, runtime) {
      if (actionId === 'pressTest') {
        runtime.tripped = true;
        runtime.testedBtn = true;
      } else if (actionId === 'resetRcd') {
        if (asNum(controls, 'leakMa', 0) < 30) {
          runtime.tripped = false;
        }
      }
    },
    sceneType: 'rcd',
    simulate(controls, runtime) {
      const leakMa = asNum(controls, 'leakMa', 0);
      let tripped = asBool(runtime, 'tripped', false);
      if (leakMa >= 30 && !tripped) {
        tripped = true;
        runtime.trippedByLeak = true;
      }
      runtime.tripped = tripped;

      const loadA = 1800 / V_MAINS; // 7.83 A
      const iLive = tripped ? 0 : loadA;
      const iNeutral = tripped ? 0 : Math.max(0, loadA - leakMa / 1000);
      const powerW = tripped ? 0 : 1800;

      return {
        voltageV: tripped ? 0 : V_MAINS,
        currentA: iLive,
        powerW,
        energized: !tripped,
        fault: tripped || leakMa >= 15,
        extraPills: [
          {
            label: '差流 ΔI',
            value: `${leakMa} mA`,
            tone: tripped || leakMa >= 30 ? 'danger' : leakMa > 0 ? 'warn' : 'ok',
          },
        ],
        status: {
          tone: tripped ? 'danger' : leakMa > 0 ? 'warn' : 'ok',
          text: tripped
            ? leakMa >= 30
              ? `RCD 已跳闸！检测到 ${leakMa} mA ≥ 30 mA 剩余漏电，30 毫秒内切断电源！（请先消除漏电再复位）`
              : '自检成功！按下测试按钮 T 模拟内部漏电回路，RCD 机构动作灵敏！点击「合闸复位」恢复。'
            : leakMa > 0
              ? `注意：磁环检测到 ${leakMa} mA 微小漏电（火线 ${iLive.toFixed(3)} A ≠ 零线 ${iNeutral.toFixed(3)} A），逼近 30 mA 跳闸线！`
              : `磁通平衡：火线流出 ${iLive.toFixed(2)} A = 零线回流 ${iNeutral.toFixed(2)} A，剩余电流 0 mA。`,
        },
        parts: [
          {
            name: '零序电流互感器磁环',
            role: '精密对比 I_L 与 I_N',
            status: tripped ? '已触发脱扣' : leakMa > 0 ? `不平衡 ${leakMa} mA` : '完全抵消 (0 mA)',
            tone: tripped ? 'danger' : leakMa > 0 ? 'warn' : 'ok',
            detail: '绕在磁环上的检测线圈将极微小的电流差转化为脱扣脉冲。',
          },
          {
            name: '月度测试按钮 T',
            role: '内部旁路测试电阻',
            status: asBool(runtime, 'testedBtn') ? '已完成自检' : '待测试',
            tone: asBool(runtime, 'testedBtn') ? 'ok' : 'idle',
            detail: '按下时经约 4.7 kΩ 电阻产生 ~49 mA 人工差流检验脱扣器。',
          },
        ],
        maths: [
          {
            title: '剩余电流（差流）方程',
            formula: 'ΔI = |I_L − I_N|',
            substitution: `ΔI = |${iLive.toFixed(3)} A − ${iNeutral.toFixed(3)} A|`,
            result: tripped ? '已切断 (触发阈值 ≥ 30 mA)' : `${leakMa} mA`,
          },
        ],
        goalsMet: [
          !tripped && leakMa >= 10 && leakMa < 30,
          asBool(runtime, 'trippedByLeak'),
          asBool(runtime, 'testedBtn'),
        ],
        schematic: {
          archetype: 'rcd-core',
          badge: tripped ? 'RCD 已跳闸' : `ΔI = ${leakMa} mA`,
          liveOn: !tripped,
          neutralOn: !tripped,
          earthOn: true,
          flowActive: !tripped,
          fault: tripped || leakMa >= 15,
          tripped,
          voltageText: '230 V',
          currentText: `${iLive.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { leakMa, tripped },
        },
        scene: {
          tripped,
          leakMa,
          flowL: tripped ? 0 : 1.1,
          flowN: tripped ? 0 : 1.1 * (1 - leakMa / 200),
        },
      };
    },
  },

  /* 14. 保护接地 */
  {
    index: 14,
    chapterId: 'ch3',
    slug: 'earthing',
    title: '保护接地',
    subtitle: '为金属外壳故障铺设一条极低电阻的逃生通道',
    lede: '如果洗衣机内部的火线绝缘破损碰到金属外壳会发生什么？对比「有接地线」与「没接地线」两种情况，看清保护地线如何与空气开关配合瞬间排除触电隐患。',
    overview: {
      summary:
        '很多人以为地线只是把电“导进泥土里”。实际上，接地线最重要的作用是为碰壳火线提供一条极低阻抗（< 1 Ω）的回流通道，故意制造瞬间超大故障电流，从而迫使上游空气开关或保险丝在毫秒内跳闸断电！没有地线时，金属外壳会静静地带着 230 V 高压等待人去触摸。',
      howToInteract:
        '先关闭保护地线再注入「火线碰壳故障」，观察外壳危险带电却不跳闸；再接上保护地线观察空开如何毫秒级自动跳闸保护。',
      keyPoints: [
        '没有接地时，火线碰外壳不会跳空开，人一摸外壳立刻触电！',
        '接上低阻保护地线后，碰壳即形成短路大电流，立刻顶跳空开并把外壳电位钳制在安全区。',
        'I 类金属外壳电器（洗衣机、微波炉、电热水器）必须使用三脚接地插座。',
      ],
    },
    goals: [
      '断开保护地线并触发「火线碰壳」，观察外壳危险带 230 V 且空开不跳',
      '接通黄绿保护地线，观察故障电流经地线瞬间触发空开跳闸切断危险',
      '排除碰壳故障并合闸恢复洗衣机安全运行',
    ],
    controls: [
      { id: 'earthConnected', label: '黄绿保护地线 (PE)', kind: 'toggle', offLabel: '断开', onLabel: '已接地', quick: true },
      { id: 'chassisFault', label: '火线绝缘破损碰金属壳', kind: 'toggle', offLabel: '绝缘完好', onLabel: '发生碰壳故障', tone: 'danger', quick: true },
      { id: 'reset', label: '空开操作', kind: 'action', buttonLabel: '合闸复位', tone: 'primary', quick: true },
    ],
    defaultControls: { earthConnected: false, chassisFault: false },
    initialRuntime: () => ({ tripped: false, sawUnprotectedFault: false, sawProtectedTrip: false }),
    onAction(actionId, controls, runtime) {
      if (actionId === 'reset' && !(asBool(controls, 'chassisFault') && asBool(controls, 'earthConnected'))) {
        runtime.tripped = false;
      }
    },
    sceneType: 'earthing',
    simulate(controls, runtime) {
      const earthed = asBool(controls, 'earthConnected');
      const fault = asBool(controls, 'chassisFault');
      let tripped = asBool(runtime, 'tripped', false);

      if (fault && earthed) {
        tripped = true;
        runtime.sawProtectedTrip = true;
      } else if (fault && !earthed && !tripped) {
        runtime.sawUnprotectedFault = true;
      }
      runtime.tripped = tripped;

      const touchVoltage = !tripped && fault && !earthed ? 230 : 0;
      const currentA = tripped ? 0 : 1500 / V_MAINS;
      const powerW = tripped ? 0 : 1500;

      let tone: 'ok' | 'warn' | 'danger' = 'ok';
      let text = '绝缘良好，洗衣机正常运行。';
      if (tripped) {
        tone = 'ok';
        text = '接地保护立功！碰壳瞬间经低阻地线产生 > 200 A 故障电流，空开毫秒级自动跳闸，外壳电位归零！';
      } else if (fault && !earthed) {
        tone = 'danger';
        text = '极度危险！洗衣机金属外壳已带 230 V 高压，但因为缺少地线空开没有跳闸，触碰外壳即刻致命！';
      } else if (!earthed) {
        tone = 'warn';
        text = '当前虽未发生故障，但缺少保护地线，一旦内部线皮磨损将毫无防护！';
      }

      return {
        voltageV: tripped ? 0 : V_MAINS,
        currentA,
        powerW,
        energized: !tripped,
        fault: touchVoltage > 0,
        extraPills: [
          {
            label: '外壳对地电压',
            value: `${touchVoltage} V`,
            tone: touchVoltage > 0 ? 'danger' : 'ok',
          },
        ],
        status: { tone, text },
        parts: [
          {
            name: '洗衣机金属外壳',
            role: '人手可直接接触部位',
            status: touchVoltage > 0 ? '致命带电 230 V!' : '安全 0 V',
            tone: touchVoltage > 0 ? 'danger' : 'ok',
            detail: touchVoltage > 0 ? '悬空金属壳与火线直连！' : '电位被钳位在安全地电位或已断电。',
          },
          {
            name: '铜接地棒与 PE 干线',
            role: '低阻抗故障回流通道 (< 1 Ω)',
            status: earthed ? '已可靠接地' : '缺失!',
            tone: earthed ? 'ok' : 'danger',
            detail: '迫使上游保护装置在碰壳瞬间立刻跳闸。',
          },
        ],
        maths: [
          {
            title: '接地故障环路电流 (设环路阻抗 1.1 Ω)',
            formula: 'I_fault = V / Z_loop',
            substitution: earthed && fault ? 'I_fault = 230 V / 1.1 Ω' : '未形成接地短路回路',
            result: earthed && fault ? '209 A → 瞬间触发空开磁脱扣!' : `外壳触碰电压 ${touchVoltage} V`,
          },
        ],
        goalsMet: [
          asBool(runtime, 'sawUnprotectedFault'),
          asBool(runtime, 'sawProtectedTrip'),
          asBool(runtime, 'sawProtectedTrip') && !fault && earthed && !tripped,
        ],
        schematic: {
          archetype: 'earthing-fault',
          badge: tripped ? '接地触发跳闸' : touchVoltage > 0 ? '外壳带电 230 V!' : '安全接地',
          liveOn: !tripped,
          neutralOn: !tripped,
          earthOn: earthed,
          flowActive: !tripped,
          fault: touchVoltage > 0,
          tripped,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(1)} A`,
          powerText: `${powerW} W`,
          extra: { earthed, fault, tripped },
        },
        scene: {
          earthConnected: earthed,
          chassisFault: fault,
          tripped,
          flowSpeed: tripped ? 0 : 1.0,
        },
      };
    },
  },

  /* 15. 为什么老是跳闸？ */
  {
    index: 15,
    chapterId: 'ch3',
    slug: 'trip-hunt',
    title: '为什么老是跳闸？',
    subtitle: '像专业电工一样用排除法定位故障支路',
    lede: '家里总漏保一推上去就立刻跳下来，全屋漆黑！不要盲目反复硬推总闸，请按照电工标准流程：先拉下全部分路空开，合上总漏保，再逐路试合找出隐藏漏电的“元凶”支路。',
    overview: {
      summary:
        '面对不明原因的总漏保跳闸，标准“二分/逐路隔离法”步骤为：1）关断所有分路空开；2）重新推上总漏保（若此时能合住，说明故障在某条分路）；3）逐一推上每条分路空开，推到哪一路导致总漏保瞬间跳闸，哪一路就是故障支路！随后保持故障支路断开，其余房间即可先恢复正常供电。',
      howToInteract:
        '点击 3D 配电箱上的分路空开先全部拉闸，推上总漏保，再依次试合照明、客厅、厨房、浴室 4 条支路找出漏电元凶。',
      keyPoints: [
        '切忌故障未隔离时反复强行合闸，以免加剧绝缘击穿。',
        '找到故障支路后将其保持分闸，其余正常支路可立刻恢复供电。',
        '在故障支路上继续拔掉全部插头，即可进一步区分是“电器漏电”还是“墙内暗线漏电”。',
      ],
    },
    goals: [
      '拉下全部分路空开，并成功合上总漏保（RCD）',
      '逐路试合各支路，触发一次故障支路（厨房）导致总漏保跳闸，锁定元凶',
      '保持厨房支路断开，同时为其余 3 条健康支路稳定恢复供电',
    ],
    controls: [
      { id: 'c1', label: '支路 1：照明 (B6)', kind: 'toggle', offLabel: '分闸', onLabel: '合闸', quick: true },
      { id: 'c2', label: '支路 2：客厅插座 (B16)', kind: 'toggle', offLabel: '分闸', onLabel: '合闸', quick: true },
      { id: 'c3', label: '支路 3：厨房插座 (B16)', kind: 'toggle', offLabel: '分闸', onLabel: '合闸', quick: true },
      { id: 'c4', label: '支路 4：浴室暖风 (B20)', kind: 'toggle', offLabel: '分闸', onLabel: '合闸', quick: true },
      { id: 'tryResetRcd', label: '总漏保操作', kind: 'action', buttonLabel: '推上总漏保 (RCD)', tone: 'primary', quick: true },
    ],
    defaultControls: { c1: true, c2: true, c3: true, c4: true },
    initialRuntime: () => ({ rcdOn: false, foundFault: false, resetAllOff: false }),
    onAction(actionId, controls, runtime) {
      if (actionId === 'tryResetRcd') {
        const c3On = asBool(controls, 'c3');
        if (c3On) {
          runtime.rcdOn = false;
          runtime.foundFault = true;
        } else {
          runtime.rcdOn = true;
          if (!asBool(controls, 'c1') && !asBool(controls, 'c2') && !asBool(controls, 'c4')) {
            runtime.resetAllOff = true;
          }
        }
      }
    },
    sceneType: 'trip-hunt',
    simulate(controls, runtime) {
      const c1 = asBool(controls, 'c1');
      const c2 = asBool(controls, 'c2');
      const c3 = asBool(controls, 'c3');
      const c4 = asBool(controls, 'c4');
      let rcdOn = asBool(runtime, 'rcdOn', false);

      // Fault is hidden in c3 (Kitchen kettle earth leakage)
      if (rcdOn && c3) {
        rcdOn = false;
        runtime.rcdOn = false;
        runtime.foundFault = true;
      }

      if (rcdOn && !c1 && !c2 && !c3 && !c4) {
        runtime.resetAllOff = true;
      }

      const powerW = rcdOn ? (c1 ? 60 : 0) + (c2 ? 400 : 0) + (c4 ? 1500 : 0) : 0;
      const currentA = powerW / V_MAINS;
      const solved = rcdOn && c1 && c2 && !c3 && c4;

      return {
        voltageV: rcdOn ? V_MAINS : 0,
        currentA,
        powerW,
        energized: rcdOn && powerW > 0,
        fault: !rcdOn && c3,
        status: {
          tone: solved ? 'ok' : rcdOn ? 'ok' : 'danger',
          text: solved
            ? '排障成功！已隔离漏电的「厨房插座支路」，照明、客厅与浴室全部恢复正常供电！'
            : rcdOn
              ? '总漏保已合住！请逐个合上分路空开测试，看看推到哪一路会瞬间跳闸。'
              : c3
                ? '总漏保无法合闸（或刚推即跳）！提示：先将 4 条分路全部拉闸，再推总漏保。'
                : '故障支路已断开，现在点击「推上总漏保 (RCD)」即可恢复主电源！',
        },
        parts: [
          {
            name: '总漏保 RCD (30 mA)',
            role: '全屋总防触电开关',
            status: rcdOn ? '稳定合闸' : '处于跳闸态',
            tone: rcdOn ? 'ok' : 'danger',
            detail: '只要存在任意一条对地漏电 ≥ 30 mA 的合闸支路，总漏保便拒绝合闸。',
          },
          {
            name: '排查进度诊断',
            role: '4 条分支回路',
            status: solved ? '已锁定元凶：支路 3 厨房' : asBool(runtime, 'foundFault') ? '厨房支路疑似漏电!' : '待逐路隔离排查',
            tone: solved ? 'ok' : 'warn',
            detail: '厨房电水壶底座进水产生 55 mA 对地漏电，隔离该支路即可保住全屋用电。',
          },
        ],
        maths: [
          {
            title: '逐路排查复杂度',
            formula: '排除法最多操作 N + 1 次即可精准定位',
            substitution: `健康支路总负荷 = ${powerW} W / 230 V`,
            result: `${currentA.toFixed(2)} A（厨房漏电 55 mA 已隔离）`,
          },
        ],
        goalsMet: [
          asBool(runtime, 'resetAllOff'),
          asBool(runtime, 'foundFault'),
          solved,
        ],
        schematic: {
          archetype: 'trip-hunt',
          badge: solved ? '故障已隔离' : rcdOn ? '总漏保已合' : '总漏保跳闸',
          liveOn: rcdOn,
          neutralOn: rcdOn,
          flowActive: rcdOn && powerW > 0,
          fault: !rcdOn,
          tripped: !rcdOn,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(1)} A`,
          powerText: `${powerW} W`,
          extra: { rcdOn, c1, c2, c3, c4 },
        },
        scene: {
          rcdOn,
          c1,
          c2,
          c3,
          c4,
          faultCircuit: 'c3',
        },
      };
    },
  },
];
