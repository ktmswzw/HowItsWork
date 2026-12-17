import type { SceneController } from '@/types/lesson';
import { buildCh1to3Scene } from './scenesPart1';
import { buildCh4to7Scene } from './scenesPart2';

export function buildLessonScene(sceneType: string): SceneController {
  const scene = buildCh1to3Scene(sceneType) ?? buildCh4to7Scene(sceneType);
  if (scene) return scene;
  // Fallback to Lesson 1 scene if an unknown sceneType is ever requested
  return buildCh1to3Scene('light-a-lamp')!;
}
