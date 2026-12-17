import type { LessonDefinition } from '@/types/lesson';
import { V_MAINS, asBool, asNum, asStr } from './helpers';

export const CHAPTER_6_LESSONS: LessonDefinition[] = [
  /* 28. 温控器如何工作 */
  {
    index: 28,
    chapterId: 'ch6',
    slug: 'thermostat',
    title: '温控器如何工作',
    subtitle: '由两种不同热膨胀金属压合而成的双金属片温控开关',
    lede: '电熨斗、电暖器和老式空调如何不靠芯片就记住设定温度？将膨胀系数大的黄铜与膨胀系数小的因瓦钢铆合在一起：受热时黄铜伸长更多，迫使金属片向上弯曲顶开触点自动断电！',
    overview: {
      summary:
        '双金属片温控器利用纯粹的固体热胀冷缩物理效应实现闭环控温。旋转温度旋钮实际上是在微调动静触点的初始间距：设定温度越高，双金属片需要升到更高温度、弯曲更大弧度才能顶开触点。',
      howToInteract:
        '拖动「目标温度旋钮」观察加热管升温、3D 双金属片逐渐向上弯曲直到超过设定值自动断电降温。',
      keyPoints: [
        '黄铜受热膨胀远大于钢，压合在一起受热必向钢侧弯曲。',
        '内含快动弹簧形成约 ±3 °C 滞回区间，防止触点在临界温度拉弧烧蚀。',
        '同样结构也用于空气开关的过载热脱扣器！',
      ],
    },
    goals: [
      '将目标温度设为 ≥ 70 °C，观察加热管发红升温且双金属片弯曲',
      '等待当前仿真温度超过设定上限，触发双金属片顶开触点自动断电',
      '观察降温跌破下限后自动重新吸合加热（闭环恒温）',
    ],
    controls: [
      { id: 'setpoint', label: '温控旋钮设定值', kind: 'slider', min: 30, max: 90, step: 5, unit: '°C', quick: true },
      { id: 'powerOn', label: '总电源开关', kind: 'toggle', offLabel: '关', onLabel: '开', quick: true },
    ],
    defaultControls: { setpoint: 65, powerOn: true },
    initialRuntime: () => ({ temp: 28, heaterOn: true, sawCutOff: false, sawReEngage: false }),
    sceneType: 'thermostat',
    simulate(controls, runtime, dt) {
      const set = asNum(controls, 'setpoint', 65);
      const pwr = asBool(controls, 'powerOn', true);
      let temp = asNum(runtime, 'temp', 28);
      let heaterOn = asBool(runtime, 'heaterOn', true);

      if (temp >= set + 3 && heaterOn) {
        heaterOn = false;
        runtime.sawCutOff = true;
      } else if (temp <= set - 3 && !heaterOn) {
        heaterOn = true;
        if (asBool(runtime, 'sawCutOff')) runtime.sawReEngage = true;
      }

      const heating = pwr && heaterOn;
      temp += ((heating ? 15 : 0) - (temp - 22) * 0.16) * dt;
      temp = Math.max(20, Math.min(105, temp));
      runtime.temp = temp;
      runtime.heaterOn = heaterOn;

      const powerW = heating ? 1200 : 0;
      const currentA = powerW / V_MAINS;

      return {
        voltageV: pwr ? V_MAINS : 0,
        currentA,
        powerW,
        energized: heating,
        extraPills: [{ label: '当前温度', value: `${temp.toFixed(1)} °C`, tone: heating ? 'warn' : 'ok' }],
        status: {
          tone: heating ? 'warn' : 'ok',
          text: heating
            ? `双金属片闭合加热中：当前 ${temp.toFixed(1)} °C → 升至 ${set + 3} °C 将弯曲断电。`
            : `已达设定温度：双金属片向上弯曲顶开触点暂停加热（当前 ${temp.toFixed(1)} °C，降至 ${set - 3} °C 自动重开）。`,
        },
        parts: [
          { name: '黄铜/钢双金属片', role: '热敏弯曲执行元件', status: heaterOn ? '触点闭合' : '受热弯起断开', tone: heaterOn ? 'warn' : 'ok', detail: `当前弯曲度 ${Math.round(((temp - 20) / 80) * 100)}%。` },
          { name: '1200 W 加热管', role: '电热转换负载', status: heating ? '全功率加热' : '保温待机', tone: heating ? 'warn' : 'idle', detail: '通断式控温（Bang-Bang Control）。' },
        ],
        maths: [
          {
            title: '滞回控温窗口',
            formula: 'T_off = T_set + 3 °C  |  T_on = T_set − 3 °C',
            substitution: `设定 ${set} °C → 区间 [${set - 3} °C, ${set + 3} °C]`,
            result: `当前 ${temp.toFixed(1)} °C（${heating ? '加热中' : '保温中'}）`,
          },
        ],
        goalsMet: [set >= 70 && heating, asBool(runtime, 'sawCutOff'), asBool(runtime, 'sawReEngage')],
        schematic: {
          archetype: 'thermostat',
          badge: `${temp.toFixed(0)} °C / 设 ${set} °C`,
          liveOn: pwr,
          neutralOn: pwr,
          flowActive: heating,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(1)} A`,
          powerText: `${powerW} W`,
          extra: { temp, set, heating },
        },
        scene: {
          heating: heating ? 1 : 0,
          tempNorm: (temp - 20) / 80,
          flowSpeed: heating ? 1.2 : 0,
        },
      };
    },
  },

  /* 29. 会自动弹起的烤面包机 */
  {
    index: 29,
    chapterId: 'ch6',
    slug: 'toaster',
    title: '会自动弹起的烤面包机',
    subtitle: '电磁铁吸住弹簧面包架，倒计时一到断电自动弹起',
    lede: '为什么烤面包机没插电时手柄根本按不下去？因为固定面包架的并不是机械卡扣，而是一枚通电才会产生吸力的「小型电磁铁」！当烘烤定时器倒计时结束，电磁铁失磁放手，弹簧立刻把香脆吐司弹起并同步切断发热丝！',
    overview: {
      summary:
        '按下面包架压紧底部弹簧并接通主开关，镍铬发热丝迅速发红烘烤，同时小电磁铁得电吸住面包架。当计时器到达设定的焦脆度时间（或按下「提前取消」键）时，计时电路切断电磁铁电流，弹簧瞬间弹起并物理断开主发热丝。',
      howToInteract:
        '点击「按下面包架开始烘烤」（或直接点击 3D 烤面包机机身），体验加热倒计时自动弹起，也可测试「拔掉插头」或「中途取消」。',
      keyPoints: [
        '断电失效安全设计（Fail-safe）：中途停电电磁铁立刻放手弹出吐司，不会把面包烤焦起火。',
        '镍铬合金发热丝具有高电阻率与耐高温抗氧化特性。',
        '烤色旋钮（1–6 档）实质是在调节定时器的阻容放电时长。',
      ],
    },
    goals: [
      '插上电源并按下面包架，观察电磁铁吸住吐司且发热丝发红烘烤',
      '等待烘烤倒计时自然结束，观察电磁铁放手自动弹起吐司',
      '在烘烤中途按下「提前弹出」或模拟断电，验证安全自动弹出机制',
    ],
    controls: [
      { id: 'plugged', label: '电源插头', kind: 'toggle', offLabel: '拔出断电', onLabel: '已插电', quick: true },
      { id: 'browning', label: '烤色时长设定', kind: 'slider', min: 3, max: 9, step: 1, unit: '秒', quick: true },
      { id: 'pushDown', label: '面包架手柄', kind: 'action', buttonLabel: '按下开始烘烤', tone: 'primary', quick: true },
      { id: 'cancelToast', label: '急停按钮', kind: 'action', buttonLabel: '提前取消弹出', tone: 'danger', quick: true },
    ],
    defaultControls: { plugged: true, browning: 4 },
    initialRuntime: () => ({ down: false, rem: 0, sawFinish: false, sawAbort: false, everDown: false }),
    onAction(actionId, controls, runtime) {
      if (actionId === 'pushDown' && asBool(controls, 'plugged', true)) {
        runtime.down = true;
        runtime.rem = asNum(controls, 'browning', 4);
        runtime.everDown = true;
      } else if (actionId === 'cancelToast' && asBool(runtime, 'down')) {
        runtime.down = false;
        runtime.rem = 0;
        runtime.sawAbort = true;
      }
    },
    sceneType: 'toaster',
    simulate(controls, runtime, dt) {
      const plugged = asBool(controls, 'plugged', true);
      let down = asBool(runtime, 'down', false);
      let rem = asNum(runtime, 'rem', 0);

      if (!plugged && down) {
        down = false;
        rem = 0;
        runtime.sawAbort = true;
      } else if (down && rem > 0) {
        rem = Math.max(0, rem - dt);
        if (rem === 0) {
          down = false;
          runtime.sawFinish = true;
        }
      }
      runtime.down = down;
      runtime.rem = rem;

      const powerW = down ? 950 : 0;
      const currentA = powerW / V_MAINS;

      return {
        voltageV: plugged ? V_MAINS : 0,
        currentA,
        powerW,
        energized: down,
        extraPills: [{ label: '烘烤倒计时', value: down ? `${rem.toFixed(1)} s` : '已弹起', tone: down ? 'warn' : 'ok' }],
        status: {
          tone: down ? 'warn' : !plugged ? 'idle' : 'ok',
          text: down
            ? `电磁铁吸合烘烤中 (950 W)：剩余 ${rem.toFixed(1)} 秒，时间一到电磁铁失磁，弹簧自动弹出吐司！`
            : !plugged
              ? '插头已拔出：电磁铁无电无法吸住手柄，安全防干烧。'
              : '吐司已弹起！主发热丝物理断开（0 W），点击「按下开始烘烤」再次体验。',
        },
        parts: [
          { name: '保持电磁铁 (Latch Coil)', role: '通电吸住弹簧面包架', status: down ? '通电吸合' : '失磁释放', tone: down ? 'ok' : 'idle', detail: '兼顾定时弹起与断电保护双重职责。' },
          { name: '950 W 镍铬发热丝', role: '红外辐射烤脆吐司', status: down ? '炽红加热' : '冷却断开', tone: down ? 'warn' : 'idle', detail: `热阻约 ${Math.round((V_MAINS * V_MAINS) / 950)} Ω。` },
        ],
        maths: [
          {
            title: '镍铬发热丝电流与电阻',
            formula: 'I = P / V  |  R = V² / P',
            substitution: down ? 'I = 950 / 230  |  R = 230² / 950' : '主开关随面包架弹起断开',
            result: down ? `${currentA.toFixed(2)} A（发热丝约 56 Ω）` : '0.00 A (0 W)',
          },
        ],
        goalsMet: [asBool(runtime, 'everDown'), asBool(runtime, 'sawFinish'), asBool(runtime, 'sawAbort')],
        schematic: {
          archetype: 'toaster',
          badge: down ? `烘烤 ${rem.toFixed(1)}s` : '已弹出断电',
          liveOn: plugged,
          neutralOn: plugged,
          flowActive: down,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(1)} A`,
          powerText: `${powerW} W`,
          extra: { down, rem },
        },
        scene: {
          heating: down ? 1 : 0,
          carriageDown: down,
          flowSpeed: down ? 1.15 : 0,
        },
      };
    },
  },

  /* 30. 清晨准时来热水 */
  {
    index: 30,
    chapterId: 'ch6',
    slug: 'hot-water',
    title: '清晨准时来热水',
    subtitle: '两只开关串联：定时钟表 + 水箱温控器的“与门”配合',
    lede: '为了利用夜间谷电并在早上 7 点用上 60 °C 热水，储水式电热水器把「时间定时器」和「水箱温控器」串联在一起：必须既在允许加热时段内、又尚未烧到 60 °C，大功率加热棒才会通电！',
    overview: {
      summary:
        '串联的两只开关构成天然的硬件“逻辑与（AND）”电路：1）定时开关在设定谷电窗口（例如 05:00–07:00）才闭合；2）温控开关在水温 < 60 °C 时闭合、到达 60 °C 立刻断开防止沸腾爆管。两者缺一不可。',
      howToInteract:
        '拖动「当前模拟时刻」进入 05:00–07:00 谷电窗口触发加热，观察水温烧到 60 °C 后温控器自动断电保温。',
      keyPoints: [
        '串联控制 = 逻辑与（AND）：时段允许 AND 水温不足 → 加热。',
        '达到 60 °C 后即便仍在加热时段内，温控器依然独立切断电路防止超温。',
        '利用夜间谷电加热配合保温桶储存热量，大幅节省电费。',
      ],
    },
    goals: [
      '将时钟调在谷电窗口外（如 14:00），确认即使水温凉也不会加热',
      '将时钟调入 05:00–07:00 加热时段，触发 3000 W 加热棒烧水',
      '持续加热直至水温达到 60 °C，验证温控器自动切断保温',
    ],
    controls: [
      { id: 'hour', label: '当前模拟时刻 (谷电 5–7 点)', kind: 'slider', min: 0, max: 23, step: 1, unit: '时', quick: true },
      { id: 'useWater', label: '放热水洗浴', kind: 'action', buttonLabel: '用掉一桶热水 (注入冷水)', quick: true },
    ],
    defaultControls: { hour: 14 },
    initialRuntime: () => ({ temp: 26, sawOutsideWindow: false, sawHeating: false, sawReached60: false }),
    onAction(actionId, _controls, runtime) {
      if (actionId === 'useWater') runtime.temp = 24;
    },
    sceneType: 'hot-water',
    simulate(controls, runtime, dt) {
      const hour = asNum(controls, 'hour', 14);
      const timerClosed = hour >= 5 && hour <= 7;
      let temp = asNum(runtime, 'temp', 26);
      const thermoClosed = temp < 60;
      const heating = timerClosed && thermoClosed;

      if (!timerClosed && temp < 55) runtime.sawOutsideWindow = true;
      if (heating) {
        runtime.sawHeating = true;
        temp = Math.min(61, temp + dt * 11);
      } else {
        temp = Math.max(22, temp - dt * 0.4);
      }
      if (temp >= 60) runtime.sawReached60 = true;
      runtime.temp = temp;

      const powerW = heating ? 3000 : 0;
      const currentA = powerW / V_MAINS;

      return {
        voltageV: V_MAINS,
        currentA,
        powerW,
        energized: heating,
        extraPills: [
          { label: '水温', value: `${temp.toFixed(1)} °C`, tone: temp >= 58 ? 'ok' : 'idle' },
          { label: '谷电时钟', value: timerClosed ? '闭合' : '断开', tone: timerClosed ? 'ok' : 'idle' },
        ],
        status: {
          tone: heating ? 'warn' : temp >= 58 ? 'ok' : 'idle',
          text: heating
            ? `谷电加热中 (3000 W)：定时器闭合 ∧ 温控器闭合，水温正快速升向 60 °C！`
            : !timerClosed
              ? `非谷电时段 (${hour}:00)：定时器开关断开，省电待机（调至 5–7 时自动烧水）。`
              : `已烧满 60 °C 热水！温控器断开保护，保温桶锁温待用。`,
        },
        parts: [
          { name: '24 小时定时开关', role: '串联条件 1 (05:00–07:00)', status: timerClosed ? '时段闭合' : '时段断开', tone: timerClosed ? 'ok' : 'idle', detail: '仅在低谷电价窗口接通。' },
          { name: '60 °C 水箱温控器', role: '串联条件 2 (防过热)', status: thermoClosed ? '低温闭合' : '达温断开 (60 °C)', tone: thermoClosed ? 'warn' : 'ok', detail: '水满 60 °C 立即断电。' },
        ],
        maths: [
          {
            title: '串联逻辑与（AND）及加热电流',
            formula: 'Heat = Timer_ON ∧ (T_water < 60 °C)',
            substitution: `Heat = ${timerClosed ? 1 : 0} ∧ ${thermoClosed ? 1 : 0} | I = 3000 / 230`,
            result: heating ? `${currentA.toFixed(1)} A（全速烧水中）` : '0.0 A（停止加热）',
          },
        ],
        goalsMet: [asBool(runtime, 'sawOutsideWindow'), asBool(runtime, 'sawHeating'), asBool(runtime, 'sawReached60')],
        schematic: {
          archetype: 'hot-water',
          badge: `${temp.toFixed(0)} °C · ${heating ? '3 kW 烧水' : '待机'}`,
          liveOn: true,
          neutralOn: true,
          flowActive: heating,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(1)} A`,
          powerText: `${powerW} W`,
          extra: { timerClosed, thermoClosed, temp },
        },
        scene: {
          heating: heating ? 1 : 0,
          tempNorm: (temp - 15) / 55,
          flowSpeed: heating ? 1.5 : 0,
        },
      };
    },
  },

  /* 31. 恒温保持 37 °C */
  {
    index: 31,
    chapterId: 'ch6',
    slug: 'incubator',
    title: '恒温保持 37 °C',
    subtitle: '用脉宽占空比（Duty Cycle）将温度稳稳锁在 37.0 °C',
    lede: '孵化鸡蛋对温度极其挑剔，37 °C 上下波动超过 1 °C 就可能失败！简单通断控温波动太大，试试通过调节「加热占空比（一个周期内通电时间的百分比）」精准抵消箱体散热，把温度稳在 37.0 °C。',
    overview: {
      summary:
        '箱体向外界散失的热功率正比于内外温差 $(T - T_{amb})$。比例/PWM 占空比控制不再傻傻地只做全开/全关，而是按需分配每 10 秒周期中通电的秒数（例如 40% 占空比 = 亮 4 秒、停 6 秒），使平均加热功率精确等于散热功率！',
      howToInteract:
        '调节「环境室温」并配合「手动占空比」或切换「自动比例控温」，观察温度如何精准收敛到 37.0 °C。',
      keyPoints: [
        '平均输出功率 = 额定功率 × 占空比（P_avg = P_max × D）。',
        '热平衡条件：P_avg = k × (T_target − T_ambient)。',
        '室内变冷时，自动控制器会自动提高占空比补偿额外散热。',
      ],
    },
    goals: [
      '手动调节占空比，将孵化箱温度逼近 36.5–37.5 °C 理想区间',
      '切换为「自动比例控温 (PWM)」，观察系统自动锁定 37.0 °C',
      '降低「环境室温」至 ≤ 15 °C，观察自动占空比自动升高以守住 37.0 °C',
    ],
    controls: [
      {
        id: 'ctrlMode',
        label: '控温模式',
        kind: 'segmented',
        options: [
          { value: 'manual', label: '手动占空比' },
          { value: 'auto', label: '自动比例 PWM 控温' },
        ],
        quick: true,
      },
      { id: 'manualDuty', label: '手动加热占空比', kind: 'slider', min: 0, max: 100, step: 5, unit: '%', quick: true },
      { id: 'ambient', label: '外界环境室温', kind: 'slider', min: 10, max: 30, step: 5, unit: '°C', quick: true },
    ],
    defaultControls: { ctrlMode: 'manual', manualDuty: 40, ambient: 20 },
    initialRuntime: () => ({ temp: 30, sawManualClose: false, sawAutoLock: false, sawColdAuto: false }),
    sceneType: 'incubator',
    simulate(controls, runtime, dt, elapsed) {
      const auto = asStr(controls, 'ctrlMode', 'manual') === 'auto';
      const ambient = asNum(controls, 'ambient', 20);
      let temp = asNum(runtime, 'temp', 30);

      // Physics: steady state T = ambient + duty * 0.425 (so at 20°C, 40% duty => 37°C!)
      const duty = auto
        ? Math.max(0, Math.min(100, (37 - ambient) / 0.425 + (37 - temp) * 14))
        : asNum(controls, 'manualDuty', 40);

      const eqTemp = ambient + duty * 0.425;
      temp += (eqTemp - temp) * Math.min(1, dt * 0.9);
      runtime.temp = temp;

      const pwmPhase = (elapsed * 0.6) % 1;
      const pulseOn = pwmPhase < duty / 100;
      const avgW = Math.round(100 * (duty / 100));
      const instW = pulseOn ? 100 : 0;

      if (!auto && Math.abs(temp - 37) <= 0.8) runtime.sawManualClose = true;
      if (auto && Math.abs(temp - 37) <= 0.4) runtime.sawAutoLock = true;
      if (auto && ambient <= 15 && Math.abs(temp - 37) <= 0.8) runtime.sawColdAuto = true;

      return {
        voltageV: V_MAINS,
        currentA: instW / V_MAINS,
        powerW: avgW,
        energized: duty > 0,
        extraPills: [
          { label: '箱温', value: `${temp.toFixed(1)} °C`, tone: Math.abs(temp - 37) <= 0.6 ? 'ok' : 'warn' },
          { label: '占空比', value: `${Math.round(duty)}%`, tone: 'ok' },
        ],
        status: {
          tone: Math.abs(temp - 37) <= 0.6 ? 'ok' : 'warn',
          text:
            Math.abs(temp - 37) <= 0.6
              ? `完美恒温 ${temp.toFixed(1)} °C！当前 ${Math.round(duty)}% 占空比（平均 ${avgW} W）恰好抵消 ${ambient} °C 室温散热。`
              : `正在趋近平衡：当前 ${temp.toFixed(1)} °C（预计平衡温度 ${eqTemp.toFixed(1)} °C，目标 37.0 °C）。`,
        },
        parts: [
          { name: 'PWM 固态继电器', role: '高速脉冲占空比调制', status: `占空比 ${Math.round(duty)}%`, tone: 'ok', detail: '用平均热流精准平衡散热损失，告别大幅度温摆。' },
          { name: '100 W 孵化箱加热丝', role: '精密微热源', status: pulseOn ? '脉冲导通 (100 W)' : '脉冲间歇 (0 W)', tone: pulseOn ? 'warn' : 'idle', detail: `周期平均功率 ${avgW} W。` },
        ],
        maths: [
          {
            title: 'PWM 平均功率与热平衡',
            formula: 'P_avg = P_rated × Duty%',
            substitution: `P_avg = 100 W × ${Math.round(duty)}%`,
            result: `${avgW} W（抵消 ΔT = ${(37 - ambient).toFixed(0)} °C 散热）`,
          },
        ],
        goalsMet: [asBool(runtime, 'sawManualClose'), asBool(runtime, 'sawAutoLock'), asBool(runtime, 'sawColdAuto')],
        schematic: {
          archetype: 'incubator',
          badge: `${temp.toFixed(1)} °C · 占空比 ${Math.round(duty)}%`,
          liveOn: true,
          neutralOn: true,
          flowActive: pulseOn,
          voltageText: '230 V',
          currentText: `${(avgW / V_MAINS).toFixed(2)} A`,
          powerText: `${avgW} W`,
          extra: { duty, temp, pulseOn },
        },
        scene: {
          heating: pulseOn ? 0.9 : 0.15,
          tempNorm: (temp - 10) / 45,
          flowSpeed: pulseOn ? 0.9 : 0,
        },
      };
    },
  },

  /* 32. 电冰箱如何制冷 */
  {
    index: 32,
    chapterId: 'ch6',
    slug: 'fridge',
    title: '电冰箱如何制冷',
    subtitle: '反作用温控器驱动压缩机，把箱内热量“搬运”到箱外',
    lede: '冰箱并不是在“制造冷气”，而是一台反向工作的热泵！它的温控器逻辑正好与电暖器相反：温度高于 6 °C 时闭合启动压缩机，把冷媒压缩送往背部发热冷凝管散热，直到箱内降到 2 °C 再自动停机。',
    overview: {
      summary:
        '制冷循环四步曲：压缩机将低温冷媒压缩成高温高压气体 → 背部冷凝管向厨房散热液化（摸起来热乎乎的！） → 毛细管节流降压 → 箱内蒸发器剧烈吸热气化制冷。频繁开门会涌入热空气，迫使反作用温控器更频繁启动压缩机。',
      howToInteract:
        '点击「打开冰箱门」观察箱内温度迅速回升并触发压缩机启动，背部橙色冷凝管发热、箱内蓝色蒸发管制冷！',
      keyPoints: [
        '冰箱温控是“高温开、低温关”（反作用温控），正好与电暖器相反。',
        '冰箱并不是消灭热量，而是把箱内热量搬到了冰箱两侧和背部排出去。',
        '开门时间越长，热负荷越大，压缩机占空比和耗电量急剧攀升。',
      ],
    },
    goals: [
      '打开冰箱门引入暖空气，使箱温升破 6 °C 触发压缩机启动制冷',
      '关上冰箱门，让压缩机持续把箱内热量搬出直到降至 2 °C 自动停机',
      '观察背部冷凝管发红放热，理解冰箱“搬运热量”而非“凭空制冷”',
    ],
    controls: [
      { id: 'doorOpen', label: '冰箱门状态', kind: 'toggle', offLabel: '关紧保温', onLabel: '敞开冰箱门', tone: 'danger', quick: true },
      { id: 'targetC', label: '冷藏目标档位', kind: 'slider', min: 2, max: 7, step: 1, unit: '°C', quick: true },
    ],
    defaultControls: { doorOpen: false, targetC: 4 },
    initialRuntime: () => ({ temp: 4.2, compOn: false, sawStart: false, sawStop: false }),
    sceneType: 'fridge',
    simulate(controls, runtime, dt) {
      const door = asBool(controls, 'doorOpen');
      const target = asNum(controls, 'targetC', 4);
      let temp = asNum(runtime, 'temp', 4.2);
      let compOn = asBool(runtime, 'compOn', false);

      if (temp >= target + 1.8 && !compOn) {
        compOn = true;
        runtime.sawStart = true;
      } else if (temp <= target - 1.5 && compOn) {
        compOn = false;
        runtime.sawStop = true;
      }

      const heatLeak = door ? 2.4 : 0.25;
      const coolRate = compOn ? 1.55 : 0;
      temp = Math.max(0.5, Math.min(20, temp + (heatLeak - coolRate) * dt));
      runtime.temp = temp;
      runtime.compOn = compOn;

      const powerW = compOn ? 150 : 0;
      const currentA = powerW / V_MAINS;
      const cop = 2.8;
      const heatMovedW = Math.round(powerW * cop);

      return {
        voltageV: V_MAINS,
        currentA,
        powerW,
        energized: compOn,
        extraPills: [
          { label: '冷藏室', value: `${temp.toFixed(1)} °C`, tone: temp > target + 2 ? 'warn' : 'ok' },
          { label: '压缩机', value: compOn ? '制冷中' : '停机休眠', tone: compOn ? 'ok' : 'idle' },
        ],
        status: {
          tone: door ? 'danger' : compOn ? 'ok' : 'idle',
          text: door
            ? `冰箱门敞开！暖空气大量涌入（${temp.toFixed(1)} °C），压缩机拼命制冷却依然升温，请快关门！`
            : compOn
              ? `压缩机制冷中 (150 W)：每消耗 150 W 电能，从箱内搬走约 ${heatMovedW} W 热量并经背部冷凝管排出！`
              : `已冷至设定区 (${temp.toFixed(1)} °C)：反作用温控器断开，压缩机安静休眠省电。`,
        },
        parts: [
          { name: '反作用温控开关', role: '高温闭合 / 低温断开', status: compOn ? '超温触发制冷' : '达标断开', tone: compOn ? 'ok' : 'idle', detail: `启停区间 [${(target - 1.5).toFixed(1)} °C, ${(target + 1.8).toFixed(1)} °C]。` },
          { name: '150 W 热泵压缩机', role: '冷媒循环动力心脏', status: compOn ? `搬热 ${heatMovedW} W` : '停机', tone: compOn ? 'ok' : 'idle', detail: '能效比 COP ≈ 2.8，搬运的热量大于自身耗电。' },
        ],
        maths: [
          {
            title: '热泵搬运效率（性能系数 COP）',
            formula: 'Q_cool = P_elec × COP',
            substitution: `Q_cool = ${powerW} W × ${cop}`,
            result: `${heatMovedW} W 制冷搬热量`,
          },
        ],
        goalsMet: [asBool(runtime, 'sawStart'), asBool(runtime, 'sawStop'), compOn && !door],
        schematic: {
          archetype: 'fridge',
          badge: `${temp.toFixed(1)} °C · ${compOn ? '压缩机开' : '休眠'}`,
          liveOn: true,
          neutralOn: true,
          flowActive: compOn,
          fault: door,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(2)} A`,
          powerText: `${powerW} W`,
          extra: { temp, compOn, door },
        },
        scene: {
          heating: compOn ? 0.85 : 0.05,
          compressorSpeed: compOn ? 1.0 : 0,
          flowSpeed: compOn ? 0.9 : 0,
        },
      };
    },
  },

  /* 33. 空调如何制冷 */
  {
    index: 33,
    chapterId: 'ch6',
    slug: 'aircon',
    title: '空调如何制冷',
    subtitle: '定频满载启停冲击 vs 变频平滑调频节能',
    lede: '同样把卧室稳在 26 °C，为什么变频空调比定频空调更省电、更静音、温差更小？对比定频压缩机“全速开 → 急停”的锯齿冲击与变频器“按需低频巡航”的丝滑运行！',
    overview: {
      summary:
        '定频空调压缩机只能固定在 50 Hz 满功率（如 1200 W）启动或彻底停机（0 W），每次重启都会产生瞬时大启动电流且室内忽冷忽热。变频空调先将交流整流为直流，再由逆变电路合成 20–90 Hz 可变频率驱动压缩机，接近 26 °C 时自动降至低频（约 320 W）微风巡航。',
      howToInteract:
        '在「定频空调」与「变频空调」之间切换并调整目标温度，观察压缩机转速、电流波动与平稳控温差异。',
      keyPoints: [
        '定频空调只有 100% 和 0% 两档，频繁启停损耗大且室温锯齿波动。',
        '变频空调通过改变供电频率无级调节压缩机转速，达到设定温度后低频保冷极其省电。',
        '热泵空调同样遵循高 COP 原理（1 度电搬运 3.5–4.5 度热能）。',
      ],
    },
    goals: [
      '在「定频模式」下运行，观察压缩机在 1200 W 与 0 W 间剧烈启停',
      '切换为「变频模式」，观察室温接近目标时自动降频至低功率巡航',
      '把目标温度调至更舒适的 26 °C，对比低温 20 °C 时的显著省电效果',
    ],
    controls: [
      {
        id: 'acType',
        label: '压缩机驱动技术',
        kind: 'segmented',
        options: [
          { value: 'fixed', label: '老式定频 (启停式)' },
          { value: 'inverter', label: '现代变频 (无级调频)' },
        ],
        quick: true,
      },
      { id: 'setTemp', label: '空调设定温度', kind: 'slider', min: 18, max: 28, step: 1, unit: '°C', quick: true },
    ],
    defaultControls: { acType: 'fixed', setTemp: 24 },
    initialRuntime: () => ({ roomTemp: 30, fixedOn: true, sawFixedCycle: false, sawInverterLow: false }),
    sceneType: 'aircon',
    simulate(controls, runtime, dt) {
      const inverter = asStr(controls, 'acType', 'fixed') === 'inverter';
      const set = asNum(controls, 'setTemp', 24);
      let room = asNum(runtime, 'roomTemp', 30);
      let fixedOn = asBool(runtime, 'fixedOn', true);

      let freqHz = 0;
      let powerW = 0;
      if (!inverter) {
        if (room >= set + 1.2) fixedOn = true;
        else if (room <= set - 1.2) {
          fixedOn = false;
          runtime.sawFixedCycle = true;
        }
        freqHz = fixedOn ? 50 : 0;
        powerW = fixedOn ? 1200 : 20;
      } else {
        const diff = room - set;
        const demand = Math.max(0.22, Math.min(1.0, 0.25 + diff * 0.22));
        freqHz = Math.round(20 + demand * 55);
        powerW = Math.round(220 + demand * 980);
        if (Math.abs(diff) < 0.8 && powerW < 550) runtime.sawInverterLow = true;
      }

      const outdoorHeatGain = (34 - room) * 0.12;
      const coolEffect = (powerW / 1200) * 2.2;
      room = Math.max(16, Math.min(35, room + (outdoorHeatGain - coolEffect) * dt));
      runtime.roomTemp = room;
      runtime.fixedOn = fixedOn;

      const currentA = powerW / V_MAINS;
      const coolingW = Math.round(powerW * (inverter ? 4.1 : 3.1));

      return {
        voltageV: V_MAINS,
        currentA,
        powerW,
        energized: powerW > 50,
        extraPills: [
          { label: '室温', value: `${room.toFixed(1)} °C`, tone: Math.abs(room - set) < 1 ? 'ok' : 'warn' },
          { label: '频率', value: `${freqHz} Hz`, tone: inverter ? 'ok' : 'idle' },
        ],
        status: {
          tone: inverter ? 'ok' : fixedOn ? 'warn' : 'idle',
          text: inverter
            ? `变频丝滑控温：逆变输出 ${freqHz} Hz（功耗 ${powerW} W，制冷量 ${coolingW} W），室温稳贴 ${set} °C！`
            : fixedOn
              ? `定频满载冲刺 (50 Hz / 1200 W)：降到 ${(set - 1.2).toFixed(1)} °C 后将整机急停。`
              : `定频压缩机停机：室温正在回升，超过 ${(set + 1.2).toFixed(1)} °C 后再次大电流重启。`,
        },
        parts: [
          { name: inverter ? '变频逆变驱动器' : '定频启停继电器', role: '压缩机调速策略', status: `${freqHz} Hz (${powerW} W)`, tone: inverter ? 'ok' : 'warn', detail: inverter ? '平滑匹配房间实时热负荷，避免启停冲击。' : '仅支持满速/停机两态。' },
          { name: '热泵制冷量输出', role: '室内吸热 → 室外排热', status: `${coolingW} W 冷量`, tone: 'ok', detail: `教学模型假设能效比 COP = ${inverter ? '4.1' : '3.1'}。` },
        ],
        maths: [
          {
            title: '空调能效比与省电计算',
            formula: 'Q_cooling = P_input × COP',
            substitution: `Q = ${powerW} W × ${inverter ? 4.1 : 3.1}`,
            result: `${coolingW} W 制冷量 (${currentA.toFixed(2)} A)`,
          },
        ],
        goalsMet: [asBool(runtime, 'sawFixedCycle'), asBool(runtime, 'sawInverterLow'), set >= 26 && inverter],
        schematic: {
          archetype: 'aircon',
          badge: `${inverter ? '变频' : '定频'} ${freqHz} Hz · ${room.toFixed(1)} °C`,
          liveOn: true,
          neutralOn: true,
          flowActive: powerW > 50,
          voltageText: '230 V',
          currentText: `${currentA.toFixed(1)} A`,
          powerText: `${powerW} W`,
          extra: { inverter, freqHz, room, set },
        },
        scene: {
          heating: powerW / 1200,
          compressorSpeed: freqHz / 50,
          flowSpeed: powerW / 900,
        },
      };
    },
  },
];
