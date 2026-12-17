import type { LessonDefinition } from '@/types/lesson';
import { V_MAINS, asBool, asNum, asStr } from './helpers';

export const CHAPTER_7_LESSONS: LessonDefinition[] = [
  /* 34. 太阳能庭院灯 */
  {
    index: 34,
    chapterId: 'ch7',
    slug: 'solar-lamp',
    title: '太阳能庭院灯',
    subtitle: '白天把阳光存进电池，天黑后自动点亮',
    lede: '无需拉任何电线的草坪太阳能灯如何实现全自动日充夜亮？秘密在于“光伏板既是发电板、又是光敏传感器”：白天输出电压高于阈值时向电池充电并锁死灯珠；夜幕降临光伏电压归零，控制器立刻切换电池点亮 LED！',
    overview: {
      summary:
        '独立离网太阳能微系统包含三大件：光伏板、充放电控制器（含防反充二极管避免夜晚电池倒灌进太阳板）以及锂/镍氢储能电池。白天充入的能量须足够支撑整晚照明，并防止过充与过放。',
      howToInteract:
        '拖动「日照强度」在晴朗正午与漆黑夜晚之间切换，观察电池电量柱（SOC）充放电及庭院灯自动亮灭。',
      keyPoints: [
        '防反充二极管（或 MOSFET）防止夜晚蓄电池反向给太阳板放电。',
        '控制器直接读取太阳板电压即可判断昼夜，省去了额外光敏电阻。',
        '蓄电池放电至保护下限（如 10%）自动切断，延长电池循环寿命。',
      ],
    },
    goals: [
      '将日照调至 ≥ 70%，白天给储能电池充电并确认庭院灯自动熄灭',
      '将日照调至 0%（夜晚），观察控制器自动切换电池点亮庭院灯',
      '观察电池电量（SOC）充至 ≥ 80% 满电储备状态',
    ],
    controls: [
      { id: 'sunPct', label: '太阳日照强度', kind: 'slider', min: 0, max: 100, step: 10, unit: '%', quick: true },
    ],
    defaultControls: { sunPct: 80 },
    initialRuntime: () => ({ soc: 55, sawCharge: false, sawNightLight: false, sawFull: false }),
    sceneType: 'solar-lamp',
    simulate(controls, runtime, dt) {
      const sun = asNum(controls, 'sunPct', 80);
      let soc = asNum(runtime, 'soc', 55);
      const isNight = sun <= 10;
      const pvW = Number(((sun / 100) * 6).toFixed(1));
      const lampOn = isNight && soc > 8;
      const loadW = lampOn ? 3 : 0;

      if (!isNight) {
        soc = Math.min(100, soc + (pvW / 6) * dt * 12);
        if (sun >= 70) runtime.sawCharge = true;
      } else if (lampOn) {
        soc = Math.max(5, soc - dt * 5);
        runtime.sawNightLight = true;
      }
      if (soc >= 80) runtime.sawFull = true;
      runtime.soc = soc;

      const vBatt = 3.7;
      const currentA = (isNight ? loadW : pvW) / vBatt;

      return {
        voltageV: vBatt,
        currentA,
        powerW: isNight ? loadW : Math.round(pvW),
        energized: pvW > 0 || lampOn,
        extraPills: [{ label: '电池电量', value: `${Math.round(soc)}%`, tone: soc < 20 ? 'danger' : 'ok' }],
        status: {
          tone: lampOn ? 'ok' : pvW > 0 ? 'ok' : 'warn',
          text: lampOn
            ? `夜幕自动亮灯 (3 W LED)：蓄电池供电中，剩余电量 ${Math.round(soc)}%。`
            : !isNight
              ? `白天光伏充电中 (${pvW} W)：太阳板电压抑制灯光，能量持续存入电池 (${Math.round(soc)}%)。`
              : '蓄电池电量低至保护下限，已切断照明保护电芯。',
        },
        parts: [
          { name: '6 W 单晶光伏板', role: '光能转直流电能 + 昼夜感应', status: `${pvW} W 发电`, tone: pvW > 0 ? 'ok' : 'idle', detail: '内含防反充保护防止夜间倒流。' },
          { name: '3.7 V 储能锂电池', role: '日存夜用能量库', status: `SOC ${Math.round(soc)}%`, tone: soc < 20 ? 'danger' : 'ok', detail: lampOn ? '正在向外放电照明。' : '蓄能充电中。' },
        ],
        maths: [
          {
            title: '微型直流光伏能量流',
            formula: 'I = P / V_batt (3.7 V)',
            substitution: isNight ? `放电电流 = 3 W / 3.7 V` : `充电电流 = ${pvW} W / 3.7 V`,
            result: `${currentA.toFixed(2)} A（电量 ${Math.round(soc)}%）`,
          },
        ],
        goalsMet: [asBool(runtime, 'sawCharge'), asBool(runtime, 'sawNightLight'), asBool(runtime, 'sawFull')],
        schematic: {
          archetype: 'solar-lamp',
          badge: lampOn ? '夜间亮灯' : `光伏充电 ${pvW}W`,
          liveOn: pvW > 0 || lampOn,
          neutralOn: true,
          flowActive: pvW > 0 || lampOn,
          voltageText: '3.7 V DC',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${isNight ? loadW : Math.round(pvW)} W`,
          extra: { sun, soc, lampOn },
        },
        scene: {
          sunPct: sun,
          socPct: soc,
          brightness: lampOn ? 1 : 0,
          pvFlow: pvW > 0 ? pvW / 4 : 0,
          loadFlow: lampOn ? 0.8 : 0,
          exporting: false,
        },
      };
    },
  },

  /* 35. 屋顶光伏发电 */
  {
    index: 35,
    chapterId: 'ch7',
    slug: 'solar-roof',
    title: '屋顶光伏发电',
    subtitle: '阳光、储能电池与电网在混合逆变器中的动态平衡',
    lede: '现代家庭屋顶光伏通过「混合并网逆变器」把直流太阳能变成与市电同频同相的 230 V / 50 Hz 交流电：发电多于家用时先充电池再卖电上网（余电上网），阴天夜晚则无缝从电池与电网补电！',
    overview: {
      summary:
        '任何时刻家庭母线都严格满足实时功率守恒：$P_{PV} + P_{Batt} + P_{Grid} = P_{House}$。混合逆变器像一位毫秒级能量调度师：正午阳光充足且电池已满时，反向向电网输送绿电（双向电表倒走）；傍晚负荷飙升时自动调度电池放电削峰填谷。',
      howToInteract:
        '自由调节「日照发电」与「家庭实时负荷」，体验自发自用、余电上网倒送、以及夜晚由电池/电网无缝补能！',
      keyPoints: [
        '逆变器将直流（DC）精准逆变为 230 V / 50 Hz 纯正弦波交流（AC）并锁相并网。',
        '功率永远瞬时守恒：发多就存/卖，不够就放/买，灯光毫无闪烁。',
        '反孤岛保护：外线电网停电检修时，普通并网逆变器必须瞬间停机防止反送电伤人。',
      ],
    },
    goals: [
      '把日照拉高且家庭负荷调低，达成「余电上网」向电网卖电',
      '把日照降至 ≤ 10% 并提高家庭负荷，观察电池/电网无缝补电供电',
      '调成日照发电与家庭负荷大致平衡的「自发自用」零购电状态',
    ],
    controls: [
      { id: 'sunPct', label: '屋顶光伏日照强度 (满发 4 kW)', kind: 'slider', min: 0, max: 100, step: 10, unit: '%', quick: true },
      { id: 'houseLoad', label: '家庭实时用电负荷', kind: 'slider', min: 500, max: 4500, step: 500, unit: 'W', quick: true },
    ],
    defaultControls: { sunPct: 80, houseLoad: 1500 },
    initialRuntime: () => ({ soc: 72, sawExport: false, sawImport: false, sawBalanced: false }),
    sceneType: 'solar-roof',
    simulate(controls, runtime, dt) {
      const sun = asNum(controls, 'sunPct', 80);
      const loadW = asNum(controls, 'houseLoad', 1500);
      let soc = asNum(runtime, 'soc', 72);
      const pvW = Math.round((sun / 100) * 4000);
      const net = pvW - loadW; // + surplus, - deficit

      let battW = 0; // + charging, - discharging
      let gridW = 0; // + importing, - exporting

      if (net > 0) {
        if (soc < 98) {
          battW = Math.min(net, 1500);
          soc = Math.min(100, soc + (battW / 1500) * dt * 6);
        }
        gridW = -(net - battW);
      } else {
        const need = -net;
        if (soc > 15) {
          battW = -Math.min(need, 2000);
          soc = Math.max(10, soc + (battW / 2000) * dt * 6);
        }
        gridW = need + battW;
      }
      runtime.soc = soc;

      if (gridW < -200) runtime.sawExport = true;
      if (sun <= 10 && loadW >= 2500) runtime.sawImport = true;
      if (Math.abs(gridW) <= 300 && pvW > 500) runtime.sawBalanced = true;

      const currentA = loadW / V_MAINS;
      const gridLabel =
        gridW < -50 ? `上网卖电 ${Math.round(-gridW)} W` : gridW > 50 ? `电网购电 ${Math.round(gridW)} W` : '零购电平衡';

      return {
        voltageV: V_MAINS,
        currentA,
        powerW: loadW,
        energized: true,
        extraPills: [
          { label: '光伏', value: `${(pvW / 1000).toFixed(1)} kW`, tone: pvW > 0 ? 'ok' : 'idle' },
          { label: '电网', value: gridLabel, tone: gridW < -50 ? 'ok' : gridW > 50 ? 'warn' : 'ok' },
        ],
        status: {
          tone: gridW <= 0 ? 'ok' : 'warn',
          text:
            gridW < -50
              ? `绿电盈余！光伏发电 ${pvW} W 满足全屋 ${loadW} W 后，向电网反送 ${Math.round(-gridW)} W 赚取售电收益！`
              : gridW > 50
                ? `联合补电中：光伏 ${pvW} W + 电池放电 ${Math.round(-battW)} W + 电网补电 ${Math.round(gridW)} W = 家用 ${loadW} W。`
                : `完美自发自用：光伏与储能精准覆盖家庭 ${loadW} W 负荷，无需从电网买电！`,
        },
        parts: [
          { name: '4 kW 屋顶光伏阵列', role: '直流绿电源头', status: `${pvW} W`, tone: pvW > 0 ? 'ok' : 'idle', detail: `日照 ${sun}%，经 MPPT 最大功率跟踪。` },
          { name: '家用储能电池 + 混合逆变器', role: '能量缓冲与并网调度', status: `SOC ${Math.round(soc)}% · ${battW >= 0 ? `充 ${Math.round(battW)} W` : `放 ${Math.round(-battW)} W`}`, tone: 'ok', detail: `与电网交互：${gridLabel}。` },
        ],
        maths: [
          {
            title: '全屋瞬时功率平衡方程',
            formula: 'P_PV + P_grid − P_batt_charge = P_house',
            substitution: `${pvW} + (${Math.round(gridW)}) − (${Math.round(battW)})`,
            result: `${loadW} W（家用实时负载）`,
          },
        ],
        goalsMet: [asBool(runtime, 'sawExport'), asBool(runtime, 'sawImport'), asBool(runtime, 'sawBalanced')],
        schematic: {
          archetype: 'solar-roof',
          badge: gridLabel,
          liveOn: true,
          neutralOn: true,
          flowActive: true,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(1)} A`,
          powerText: `${loadW} W`,
          extra: { pvW, loadW, soc, gridW, battW },
        },
        scene: {
          sunPct: sun,
          socPct: soc,
          brightness: 0.5 + (loadW / 4500) * 0.6,
          pvFlow: pvW / 2000,
          loadFlow: loadW / 2000,
          exporting: gridW < -100,
        },
      };
    },
  },

  /* 36. 停电时依然亮灯 */
  {
    index: 36,
    chapterId: 'ch7',
    slug: 'power-cut',
    title: '停电时依然亮灯',
    subtitle: '市电失电自动切换继电器（AMF）与 UPS 逆变备电',
    lede: '暴风雨刮断外线导致小区突然停电，为什么医院手术室、服务器和装有 UPS 的书房照明依然亮着？秘密在于一只靠市电保持吸合的「自动切换继电器」：市电一消失，触点靠弹簧瞬间弹向备用电池逆变器！',
    overview: {
      summary:
        '正常供电时，市政电网直接给重要负荷供电，同时顺带给备用电池浮充补电，并拉住切换继电器保持在“市电侧”。一旦市电电压跌零，继电器线圈失磁，弹簧在约 10 毫秒内把触点切至“逆变备电侧”，电池立即接管供电，并彻底断开与户外电网的连接！',
      howToInteract:
        '点击「市政电网状态」模拟小区突然停电，观察 3D 自动切换继电器翻转并由绿色 UPS 电池无缝接管点亮灯泡！',
      keyPoints: [
        '失电自动释放（Fail-over）：继电器在停电时自动倒向备电，不依赖软件启动。',
        '切换时先彻底断开外线电网再接通本地逆变器（先断后通，Break-before-Make）。',
        '电池电量耗尽后自动关断逆变，等待市电恢复再重新自动回切并补充电量。',
      ],
    },
    goals: [
      '在市电正常时确认由市政电网供电且备用电池保持满电',
      '模拟「市电突然停电」，观察继电器自动切至 UPS 电池维持照明不灭',
      '恢复市政电网供电，观察系统无缝回切至市电并重新为电池补电',
    ],
    controls: [
      { id: 'mainsOn', label: '市政电网状态', kind: 'toggle', offLabel: '模拟小区停电!', onLabel: '市电正常 (230 V)', tone: 'ok', quick: true },
      { id: 'upsEnabled', label: 'UPS 备电逆变器', kind: 'toggle', offLabel: '关闭', onLabel: '待命就绪', quick: true },
    ],
    defaultControls: { mainsOn: true, upsEnabled: true },
    initialRuntime: () => ({ soc: 90, sawBackup: false, sawRestored: false }),
    sceneType: 'power-cut',
    simulate(controls, runtime, dt) {
      const mainsOn = asBool(controls, 'mainsOn', true);
      const upsEn = asBool(controls, 'upsEnabled', true);
      let soc = asNum(runtime, 'soc', 90);

      const backupActive = !mainsOn && upsEn && soc > 5;
      const lit = mainsOn || backupActive;

      if (mainsOn) {
        soc = Math.min(100, soc + dt * 6);
        if (asBool(runtime, 'sawBackup')) runtime.sawRestored = true;
      } else if (backupActive) {
        soc = Math.max(0, soc - dt * 4);
        runtime.sawBackup = true;
      }
      runtime.soc = soc;

      const powerW = lit ? 120 : 0;
      const currentA = powerW / V_MAINS;

      return {
        voltageV: lit ? V_MAINS : 0,
        currentA,
        powerW,
        energized: lit,
        extraPills: [
          { label: '供电来源', value: mainsOn ? '市电' : backupActive ? 'UPS 备电' : '失电', tone: mainsOn ? 'ok' : backupActive ? 'warn' : 'danger' },
          { label: '电池', value: `${Math.round(soc)}%`, tone: soc < 20 ? 'danger' : 'ok' },
        ],
        status: {
          tone: mainsOn ? 'ok' : backupActive ? 'warn' : 'danger',
          text: mainsOn
            ? `市电正常供电中 (120 W)：切换继电器保持在市电侧，同时为 UPS 电池浮充 (${Math.round(soc)}%)。`
            : backupActive
              ? `市电中断！自动切换继电器 10 ms 内无缝倒向 UPS 电池逆变供电，重要照明依然常亮（余电 ${Math.round(soc)}%）！`
              : '市电中断且无可用 UPS 备电，负载断电。',
        },
        parts: [
          { name: '自动切换继电器 (ATS/AMF)', role: '先断后通毫秒切源', status: mainsOn ? '吸合在市电侧' : '弹回至备电侧', tone: mainsOn ? 'ok' : 'warn', detail: '物理隔离外线电网，严防备电倒送外线。' },
          { name: 'UPS 电池 + 纯正弦逆变器', role: '停电应急电源', status: backupActive ? `逆变输出中 (${Math.round(soc)}%)` : `浮充待命 (${Math.round(soc)}%)`, tone: backupActive ? 'warn' : 'ok', detail: '直流 24 V 逆变为 230 V / 50 Hz 交流电。' },
        ],
        maths: [
          {
            title: '备电续航估算 (设电池 600 Wh)',
            formula: 't_backup = (E_batt × SOC × η) / P_load',
            substitution: `t = (600 Wh × ${(soc / 100).toFixed(2)} × 0.88) / 120 W`,
            result: `约 ${((600 * (soc / 100) * 0.88) / 120).toFixed(1)} 小时续航`,
          },
        ],
        goalsMet: [mainsOn && soc >= 85, asBool(runtime, 'sawBackup'), asBool(runtime, 'sawRestored')],
        schematic: {
          archetype: 'ups-cutover',
          badge: mainsOn ? '市电直供' : backupActive ? 'UPS 无缝接管' : '停电',
          liveOn: lit,
          neutralOn: lit,
          flowActive: lit,
          fault: !lit,
          voltageText: lit ? '230 V' : '0 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { mainsOn, backupActive, soc },
        },
        scene: { mainsOn, backupActive, lit },
      };
    },
  },

  /* 37. 家用备用发电机 */
  {
    index: 37,
    chapterId: 'ch7',
    slug: 'generator',
    title: '家用备用发电机',
    subtitle: '一栋房子、两路电源，用机械互锁守住线路检修员的生命线',
    lede: '长时间停电需要启动户外燃油发电机给全屋供电？绝对不能直接把发电机插进墙上插座！学习为何必须安装「机械互锁双投切换开关（1-0-2）」：物理锁死电网与发电机永不同时接通，彻底杜绝致命的“反送电（Backfeed）”！',
    overview: {
      summary:
        '户外停电时，电力检修员正在电线杆上抢修“以为没电”的街道电缆。如果有人跳过互锁开关把家用发电机直接并入室内插座，230 V 电流会反向涌入街道变压器并被升压至 10,000 V 以上，瞬间击毙正在爬杆的电工！三位置机械互锁（电网 — 断开 — 发电机）用机械钢板从物理上彻底杜绝两路电源同时合闸。',
      howToInteract:
        '按规范流程模拟停电 → 将互锁开关切至「发电机」位 → 启动备用发电机点亮全屋；也可打开「演示违规旁路」直观认识反送电的恐怖危险。',
      keyPoints: [
        '规范 1-0-2 双投切换开关强制先经过中间“0（全断）”位，再合入另一路电源。',
        '反送电（Backfeed）经小区配电变压器反向升压可达上万伏，对抢修工人极其致命。',
        '发电机必须置于室外通风处，防止一氧化碳中毒，并按发电机额定功率管理室内负荷。',
      ],
    },
    goals: [
      '模拟外线停电，将机械互锁开关切至「备用发电机」并启动引擎安全供电',
      '打开「模拟违规无互锁直插」观察致命反送电红色警告（随即关闭！）',
      '等待外线恢复后关闭发电机并安全切回「市政电网」正常供电',
    ],
    controls: [
      { id: 'gridUp', label: '外线市政电网', kind: 'toggle', offLabel: '停电检修中', onLabel: '正常来电', quick: true },
      {
        id: 'source',
        label: '机械互锁切换开关 (1-0-2)',
        kind: 'segmented',
        options: [
          { value: 'grid', label: '1 · 市政电网' },
          { value: 'off', label: '0 · 全部隔离' },
          { value: 'generator', label: '2 · 备用发电机' },
        ],
        quick: true,
      },
      { id: 'genRunning', label: '燃油备用发电机 (3 kW)', kind: 'toggle', offLabel: '熄火停机', onLabel: '启动发电', quick: true },
      { id: 'unsafeBypass', label: '演示违规无互锁直插', kind: 'toggle', offLabel: '规范互锁保护', onLabel: '危险! 绕过互锁', tone: 'danger' },
    ],
    defaultControls: { gridUp: false, source: 'grid', genRunning: false, unsafeBypass: false },
    initialRuntime: () => ({ sawSafeGen: false, sawBackfeed: false, sawReturnGrid: false }),
    sceneType: 'generator',
    simulate(controls, runtime) {
      const gridUp = asBool(controls, 'gridUp');
      const source = asStr(controls, 'source', 'grid');
      const genRun = asBool(controls, 'genRunning');
      const unsafe = asBool(controls, 'unsafeBypass');

      const backfeed = unsafe && genRun && !gridUp;
      const housePowered =
        (source === 'grid' && gridUp) ||
        (source === 'generator' && genRun) ||
        (unsafe && genRun);

      if (!gridUp && source === 'generator' && genRun && !unsafe) runtime.sawSafeGen = true;
      if (backfeed) runtime.sawBackfeed = true;
      if (gridUp && source === 'grid' && !genRun && !unsafe && asBool(runtime, 'sawSafeGen')) {
        runtime.sawReturnGrid = true;
      }

      const powerW = housePowered ? 2200 : 0;
      const currentA = powerW / V_MAINS;

      let tone: 'idle' | 'ok' | 'warn' | 'danger' = 'idle';
      let text = '全屋处于断电隔离状态。请先将互锁开关切到「2 · 备用发电机」，再启动引擎！';
      if (backfeed) {
        tone = 'danger';
        text = '极度致命！反送电警告（Backfeed）！发电机电流正反向涌入外线停电电缆，经变压器升压至 10,000 V，危及电线杆抢修工人生命！请立即关闭违规旁路！';
      } else if (source === 'generator' && genRun) {
        tone = 'ok';
        text = '安全隔离备电中！机械互锁已物理切断外线电网，燃油发电机正稳定向全屋供应 2200 W（剩余裕度 800 W）。';
      } else if (source === 'grid' && gridUp) {
        tone = 'ok';
        text = '已安全切回市政电网正常供电，备用发电机处于隔离停机状态。';
      } else if (source === 'generator' && !genRun) {
        tone = 'warn';
        text = '互锁开关已安全隔离外线并指向发电机，现在点击「启动发电」即可为全屋恢复照明！';
      }

      return {
        voltageV: housePowered ? V_MAINS : 0,
        currentA,
        powerW,
        energized: housePowered,
        fault: backfeed,
        extraPills: [
          {
            label: '外线状态',
            value: backfeed ? '致命反送电!' : gridUp ? '电网带电' : '已安全隔离',
            tone: backfeed ? 'danger' : 'ok',
          },
        ],
        status: { tone, text },
        parts: [
          { name: '1-0-2 机械互锁双投开关', role: '强制先断后通、永不同合', status: unsafe ? '被违规绕过!' : source === 'grid' ? '1 · 电网位' : source === 'generator' ? '2 · 发电位' : '0 · 中间全断', tone: unsafe ? 'danger' : 'ok', detail: '用机械联锁确保外线与发电机绝不可能并联。' },
          { name: '3000 W 便携燃油发电机', role: '离网自备交流电', status: genRun ? `运行供电 (${powerW} W / 3000 W)` : '停机待命', tone: genRun ? 'ok' : 'idle', detail: '务必置于室外通风处防一氧化碳中毒。' },
        ],
        maths: [
          {
            title: '发电机负荷率与安全裕度',
            formula: 'Load% = P_house / P_gen_rated',
            substitution: `Load% = ${source === 'generator' && genRun ? powerW : 0} W / 3000 W`,
            result:
              source === 'generator' && genRun
                ? `${Math.round((powerW / 3000) * 100)}% 负载（余量 ${3000 - powerW} W）`
                : '0%（未带载）',
          },
        ],
        goalsMet: [asBool(runtime, 'sawSafeGen'), asBool(runtime, 'sawBackfeed'), asBool(runtime, 'sawReturnGrid')],
        schematic: {
          archetype: 'generator-interlock',
          badge: backfeed ? '致命反送电!' : source === 'generator' && genRun ? '互锁隔离备电' : source === 'grid' && gridUp ? '市电正常' : '全断隔离',
          liveOn: housePowered,
          neutralOn: housePowered,
          flowActive: housePowered,
          fault: backfeed,
          voltageText: housePowered ? '230 V' : '0 V',
          currentText: `${currentA.toFixed(1)} A`,
          powerText: `${powerW} W`,
          extra: { gridUp, source, genRun, backfeed },
        },
        scene: {
          gridUp,
          source,
          genRunning: genRun,
          housePowered,
          backfeedDanger: backfeed,
        },
      };
    },
  },
];
