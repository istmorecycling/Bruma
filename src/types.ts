import type { Timestamp } from 'firebase/firestore';

export type AppSection = 'overview' | 'diary' | 'charts' | 'reminders' | 'tips';

export type TriggerKey =
  | 'dry_environment'
  | 'screens'
  | 'poor_sleep'
  | 'stress'
  | 'ac_travel'
  | 'low_hydration'
  | 'weather_change'
  | 'physical_effort';

export type ReminderCategory =
  | 'hydration'
  | 'eye_drops'
  | 'saliva_substitute'
  | 'visual_rest';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPreferences {
  uid: string;
  dailyWaterGoal: number;
  dailyEyeDropsGoal: number;
  dailySalivaGoal: number;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  savedTipIds: string[];
  seededDemo: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SymptomLog {
  uid: string;
  date: string; // YYYY-MM-DD
  ocularDryness: number; // 0-10
  oralDryness: number; // 0-10
  fatigue: number; // 0-10
  jointPain: number; // 0-10
  triggers: TriggerKey[];
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DailyCareLog {
  uid: string;
  date: string; // YYYY-MM-DD
  waterGlasses: number; // 0-40
  eyeDropsCount: number; // 0-40
  salivaCount: number; // 0-40
  lastWaterAt: string;
  lastEyeDropsAt: string;
  lastSalivaAt: string;
  completedReminderIds: string[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CareReminder {
  uid: string;
  id: string;
  title: string;
  category: ReminderCategory;
  intervalMinutes: number; // 15-720
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  notes: string;
  enabled: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PracticalTip {
  id: string;
  category: 'ocular' | 'oral' | 'fatigue' | 'environment';
  title: string;
  summary: string;
  steps: string[];
  frequency: string;
  whenToConsult?: string;
}

export const TRIGGER_OPTIONS: { key: TriggerKey; label: string }[] = [
  { key: 'dry_environment', label: 'Ambiente seco' },
  { key: 'screens', label: 'Pantallas prolongadas' },
  { key: 'poor_sleep', label: 'Poco descanso' },
  { key: 'stress', label: 'Estrés' },
  { key: 'ac_travel', label: 'Aire acondicionado o viaje' },
  { key: 'low_hydration', label: 'Poca hidratación' },
  { key: 'weather_change', label: 'Cambio de clima' },
  { key: 'physical_effort', label: 'Esfuerzo físico' },
];

export const REMINDER_CATEGORY_LABELS: Record<ReminderCategory, string> = {
  hydration: 'Hidratación frecuente',
  eye_drops: 'Lágrimas artificiales',
  saliva_substitute: 'Sustituto salival',
  visual_rest: 'Pausa visual',
};

export const REMINDER_CATEGORY_SHORT: Record<ReminderCategory, string> = {
  hydration: 'Hidratación',
  eye_drops: 'Gotas oculares',
  saliva_substitute: 'Sustituto salival',
  visual_rest: 'Pausa visual',
};

export function severityLabel(score: number): string {
  if (score <= 2) return 'Leve';
  if (score <= 5) return 'Moderada';
  if (score <= 7) return 'Intensa';
  return 'Muy intensa';
}

export function calculateEsspriEstimate(log: Pick<SymptomLog, 'ocularDryness' | 'oralDryness' | 'fatigue' | 'jointPain'>): number {
  const avgDryness = (log.ocularDryness + log.oralDryness) / 2;
  return Number(((avgDryness + log.fatigue + log.jointPain) / 3).toFixed(1));
}
