import type { ControlState, RuntimeState } from '@/types/lesson';

export const V_MAINS = 230;

export function asBool(obj: ControlState | RuntimeState, key: string, fallback = false): boolean {
  const v = obj[key];
  return typeof v === 'boolean' ? v : fallback;
}

export function asNum(obj: ControlState | RuntimeState, key: string, fallback = 0): number {
  const v = obj[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

export function asStr(obj: ControlState | RuntimeState, key: string, fallback = ''): string {
  const v = obj[key];
  return typeof v === 'string' ? v : fallback;
}

export function fmtCurrent(amps: number): string {
  if (amps < 0.0005) return '0.00 A';
  if (amps < 1) return `${Math.round(amps * 1000)} mA`;
  return `${amps.toFixed(2)} A`;
}

export function fmtPower(watts: number): string {
  if (watts >= 1000) return `${(watts / 1000).toFixed(2)} kW`;
  return `${Math.round(watts)} W`;
}
