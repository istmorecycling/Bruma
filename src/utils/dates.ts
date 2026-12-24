import { format, parseISO, subDays } from 'date-fns';
import { es } from 'date-fns/locale';

export function getTodayKey(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function getDateKeyOffset(daysAgo: number): string {
  return format(subDays(new Date(), daysAgo), 'yyyy-MM-dd');
}

export function formatLongDate(dateKey: string): string {
  try {
    return format(parseISO(dateKey), "EEEE d 'de' MMMM", { locale: es });
  } catch {
    return dateKey;
  }
}

export function formatShortDate(dateKey: string): string {
  try {
    return format(parseISO(dateKey), 'd MMM', { locale: es });
  } catch {
    return dateKey;
  }
}

export function formatCurrentClock(): string {
  return format(new Date(), 'HH:mm');
}

export function timeStrToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTimeStr(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getNextReminderSlot(
  startTime: string,
  endTime: string,
  intervalMinutes: number,
  now: Date = new Date(),
): { timeLabel: string; minutesAway: number; activeNow: boolean } {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const startMin = timeStrToMinutes(startTime);
  const endMin = timeStrToMinutes(endTime);
  const step = Math.max(15, intervalMinutes);

  if (nowMin < startMin) {
    return {
      timeLabel: startTime,
      minutesAway: startMin - nowMin,
      activeNow: false,
    };
  }

  if (nowMin > endMin) {
    return {
      timeLabel: `Mañana ${startTime}`,
      minutesAway: 1440 - nowMin + startMin,
      activeNow: false,
    };
  }

  const elapsed = nowMin - startMin;
  const slotsPassed = Math.floor(elapsed / step);
  const nextMin = startMin + (slotsPassed + 1) * step;

  if (nextMin > endMin) {
    return {
      timeLabel: `Mañana ${startTime}`,
      minutesAway: 1440 - nowMin + startMin,
      activeNow: false,
    };
  }

  return {
    timeLabel: minutesToTimeStr(nextMin),
    minutesAway: Math.max(0, nextMin - nowMin),
    activeNow: true,
  };
}

export function formatMinutesAway(minutes: number): string {
  if (minutes <= 0) return 'Ahora';
  if (minutes < 60) return `en ${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `en ${h} h` : `en ${h} h ${m} min`;
}

export function formatIntervalLabel(intervalMinutes: number): string {
  if (intervalMinutes < 60) return `Cada ${intervalMinutes} min`;
  const h = intervalMinutes / 60;
  if (Number.isInteger(h)) {
    return h === 1 ? 'Cada 1 hora' : `Cada ${h} horas`;
  }
  const wholeH = Math.floor(intervalMinutes / 60);
  const remM = intervalMinutes % 60;
  return `Cada ${wholeH} h ${remM} min`;
}
