import { describe, expect, it } from 'vitest';
import { ALL_LESSONS, CHAPTERS, getLessonBySlug } from '@/lessons';

describe('Curriculum Registry & Copy Integrity (7 Chapters, 37 Lessons)', () => {
  it('registers exactly 7 chapters and 37 sequential lessons with unique slugs and teaching hooks', () => {
    expect(CHAPTERS).toHaveLength(7);
    expect(ALL_LESSONS).toHaveLength(37);

    const slugs = new Set<string>();
    const chapterIds = new Set(CHAPTERS.map((c) => c.id));

    ALL_LESSONS.forEach((lesson, idx) => {
      expect(lesson.index).toBe(idx + 1);
      expect(chapterIds.has(lesson.chapterId)).toBe(true);
      expect(slugs.has(lesson.slug)).toBe(false);
      slugs.add(lesson.slug);
      expect(lesson.title.length).toBeGreaterThan(0);
      expect(lesson.question && lesson.question.length > 0).toBe(true);
      expect(lesson.takeaway && lesson.takeaway.length > 0).toBe(true);
      expect(lesson.goals).toHaveLength(3);
      expect(lesson.controls.length).toBeGreaterThan(0);
    });
  });

  it('separates static and dynamic lessons for zero-idle-CPU performance', () => {
    expect(getLessonBySlug('light-a-lamp').dynamicSim).toBe(false);
    expect(getLessonBySlug('second-lamp').dynamicSim).toBe(false);
    expect(getLessonBySlug('fan-speed').dynamicSim).toBe(false);
    expect(getLessonBySlug('read-meter').dynamicSim).toBe(true);
    expect(getLessonBySlug('trip-switch').dynamicSim).toBe(true);
    expect(getLessonBySlug('water-tank').dynamicSim).toBe(true);
    expect(getLessonBySlug('solar-roof').dynamicSim).toBe(true);
  });

  it('simulates all 37 lessons cleanly without NaN, Infinity, or misleading measured-data wording', () => {
    for (const lesson of ALL_LESSONS) {
      const controls = { ...lesson.defaultControls };
      const runtime = lesson.initialRuntime ? lesson.initialRuntime() : {};
      for (let step = 0; step < 8; step++) {
        const snap = lesson.simulate(controls, runtime, 0.25, step * 0.25);
        expect(Number.isFinite(snap.voltageV)).toBe(true);
        expect(Number.isFinite(snap.currentA)).toBe(true);
        expect(Number.isFinite(snap.powerW)).toBe(true);
        expect(snap.parts.length).toBeGreaterThan(0);
        expect(snap.maths.length).toBeGreaterThan(0);
        expect(snap.goalsMet).toHaveLength(3);
        expect(snap.schematic.archetype).toBeTruthy();
        for (const p of snap.parts) {
          expect(p.detail).not.toContain('实测');
        }
      }
    }
  });
});

