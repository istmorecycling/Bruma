import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  Droplets,
  Eye,
  Minus,
  Plus,
  Sparkles,
} from 'lucide-react';
import type {
  AppSection,
  CareReminder,
  DailyCareLog,
  SymptomLog,
  UserPreferences,
} from '../types';
import { calculateEsspriEstimate, REMINDER_CATEGORY_SHORT, severityLabel } from '../types';
import {
  formatIntervalLabel,
  formatLongDate,
  formatMinutesAway,
  getNextReminderSlot,
  getTodayKey,
} from '../utils/dates';
import { PRACTICAL_TIPS, TIP_CATEGORY_LABELS } from '../data/tips';

interface OverviewViewProps {
  userName: string;
  logs: SymptomLog[];
  todayCare: DailyCareLog;
  preferences: UserPreferences;
  reminders: CareReminder[];
  seeding: boolean;
  onNavigate: (section: AppSection) => void;
  onAdjustCare: (
    field: 'waterGlasses' | 'eyeDropsCount' | 'salivaCount',
    nextValue: number,
    reminderId?: string,
  ) => Promise<void>;
  onSeedSample: () => Promise<void>;
}

const HERO_IMAGE = '/src/assets/images/hero_mist_wellness_1798082950891.jpg';

export function OverviewView({
  userName,
  logs,
  todayCare,
  preferences,
  reminders,
  seeding,
  onNavigate,
  onAdjustCare,
  onSeedSample,
}: OverviewViewProps) {
  const [heroFailed, setHeroFailed] = useState(false);
  const [busyField, setBusyField] = useState<string | null>(null);
  const todayKey = getTodayKey();
  const todayLog = logs.find((l) => l.date === todayKey) ?? null;
  const latestLog = todayLog ?? (logs.length > 0 ? logs[logs.length - 1] : null);

  const activeReminders = useMemo(
    () =>
      reminders
        .filter((r) => r.enabled)
        .map((r) => ({
          reminder: r,
          slot: getNextReminderSlot(r.startTime, r.endTime, r.intervalMinutes),
        }))
        .sort((a, b) => a.slot.minutesAway - b.slot.minutesAway)
        .slice(0, 3),
    [reminders],
  );

  // Pick a calm daily tip deterministically based on day of year
  const tipOfDay = useMemo(() => {
    const dayNum = Math.floor(Date.now() / 86400000);
    return PRACTICAL_TIPS[dayNum % PRACTICAL_TIPS.length];
  }, []);

  const firstName = userName.split(' ')[0] || 'Paciente';

  const handleAdjust = async (
    field: 'waterGlasses' | 'eyeDropsCount' | 'salivaCount',
    nextVal: number,
  ) => {
    setBusyField(field);
    try {
      await onAdjustCare(field, nextVal);
    } finally {
      setBusyField(null);
    }
  };

  const careItems = [
    {
      field: 'waterGlasses' as const,
      label: 'Vasos de agua',
      hint: '250 ml · sorbos frecuentes',
      count: todayCare.waterGlasses,
      goal: preferences.dailyWaterGoal,
      lastAt: todayCare.lastWaterAt,
      accent: 'bg-[#0E7490]',
      icon: Droplets,
    },
    {
      field: 'eyeDropsCount' as const,
      label: 'Lágrimas artificiales',
      hint: 'Aplicaciones registradas hoy',
      count: todayCare.eyeDropsCount,
      goal: preferences.dailyEyeDropsGoal,
      lastAt: todayCare.lastEyeDropsAt,
      accent: 'bg-[#0F766E]',
      icon: Eye,
    },
    {
      field: 'salivaCount' as const,
      label: 'Sustituto salival',
      hint: 'Spray, gel o enjuague suave',
      count: todayCare.salivaCount,
      goal: preferences.dailySalivaGoal,
      lastAt: todayCare.lastSalivaAt,
      accent: 'bg-slate-700',
      icon: Check,
    },
  ];

  const metricCells = latestLog
    ? [
        {
          label: 'Sequedad ocular',
          value: latestLog.ocularDryness,
          color: 'text-[#0E7490]',
        },
        {
          label: 'Sequedad bucal',
          value: latestLog.oralDryness,
          color: 'text-[#0F766E]',
        },
        {
          label: 'Fatiga',
          value: latestLog.fatigue,
          color: 'text-[#B45309]',
        },
        {
          label: 'Dolor articular',
          value: latestLog.jointPain,
          color: 'text-[#B91C1C]',
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      {/* Greeting Header Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500 capitalize">
              {formatLongDate(todayKey)}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              Hola, {firstName}. ¿Cómo te sientes hoy?
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-[60ch] leading-relaxed">
              {todayLog
                ? `Ya completaste tu registro de hoy con un índice medio estimado de ${calculateEsspriEstimate(todayLog)} sobre 10. Puedes actualizarlo cuando quieras.`
                : 'Aún no has registrado tus síntomas de hoy. Tomarte un minuto ayuda a seguir tu evolución y preparar tus consultas médicas.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('diary')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {todayLog ? 'Editar registro de hoy' : 'Registrar síntomas de hoy'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('charts')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Ver evolución
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 min-h-[180px] bg-slate-100 relative">
          {!heroFailed ? (
            <img
              src={HERO_IMAGE}
              alt="Agua fresca con gotas de condensación junto a ventana luminosa"
              referrerPolicy="no-referrer"
              onError={() => setHeroFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-cyan-50 to-slate-200" />
          )}
        </div>
      </section>

      {/* Latest symptom snapshot or calm empty state */}
      {latestLog ? (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Último registro de síntomas
              </h2>
              <p className="text-xs text-slate-500">
                {todayLog ? 'Hoy' : latestLog.date} · Escala de 0 (ninguno) a 10 (máximo) · Índice
                medio ESSPRI estimado:{' '}
                <span className="font-mono tabular-nums text-slate-800 font-medium">
                  {calculateEsspriEstimate(latestLog)}/10
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('charts')}
              className="text-sm font-medium text-[#0E7490] hover:text-[#155E75] transition-colors whitespace-nowrap"
            >
              Ver gráficos
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
            {metricCells.map((item) => (
              <div key={item.label} className="p-6 flex flex-col gap-1">
                <span className="text-xs font-medium text-slate-500">{item.label}</span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span
                    className={`text-3xl font-semibold font-mono tabular-nums ${item.color}`}
                  >
                    {item.value}
                  </span>
                  <span className="text-sm font-mono tabular-nums text-slate-400">/10</span>
                </div>
                <span className="text-xs text-slate-600">{severityLabel(item.value)}</span>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="bg-white border border-slate-200 rounded-xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Comienza tu seguimiento personal
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Todavía no tienes registros guardados. Puedes registrar tu primer día ahora o cargar
              7 días de ejemplo para explorar cómo lucen los gráficos y los recordatorios.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('diary')}
              className="px-4 py-2.5 text-sm font-medium text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg transition-colors whitespace-nowrap"
            >
              Registrar mi primer día
            </button>
            <button
              type="button"
              onClick={() => void onSeedSample()}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              {seeding ? 'Cargando ejemplo...' : 'Cargar 7 días de ejemplo'}
            </button>
          </div>
        </section>
      )}

      {/* Today's care counters */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Autocuidado de hoy</h2>
            <p className="text-xs text-slate-500">
              Pulsa + para anotar cada vaso de agua, gota ocular o sustituto salival.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('reminders')}
            className="text-sm font-medium text-[#0E7490] hover:text-[#155E75] transition-colors whitespace-nowrap"
          >
            Configurar metas
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {careItems.map((item) => {
            const pct = Math.min(100, Math.round((item.count / Math.max(1, item.goal)) * 100));
            const Icon = item.icon;
            return (
              <div
                key={item.field}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Icon className="w-4 h-4 text-[#0E7490]" aria-hidden="true" />
                      <span>{item.label}</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {item.lastAt ? `Última vez: ${item.lastAt}` : item.hint}
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <span className="text-xl font-semibold text-slate-900">{item.count}</span>
                    <span className="text-sm text-slate-400"> / {item.goal}</span>
                  </div>
                </div>

                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${item.accent} transition-transform origin-left duration-200`}
                    style={{ transform: `scaleX(${pct / 100})` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-slate-500 tabular-nums">
                    {pct >= 100 ? 'Meta alcanzada' : `${pct} % del objetivo`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Restar ${item.label}`}
                      disabled={item.count <= 0 || busyField === item.field}
                      onClick={() => void handleAdjust(item.field, item.count - 1)}
                      className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Sumar ${item.label}`}
                      disabled={item.count >= 40 || busyField === item.field}
                      onClick={() => void handleAdjust(item.field, item.count + 1)}
                      className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-[#0E7490] hover:bg-[#155E75] text-white disabled:opacity-40 transition-colors"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-column split: Next reminders + Tip of the day */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#0E7490]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-slate-900">Próximos recordatorios</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reminders')}
                className="text-sm font-medium text-[#0E7490] hover:text-[#155E75] whitespace-nowrap"
              >
                Gestionar todos
              </button>
            </div>

            {activeReminders.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {activeReminders.map(({ reminder, slot }) => (
                  <li key={reminder.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {reminder.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {REMINDER_CATEGORY_SHORT[reminder.category]} ·{' '}
                        {formatIntervalLabel(reminder.intervalMinutes)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-mono tabular-nums font-medium text-slate-900">
                        {slot.timeLabel}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {formatMinutesAway(slot.minutesAway)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-600 py-4 leading-relaxed">
                Aún no tienes recordatorios activos. Añade avisos rápidos de hidratación, lágrimas
                artificiales o sustituto salival desde la sección de Recordatorios.
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <p className="text-xs text-[#0E7490] font-medium">
              Consejo del día · {TIP_CATEGORY_LABELS[tipOfDay.category]}
            </p>
            <h2 className="text-lg font-semibold text-slate-900 leading-snug">
              {tipOfDay.title}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">{tipOfDay.summary}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tips')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0E7490] hover:text-[#155E75] self-start whitespace-nowrap"
          >
            Ver guía completa
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
