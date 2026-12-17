import type { ChapterMeta, LessonDefinition } from '@/types/lesson';
import { CHAPTER_1_LESSONS } from './ch01-basics';
import { CHAPTER_2_LESSONS } from './ch02-house';
import { CHAPTER_3_LESSONS } from './ch03-board';
import { CHAPTER_4_LESSONS } from './ch04-lighting';
import { CHAPTER_5_LESSONS } from './ch05-motors';
import { CHAPTER_6_LESSONS } from './ch06-thermal';
import { CHAPTER_7_LESSONS } from './ch07-power';

export const CHAPTERS: ChapterMeta[] = [
  { id: 'ch1', number: 1, title: '基础电路入门', subtitle: '回路、串并联、三脚插头与插线板限流' },
  { id: 'ch2', number: 2, title: '走进家庭线路', subtitle: '进户总线、吸顶灯开关回线、插座扩展与电度表' },
  { id: 'ch3', number: 3, title: '配电箱探秘', subtitle: '配电箱、三类故障、保险丝、空开、漏保与保护接地' },
  { id: 'ch4', number: 4, title: '照明与开关控制', subtitle: '双控、三控中途开关、延时灯、PIR 感应与调光' },
  { id: 'ch5', number: 5, title: '电机与变压器', subtitle: '电磁铁、直流电机、风扇调速、水箱、电动门、变压器与门铃' },
  { id: 'ch6', number: 6, title: '电热与温控器', subtitle: '双金属温控、烤面包机、热水器、恒温孵化箱、冰箱与空调' },
  { id: 'ch7', number: 7, title: '新能源与备用电源', subtitle: '太阳能庭院灯、屋顶光伏并网、停电 UPS 与互锁发电机' },
];

const DYNAMIC_SLUGS = new Set([
  'read-meter',
  'fuse',
  'trip-switch',
  'timer-switch',
  'water-tank',
  'gate',
  'thermostat',
  'toaster',
  'hot-water',
  'incubator',
  'fridge',
  'aircon',
  'solar-lamp',
  'solar-roof',
  'power-cut',
]);

const CUTAWAY_SLUGS = new Set([
  'wire-a-plug',
  'fuse',
  'trip-switch',
  'rcd',
  'fan-speed',
  'water-tank',
  'fridge',
  'aircon',
]);

const rawLessons: LessonDefinition[] = [
  ...CHAPTER_1_LESSONS,
  ...CHAPTER_2_LESSONS,
  ...CHAPTER_3_LESSONS,
  ...CHAPTER_4_LESSONS,
  ...CHAPTER_5_LESSONS,
  ...CHAPTER_6_LESSONS,
  ...CHAPTER_7_LESSONS,
];

export const ALL_LESSONS: LessonDefinition[] = rawLessons.map((lesson) => ({
  ...lesson,
  dynamicSim: lesson.dynamicSim ?? DYNAMIC_SLUGS.has(lesson.slug),
  supportsCutaway: lesson.supportsCutaway ?? CUTAWAY_SLUGS.has(lesson.slug),
  question: lesson.question ?? `思考：${lesson.subtitle}背后的电学原理是什么？`,
  takeaway: lesson.takeaway ?? lesson.overview.keyPoints[0],
}));

export const LESSON_MAP = new Map<string, LessonDefinition>(
  ALL_LESSONS.map((lesson) => [lesson.slug, lesson]),
);

export function getLessonBySlug(slug: string | null | undefined): LessonDefinition {
  if (slug && LESSON_MAP.has(slug)) {
    return LESSON_MAP.get(slug)!;
  }
  return ALL_LESSONS[0];
}