describe('Flagship Lesson Acceptance Verification (Lesson 2 & Lesson 23)', () => {
  it('Lesson 2 (second-lamp): verifies ALL 8 combinations of topology x bulbA x bulbB', () => {
    const l = getLessonBySlug('second-lamp');
    const matrix: Array<{
      topology: 'series' | 'parallel';
      bulbA: boolean;
      bulbB: boolean;
      expectedPowerW: number;
      expectedLitA: boolean;
      expectedLitB: boolean;
    }> = [
      { topology: 'series', bulbA: true, bulbB: true, expectedPowerW: 30, expectedLitA: true, expectedLitB: true },
      { topology: 'series', bulbA: false, bulbB: true, expectedPowerW: 0, expectedLitA: false, expectedLitB: false },
      { topology: 'series', bulbA: true, bulbB: false, expectedPowerW: 0, expectedLitA: false, expectedLitB: false },
      { topology: 'series', bulbA: false, bulbB: false, expectedPowerW: 0, expectedLitA: false, expectedLitB: false },
      { topology: 'parallel', bulbA: true, bulbB: true, expectedPowerW: 120, expectedLitA: true, expectedLitB: true },
      { topology: 'parallel', bulbA: false, bulbB: true, expectedPowerW: 60, expectedLitA: false, expectedLitB: true },
      { topology: 'parallel', bulbA: true, bulbB: false, expectedPowerW: 60, expectedLitA: true, expectedLitB: false },
      { topology: 'parallel', bulbA: false, bulbB: false, expectedPowerW: 0, expectedLitA: false, expectedLitB: false },
    ];

    for (const c of matrix) {
      const snap = l.simulate({ topology: c.topology, bulbA: c.bulbA, bulbB: c.bulbB }, {}, 0, 0);
      expect(snap.powerW).toBe(c.expectedPowerW);
      expect(Number(snap.scene.brightA) > 0).toBe(c.expectedLitA);
      expect(Number(snap.scene.brightB) > 0).toBe(c.expectedLitB);
    }
  });

  it('Lesson 23 (fan-speed): verifies all 4 gears, cutaway flag, and all 3 goals', () => {
    const l = getLessonBySlug('fan-speed');
    expect(l.supportsCutaway).toBe(true);
    const rt = l.initialRuntime!();

    const g0 = l.simulate({ gear: '0' }, rt, 0, 0);
    expect(g0.voltageV).toBe(0);
    expect(g0.powerW).toBe(0);
    expect(g0.scene.gear).toBe(0);

    const g1 = l.simulate({ gear: '1' }, rt, 0, 0);
    expect(g1.voltageV).toBe(140);
    expect(g1.powerW).toBe(24);
    expect(g1.goalsMet[0]).toBe(true);

    const g2 = l.simulate({ gear: '2' }, rt, 0, 0);
    expect(g2.voltageV).toBe(185);
    expect(g2.powerW).toBe(40);
    expect(g2.goalsMet[1]).toBe(true);

    const g3 = l.simulate({ gear: '3' }, rt, 0, 0);
    expect(g3.voltageV).toBe(230);
    expect(g3.powerW).toBe(58);
    expect(g3.goalsMet).toEqual([true, true, true]);
  });
});

