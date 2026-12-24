import type { ReminderCategory, TriggerKey } from '../types';

export const ALLOWED_TRIGGERS: readonly TriggerKey[] = [
  'dry_environment',
  'screens',
  'poor_sleep',
  'stress',
  'ac_travel',
  'low_hydration',
  'weather_change',
  'physical_effort',
];

export const ALLOWED_CATEGORIES: readonly ReminderCategory[] = [
  'hydration',
  'eye_drops',
  'saliva_substitute',
  'visual_rest',
];

export const ALLOWED_TIP_IDS: readonly string[] = [
  'tip-ocular-preservative-free',
  'tip-ocular-20-20-20',
  'tip-ocular-warm-compress',
  'tip-ocular-wraparound',
  'tip-oral-small-sips',
  'tip-oral-xylitol',
  'tip-oral-gel-night',
  'tip-oral-hygiene',
  'tip-fatigue-pacing',
  'tip-fatigue-morning-stiffness',
  'tip-env-humidifier',
  'tip-env-consultation-prep',
];

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const DATE_PATTERN = /^(19|20)[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;
const TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export function clampScore(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(10, Math.round(val)));
}

export function clampCount(val: number, max = 40): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(max, Math.round(val)));
}

export function clampGoal(val: number): number {
  if (!Number.isFinite(val)) return 1;
  return Math.max(1, Math.min(24, Math.round(val)));
}

export function clampInterval(val: number): number {
  if (!Number.isFinite(val)) return 60;
  return Math.max(15, Math.min(720, Math.round(val)));
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeTriggers(triggers: TriggerKey[]): TriggerKey[] {
  const unique = Array.from(new Set(triggers)).filter((t) => ALLOWED_TRIGGERS.includes(t));
  return unique.slice(0, 8);
}

export function sanitizeTipIds(ids: string[]): string[] {
  const unique = Array.from(new Set(ids)).filter((id) => ALLOWED_TIP_IDS.includes(id));
  return unique.slice(0, 30);
}

export function isValidDateStr(value: string): boolean {
  return DATE_PATTERN.test(value);
}

export function isValidTimeStr(value: string): boolean {
  if (!TIME_PATTERN.test(value)) return false;
  const [h, m] = value.split(':').map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

export function isValidId(value: string): boolean {
  return value.length >= 1 && value.length <= 128 && ID_PATTERN.test(value);
}

export function makeSafeReminderId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `rem_${Date.now().toString(36)}_${rand}`;
}
