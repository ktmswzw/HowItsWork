import type { LessonDefinition } from '@/types/lesson';
import { V_MAINS, asBool, asNum } from './helpers';

export const CHAPTER_2_LESSONS: LessonDefinition[] = [
  /* 5. 追踪家庭电流 */
  {
    index: 5,
    chapterId: 'ch2',
    slug: 'follow-power',
    title: '追踪家庭电流',
    subtitle: '从街道电缆入户，分流至每个房间再回到变电站',
    lede: '看看市电如何从户外主缆进入家庭配电箱，分成照明与插座两条独立支路并行供电，最后所有回流电流再次汇总沿进户零线返回电网。',
    overview: {
      summary:
        '整栋住宅的电源由两根主干电缆引入配电箱，随后经不同额定值的空气开关分出照明（如 6 A）与插座（如 16 A）支路。每条支路可单独通断检修，互不干扰，但主进户线始终承载所有开启支路电流之和。',
      howToInteract:
        '在 3D 配电箱上直接点击总开关、照明或插座空开拨柄，观察主干线与各支路电流粒子的分流与汇聚。',
      keyPoints: [
        '入户总线电流永远等于所有支路电流之和（基尔霍夫电流定律）。',
        '断开某条支路空开，仅切断该区域供电，方便局部维修。',
        '断开总开关可一次性切断全屋所有支路的电源。',
      ],
    },
    goals: [
      '同时接通总开关、照明支路与插座支路，观察电流分流',
      '单独关闭插座支路，验证照明支路仍正常亮灯',
      '断开总开关，确认全屋所有回路电流归零',
    ],
    controls: [
      { id: 'mainOn', label: '配电箱总开关', kind: 'toggle', offLabel: '断开', onLabel: '合闸', quick: true },
      { id: 'lightOn', label: '照明支路 (60 W)', kind: 'toggle', offLabel: '断开', onLabel: '合闸', quick: true },
      { id: 'socketOn', label: '客厅插座支路 (1200 W)', kind: 'toggle', offLabel: '断开', onLabel: '合闸', quick: true },
    ],
    defaultControls: { mainOn: true, lightOn: true, socketOn: false },
    sceneType: 'follow-power',
    simulate(controls) {
      const mainOn = asBool(controls, 'mainOn', true);
      const lightOn = asBool(controls, 'lightOn', true);
      const socketOn = asBool(controls, 'socketOn');
      const pLight = mainOn && lightOn ? 60 : 0;
      const pSocket = mainOn && socketOn ? 1200 : 0;
      const powerW = pLight + pSocket;
      const iLight = pLight / V_MAINS;
      const iSocket = pSocket / V_MAINS;
      const currentA = iLight + iSocket;

      return {
        voltageV: mainOn ? V_MAINS : 0,
        currentA,
        powerW,
        energized: powerW > 0,
        status: {
          tone: !mainOn ? 'idle' : powerW > 0 ? 'ok' : 'idle',
          text: !mainOn
            ? '总开关已拉闸：全屋照明与插座支路全部断电，处于安全检修状态。'
            : `进户主线汇流 ${currentA.toFixed(2)} A = 照明 ${iLight.toFixed(2)} A + 插座 ${iSocket.toFixed(2)} A`,
        },
        parts: [
          {
            name: '进户总线 (63 A)',
            role: '主干供电与回流',
            status: mainOn ? `${currentA.toFixed(2)} A` : '已隔离',
            tone: mainOn ? 'ok' : 'idle',
            detail: '汇集全屋所有运行支路的电流。',
          },
          {
            name: '照明支路 (B6)',
            role: '低功率灯具专用',
            status: pLight > 0 ? '60 W 运行' : '断开',
            tone: pLight > 0 ? 'ok' : 'idle',
            detail: '常用 1.5 mm² 铜线，配 6 A 或 10 A 空开。',
          },
          {
            name: '插座支路 (B16)',
            role: '大功率家电专用',
            status: pSocket > 0 ? '1200 W 运行' : '断开',
            tone: pSocket > 0 ? 'ok' : 'idle',
            detail: '常用 2.5 mm² 铜线，配 16 A 空开。',
          },
        ],
        maths: [
          {
            title: '基尔霍夫电流分流法则',
            formula: 'I_main = I_light + I_socket',
            substitution: `I_main = ${iLight.toFixed(2)} A + ${iSocket.toFixed(2)} A`,
            result: `${currentA.toFixed(2)} A (${powerW} W)`,
          },
        ],
        goalsMet: [mainOn && lightOn && socketOn, mainOn && lightOn && !socketOn, !mainOn],
        schematic: {
          archetype: 'house-feeder',
          badge: mainOn ? `总电流 ${currentA.toFixed(2)} A` : '总闸断开',
          liveOn: mainOn,
          neutralOn: mainOn,
          flowActive: powerW > 0,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { mainOn, lightOn, socketOn },
        },
        scene: {
          mainOn,
          lightOn,
          socketOn,
          flowLight: pLight > 0 ? 0.55 : 0,
          flowSocket: pSocket > 0 ? 1.3 : 0,
          flowTotal: powerW > 0 ? Math.min(1.8, 0.45 + currentA * 0.25) : 0,
        },
      };
    },
  },

  /* 6. 给房间灯接线 */
  {
    index: 6,
    chapterId: 'ch2',
    slug: 'room-light',
    title: '给房间灯接线',
    subtitle: '火线下墙进开关，控制回线返吸顶接线盒',
    lede: '探索真实房间顶灯的布线方式：市电先到达天花板上的吸顶接线盒，只引一根「常带电火线」下行至墙壁开关，再由「开关控制线」返回灯座。',
    overview: {
      summary:
        '传统住宅照明常采用「灯头盒分线法（Loop-in Ceiling Rose）」：主火线和零线留在天花板灯座盒内，向下通往墙壁开关的线管里只有火线进、受控火线出（不含零线，除非预留零线给智能开关）。',
      howToInteract:
        '接好通往墙壁开关的往返导线，然后直接点击 3D 墙壁开关观察常带电火线与受控回线的颜色与带电状态区别。',
      keyPoints: [
        '常带电火线（Live）即使在关灯状态下也始终带 230 V 电压。',
        '开关回线（Switched Live）仅在开关闭合时带电，连接至灯泡火线端。',
        '零线直接从接线盒接至灯泡另一端，不经过机械墙壁开关。',
      ],
    },
    goals: [
      '接通天花板接线盒至墙壁开关的下行/回行控制线',
      '合上墙壁开关点亮房间吸顶灯',
      '关断墙壁开关，确认开关回线失电但下行火线仍常带电',
    ],
    controls: [
      { id: 'switchDropWired', label: '开关下线管（进/回线）', kind: 'toggle', offLabel: '未接', onLabel: '已接', quick: true },
      { id: 'wallSwitch', label: '房间墙壁开关', kind: 'toggle', offLabel: '关灯', onLabel: '开灯', quick: true },
    ],
    defaultControls: { switchDropWired: true, wallSwitch: false },
    sceneType: 'room-light',
    simulate(controls) {
      const wired = asBool(controls, 'switchDropWired', true);
      const sw = asBool(controls, 'wallSwitch');
      const lit = wired && sw;
      const powerW = lit ? 40 : 0;
      const currentA = powerW / V_MAINS;

      return {
        voltageV: V_MAINS,
        currentA,
        powerW,
        energized: lit,
        status: {
          tone: lit ? 'ok' : wired ? 'idle' : 'warn',
          text: lit
            ? '吸顶灯点亮：电流经天花板接线盒 → 下行火线 → 墙壁开关 → 橙色回线 → 灯泡 → 零线。'
            : wired
              ? '开关已断开：下行棕色火线仍常带 230 V，但橙色控制回线与灯泡均安全失电。'
              : '尚未连接墙壁开关线管，灯泡控制回路悬空。',
        },
        parts: [
          {
            name: '吸顶灯接线盒 (Ceiling Rose)',
            role: '火线/零线中转枢纽',
            status: '常带电 230 V',
            tone: 'warn',
            detail: '即使关灯，接线盒内部的常电火线端子依然带电，维修必须先断配电箱空开！',
          },
          {
            name: '开关控制回线 (Switched Live)',
            role: '墙壁开关返回灯座的受控火线',
            status: lit ? '带电 230 V' : '0 V 失电',
            tone: lit ? 'ok' : 'idle',
            detail: '规范施工中该导线两端需套棕色/橙色标识管，提醒电工它不是零线。',
          },
        ],
        maths: [
          {
            title: '吸顶灯工作电流',
            formula: 'I = P / V',
            substitution: lit ? 'I = 40 W / 230 V' : 'I = 0 W / 230 V',
            result: `${currentA.toFixed(2)} A (${Math.round(currentA * 1000)} mA)`,
          },
        ],
        goalsMet: [wired, lit, wired && !sw],
        schematic: {
          archetype: 'ceiling-rose',
          badge: lit ? '开关回线带电' : '回线失电',
          liveOn: true,
          neutralOn: true,
          flowActive: lit,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { wired, sw },
        },
        scene: {
          switchDropWired: wired,
          wallSwitch: sw,
          brightness: lit ? 1 : 0,
          flowSpeed: lit ? 0.9 : 0,
        },
      };
    },
  },

  /* 7. 扩展一个插座 */
  {
    index: 7,
    chapterId: 'ch2',
    slug: 'add-socket',
    title: '扩展一个插座',
    subtitle: '火接火、零接零、地接地，严格并联扩展',
    lede: '从墙上现有插座引出一条并联分支（Spur）新增第二个插座。确保火线、零线、保护地线逐一对应且不反接。',
    overview: {
      summary:
        '扩展墙壁插座必须严格遵循「同色并接」原则：L 接 L、N 接 N、PE 接 PE。绝不能把两个插座串联，也绝不能省去保护地线。两只插座共享同一条支路空开的额定电流容量。',
      howToInteract:
        '接通分支扩展三芯电缆、启用保护地线并分别打开原有插座与新插座上的电器，检查极性接错时的风险。',
      keyPoints: [
        '插座扩展是标准并联：两个插座均可独立获得 230 V。',
        '保护地线（PE）必须全程连续，不可在新插座处中断。',
        '反接火零线虽会让电器表面运转，但违反极性安全规范。',
      ],
    },
    goals: [
      '完成分支三芯线并接（含连续地线）并同时运行两个插座的电器',
      '单独关闭原有插座电器，验证新扩展插座仍正常供电',
      '模拟一次火零接反，识别插座测试仪的极性告警',
    ],
    controls: [
      { id: 'spurWired', label: '并接扩展支线 (L/N)', kind: 'toggle', offLabel: '未接', onLabel: '已接', quick: true },
      { id: 'earthWired', label: '延伸保护地线 (PE)', kind: 'toggle', offLabel: '漏接', onLabel: '已接', quick: true },
      { id: 'load1', label: '原有插座电器 (600 W)', kind: 'toggle', offLabel: '关', onLabel: '开', quick: true },
      { id: 'load2', label: '新插座电器 (1000 W)', kind: 'toggle', offLabel: '关', onLabel: '开', quick: true },
      { id: 'reversed', label: '新插座火零接反', kind: 'toggle', offLabel: '极性正确', onLabel: '反接错误', tone: 'danger' },
    ],
    defaultControls: { spurWired: true, earthWired: true, load1: true, load2: false, reversed: false },
    sceneType: 'add-socket',
    simulate(controls) {
      const spur = asBool(controls, 'spurWired', true);
      const earth = asBool(controls, 'earthWired', true);
      const l1 = asBool(controls, 'load1', true);
      const l2 = asBool(controls, 'load2');
      const rev = asBool(controls, 'reversed');
      const p1 = l1 ? 600 : 0;
      const p2 = spur && l2 ? 1000 : 0;
      const powerW = p1 + p2;
      const currentA = powerW / V_MAINS;

      let tone: 'idle' | 'ok' | 'warn' | 'danger' = 'ok';
      let text = `两个插座并联工作正常，支路总功率 ${powerW} W (${currentA.toFixed(2)} A)。`;
      if (rev && spur) {
        tone = 'danger';
        text = '极性错误！新插座火线与零线接反，请立即断电调换棕色与蓝色导线！';
      } else if (spur && !earth) {
        tone = 'warn';
        text = '安全缺失：新扩展插座漏接保护地线（PE），金属外壳电器将无接地保护！';
      } else if (!spur) {
        tone = 'idle';
        text = '扩展支线尚未连接，仅原有插座带电。';
      }

      return {
        voltageV: V_MAINS,
        currentA,
        powerW,
        energized: powerW > 0,
        fault: rev && spur,
        status: { tone, text },
        parts: [
          {
            name: '原有墙壁插座',
            role: '并联取电节点',
            status: l1 ? '600 W 供电中' : '230 V 待机',
            tone: 'ok',
            detail: '背后端子同时夹紧干线与新插座引出线。',
          },
          {
            name: '新扩展插座',
            role: '并联分支终端',
            status: !spur ? '未接线' : rev ? '极性反接!' : !earth ? '缺地线!' : l2 ? '1000 W 正常' : '230 V 安全待机',
            tone: !spur ? 'idle' : rev ? 'danger' : !earth ? 'warn' : 'ok',
            detail: '须使用插座验电器核对左零右火上接地。',
          },
        ],
        maths: [
          {
            title: '同支路电流叠加 (16 A 空开保护)',
            formula: 'I_branch = (P₁ + P₂) / 230 V',
            substitution: `I_branch = (${p1} + ${p2}) W / 230 V`,
            result: `${currentA.toFixed(2)} A / 16 A`,
          },
        ],
        goalsMet: [spur && earth && !rev && l1 && l2, spur && earth && !rev && !l1 && l2, spur && rev],
        schematic: {
          archetype: 'socket-spur',
          badge: rev ? '极性反接!' : !earth ? '缺少地线' : '并联三线正常',
          liveOn: true,
          neutralOn: true,
          earthOn: earth,
          flowActive: powerW > 0,
          fault: rev,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { spur, earth, l1, l2, rev },
        },
        scene: {
          spurWired: spur,
          earthWired: earth,
          load1: l1,
          load2: l2,
          reversed: rev,
          flow1: l1 ? 0.65 : 0,
          flow2: spur && l2 ? 1.05 : 0,
        },
      };
    },
  },

  /* 8. 看懂电度表 */
  {
    index: 8,
    chapterId: 'ch2',
    slug: 'read-meter',
    title: '看懂电度表',
    subtitle: '千瓦时（度）：功率乘以时间',
    lede: '电费账单按「度（千瓦时 kWh）」结算，而不是按瞬时瓦数。分别打开 60 W 台灯与 2000 W 电水壶，观察电表铝盘转速差异和实时累计耗电量。',
    overview: {
      summary:
        '1 度电 = 1 千瓦时（1 kWh），即 1000 W 电器连续工作 1 小时所消耗的能量。传统电表的铝盘转速与当前总功率严格成正比：电水壶（2000 W）的转速是 60 W 台灯的 33 倍！',
      howToInteract:
        '切换电水壶与台灯开关，并可调节时间加速倍率观察电度表数字屏实时累加度数（按 0.6 元/度估算电费）。',
      keyPoints: [
        '功率（W / kW）衡量“用电有多快”，电量（kWh）衡量“一共用了多少”。',
        '60 W 台灯点 16.7 小时才用 1 度电；2000 W 电水壶烧半小时就用 1 度电。',
        '电表同时采样电压与电流的乘积并对时间积分。',
      ],
    },
    goals: [
      '仅开启 60 W 台灯，观察铝盘缓慢转动',
      '开启 2000 W 电水壶，观察铝盘转速瞬间飙升 30 倍以上',
      '通过加速模拟累计消耗至少 0.50 kWh 电量',
    ],
    controls: [
      { id: 'lamp', label: '台灯 (60 W)', kind: 'toggle', offLabel: '关', onLabel: '开', quick: true },
      { id: 'kettle', label: '电水壶 (2000 W)', kind: 'toggle', offLabel: '关', onLabel: '开', quick: true },
      { id: 'timeScale', label: '时间模拟倍率', kind: 'slider', min: 1, max: 600, step: 50, unit: '×', quick: true },
      { id: 'resetMeter', label: '电表读数', kind: 'action', buttonLabel: '清零电表' },
    ],
    defaultControls: { lamp: true, kettle: false, timeScale: 200 },
    initialRuntime: () => ({ kwh: 0.0 }),
    onAction(actionId, _controls, runtime) {
      if (actionId === 'resetMeter') {
        runtime.kwh = 0;
      }
    },
    sceneType: 'read-meter',
    simulate(controls, runtime, dt) {
      const lamp = asBool(controls, 'lamp', true);
      const kettle = asBool(controls, 'kettle');
      const scale = asNum(controls, 'timeScale', 200);
      const powerW = (lamp ? 60 : 0) + (kettle ? 2000 : 0);
      const currentA = powerW / V_MAINS;
      const kwh = asNum(runtime, 'kwh', 0) + (powerW / 1000) * ((dt * scale) / 3600);
      runtime.kwh = kwh;
      const cost = kwh * 0.6;

      return {
        voltageV: V_MAINS,
        currentA,
        powerW,
        energized: powerW > 0,
        extraPills: [
          { label: '累计', value: `${kwh.toFixed(2)} kWh`, tone: kwh > 0 ? 'ok' : 'idle' },
          { label: '估算电费', value: `¥${cost.toFixed(2)}`, tone: 'idle' },
        ],
        status: {
          tone: powerW > 0 ? 'ok' : 'idle',
          text:
            powerW > 0
              ? `当前功率 ${(powerW / 1000).toFixed(2)} kW：连续运行 1 小时将耗电 ${(powerW / 1000).toFixed(2)} 度（约 ¥${((powerW / 1000) * 0.6).toFixed(2)}）。`
              : '所有负载已关闭，电表铝盘静止，无电量累加。',
        },
        parts: [
          {
            name: '单相电度表',
            role: '对瞬时功率做时间积分',
            status: `${kwh.toFixed(3)} kWh`,
            tone: powerW > 0 ? 'ok' : 'idle',
            detail: `当前加速 ${scale}×，按 0.60 元/kWh 计算已产生 ¥${cost.toFixed(2)}。`,
          },
          {
            name: '运行电器对比',
            role: '60 W vs 2000 W',
            status: `${powerW} W`,
            tone: kettle ? 'warn' : lamp ? 'ok' : 'idle',
            detail: '电水壶瞬时耗电速率相当于 33.3 盏 60 W 台灯同时开启。',
          },
        ],
        maths: [
          {
            title: '电能计算公式（千瓦时）',
            formula: 'E (kWh) = P (kW) × t (h)',
            substitution: `E = ${(powerW / 1000).toFixed(2)} kW × 1 h`,
            result: `${(powerW / 1000).toFixed(2)} 度 / 小时`,
            note: `已累计计量 ${kwh.toFixed(3)} kWh（电费约 ¥${cost.toFixed(2)}）。`,
          },
        ],
        goalsMet: [lamp && !kettle, kettle, kwh >= 0.5],
        schematic: {
          archetype: 'energy-meter',
          badge: `${kwh.toFixed(2)} kWh`,
          liveOn: true,
          neutralOn: true,
          flowActive: powerW > 0,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { lamp, kettle, kwh },
        },
        scene: {
          lamp,
          kettle,
          kwh,
          powerW,
          flowSpeed: powerW > 0 ? Math.min(2.2, 0.35 + powerW / 1000) : 0,
        },
      };
    },
  },
];