describe('Key Physics Invariants Across All 7 Chapters', () => {
  it('Lesson 1 (light-a-lamp): Ohm law & sequential 3-goal flow', () => {
    const l = getLessonBySlug('light-a-lamp');
    const rt = l.initialRuntime!();
    const off = l.simulate({ liveConnected: false, neutralConnected: false, switchClosed: false }, rt, 0, 0);
    expect(off.powerW).toBe(0);
    expect(off.goalsMet).toEqual([false, false, false]);

    const lit = l.simulate({ liveConnected: true, neutralConnected: true, switchClosed: true }, rt, 0, 0);
    expect(lit.voltageV).toBe(230);
    expect(lit.powerW).toBe(60);
    expect(lit.currentA).toBeCloseTo(60 / 230, 3);
    expect(lit.goalsMet).toEqual([true, true, false]);

    const cut = l.simulate({ liveConnected: true, neutralConnected: true, switchClosed: false }, rt, 0, 0);
    expect(cut.powerW).toBe(0);
    expect(cut.goalsMet[2]).toBe(true);
  });

  it('Lesson 4 (lead-load): Trips when appliances overload 13 A lead', () => {
    const l = getLessonBySlug('lead-load');
    const safe = l.simulate({ kettle: true, heater: false, toaster: false }, {}, 0, 0);
    expect(safe.fault).toBe(false);
    expect(safe.powerW).toBe(2000);

    const trip = l.simulate({ kettle: true, heater: true, toaster: true }, {}, 0, 0);
    expect(trip.fault).toBe(true);
    expect(trip.powerW).toBe(0);
  });

  it('Lesson 12 (trip-switch): Thermal overload trip & magnetic short-circuit trip', () => {
    const l = getLessonBySlug('trip-switch');
    const rt = l.initialRuntime!();
    const controls = { loadAmps: 30 };
    let snap = l.simulate(controls, rt, 0.5, 0);
    for (let i = 0; i < 10; i++) {
      snap = l.simulate(controls, rt, 0.5, i * 0.5);
    }
    expect(snap.fault).toBe(true);
    expect(snap.goalsMet[0]).toBe(true);

    l.onAction!('resetMcb', controls, rt);
    l.onAction!('shortBurst', controls, rt);
    snap = l.simulate({ loadAmps: 10 }, rt, 0.1, 6);
    expect(snap.fault).toBe(true);
    expect(snap.goalsMet[1]).toBe(true);
  });

  it('Lesson 13 (rcd): Trips at >= 30 mA earth leakage and via Test button', () => {
    const l = getLessonBySlug('rcd');
    const rt = l.initialRuntime!();
    const tripped = l.simulate({ leakMa: 35 }, rt, 0, 0);
    expect(tripped.energized).toBe(false);
    expect(tripped.goalsMet[1]).toBe(true);

    l.onAction!('resetRcd', { leakMa: 0 }, rt);
    l.onAction!('pressTest', { leakMa: 0 }, rt);
    const tested = l.simulate({ leakMa: 0 }, rt, 0, 0);
    expect(tested.energized).toBe(false);
    expect(tested.goalsMet[2]).toBe(true);
  });

  it('Lesson 15 (trip-hunt): Isolating faulty kitchen branch c3 restores power', () => {
    const l = getLessonBySlug('trip-hunt');
    const rt = l.initialRuntime!();
    l.onAction!('tryResetRcd', { c1: false, c2: false, c3: false, c4: false }, rt);
    let snap = l.simulate({ c1: false, c2: false, c3: false, c4: false }, rt, 0, 0);
    expect(snap.goalsMet[0]).toBe(true);
    snap = l.simulate({ c1: true, c2: true, c3: true, c4: true }, rt, 0, 0);
    expect(snap.goalsMet[1]).toBe(true);
    l.onAction!('tryResetRcd', { c1: true, c2: true, c3: false, c4: true }, rt);
    snap = l.simulate({ c1: true, c2: true, c3: false, c4: true }, rt, 0, 0);
    expect(snap.goalsMet[2]).toBe(true);
    expect(snap.powerW).toBe(1960);
  });

  it('Lesson 16 & 17 (two-way & three-switches): Parity flipping works on every switch', () => {
    const two = getLessonBySlug('two-way');
    expect(two.simulate({ sw1: false, sw2: false }, {}, 0, 0).energized).toBe(true);
    expect(two.simulate({ sw1: true, sw2: false }, {}, 0, 0).energized).toBe(false);
    expect(two.simulate({ sw1: true, sw2: true }, {}, 0, 0).energized).toBe(true);

    const three = getLessonBySlug('three-switches');
    const base = three.simulate({ sw1: false, swMid: false, sw3: false }, {}, 0, 0).energized;
    expect(three.simulate({ sw1: true, swMid: false, sw3: false }, {}, 0, 0).energized).toBe(!base);
    expect(three.simulate({ sw1: false, swMid: true, sw3: false }, {}, 0, 0).energized).toBe(!base);
    expect(three.simulate({ sw1: false, swMid: false, sw3: true }, {}, 0, 0).energized).toBe(!base);
  });

  it('Lesson 26 (transformer): Obeys turns ratio on AC and outputs 0 V on DC', () => {
    const l = getLessonBySlug('transformer');
    const rt = l.initialRuntime!();
    expect(l.simulate({ sourceType: 'ac', n2: 200 }, rt, 0, 0).voltageV).toBe(115);
    expect(l.simulate({ sourceType: 'dc', n2: 200 }, rt, 0, 0).voltageV).toBe(0);
  });

  it('Lesson 37 (generator): Interlock protects grid while bypass triggers backfeed danger', () => {
    const l = getLessonBySlug('generator');
    const rt = l.initialRuntime!();
    const safeGen = l.simulate({ gridUp: false, source: 'generator', genRunning: true, unsafeBypass: false }, rt, 0, 0);
    expect(safeGen.energized).toBe(true);
    expect(safeGen.fault).toBe(false);

    const danger = l.simulate({ gridUp: false, source: 'grid', genRunning: true, unsafeBypass: true }, rt, 0, 0);
    expect(danger.fault).toBe(true);
    expect(danger.goalsMet[1]).toBe(true);
  });
});
