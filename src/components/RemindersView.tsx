import { useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  Droplets,
  Eye,
  Minus,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  CareReminder,
  DailyCareLog,
  ReminderCategory,
  UserPreferences,
} from '../types';
import { REMINDER_CATEGORY_LABELS, REMINDER_CATEGORY_SHORT } from '../types';
import {
  formatIntervalLabel,
  formatMinutesAway,
  getNextReminderSlot,
} from '../utils/dates';
import { playGentleChime } from '../utils/sound';

interface RemindersViewProps {
  reminders: CareReminder[];
  todayCare: DailyCareLog;
  preferences: UserPreferences;
  onSaveReminder: (input: {
    id?: string;
    title: string;
    category: ReminderCategory;
    intervalMinutes: number;
    startTime: string;
    endTime: string;
    notes: string;
    enabled: boolean;
  }) => Promise<void>;
  onToggleReminder: (reminderId: string, enabled: boolean) => Promise<void>;
  onDeleteReminder: (reminderId: string) => Promise<void>;
  onMarkReminderDone: (reminder: CareReminder) => Promise<void>;
  onAdjustCare: (
    field: 'waterGlasses' | 'eyeDropsCount' | 'salivaCount',
    nextValue: number,
  ) => Promise<void>;
  onUpdateGoals: (
    next: Pick<
      UserPreferences,
      'dailyWaterGoal' | 'dailyEyeDropsGoal' | 'dailySalivaGoal' | 'notificationsEnabled' | 'soundEnabled'
    >,
  ) => Promise<void>;
}

const PRESETS: {
  title: string;
  category: ReminderCategory;
  intervalMinutes: number;
  startTime: string;
  endTime: string;
  notes: string;
}[] = [
  {
    title: 'Sorbos de agua',
    category: 'hydration',
    intervalMinutes: 60,
    startTime: '08:30',
    endTime: '21:30',
    notes: 'Beber pequeños sorbos constantes de agua a temperatura ambiente.',
  },
  {
    title: 'Lágrimas artificiales',
    category: 'eye_drops',
    intervalMinutes: 120,
    startTime: '09:00',
    endTime: '22:00',
    notes: '1 gota sin conservantes en cada ojo.',
  },
  {
    title: 'Sustituto salival',
    category: 'saliva_substitute',
    intervalMinutes: 240,
    startTime: '10:00',
    endTime: '22:00',
    notes: 'Spray o gel humectante antes de comidas o antes de dormir.',
  },
  {
    title: 'Pausa visual 20-20-20',
    category: 'visual_rest',
    intervalMinutes: 30,
    startTime: '09:00',
    endTime: '19:00',
    notes: 'Mirar a lo lejos 20 segundos y parpadear 5 veces despacio.',
  },
];

export function RemindersView({
  reminders,
  todayCare,
  preferences,
  onSaveReminder,
  onToggleReminder,
  onDeleteReminder,
  onMarkReminderDone,
  onAdjustCare,
  onUpdateGoals,
}: RemindersViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ReminderCategory>('hydration');
  const [intervalMinutes, setIntervalMinutes] = useState(60);
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('21:30');
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState('');
  const [notifStatus, setNotifStatus] = useState<string>('');
  const [doneBanner, setDoneBanner] = useState<string>('');

  const handleRequestNotifications = async () => {
    const nextEnabled = !preferences.notificationsEnabled;
    if (nextEnabled && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') {
          setNotifStatus(
            'El navegador no concedió permiso de notificación. Seguirás viendo los avisos suaves dentro de la app.',
          );
          await onUpdateGoals({ ...preferences, notificationsEnabled: false });
          return;
        }
        setNotifStatus('Notificaciones del navegador activadas.');
      } catch {
        setNotifStatus('Avisos activos dentro de la aplicación.');
      }
    } else if (nextEnabled) {
      setNotifStatus('Tu navegador no admite notificaciones nativas; se usarán avisos dentro de la app.');
    } else {
      setNotifStatus('Notificaciones pausadas.');
    }
    await onUpdateGoals({ ...preferences, notificationsEnabled: nextEnabled });
  };

  const handleToggleSound = async () => {
    const nextSound = !preferences.soundEnabled;
    if (nextSound) playGentleChime();
    await onUpdateGoals({ ...preferences, soundEnabled: nextSound });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      setFormMsg('Escribe un título de al menos 2 caracteres.');
      return;
    }
    if (startTime >= endTime) {
      setFormMsg('La hora "Hasta" debe ser posterior a la hora "Desde".');
      return;
    }
    setSaving(true);
    setFormMsg('');
    try {
      await onSaveReminder({
        id: editingId ?? undefined,
        title,
        category,
        intervalMinutes,
        startTime,
        endTime,
        notes,
        enabled: true,
      });
      setTitle('');
      setNotes('');
      setEditingId(null);
      setFormMsg(editingId ? 'Recordatorio actualizado.' : 'Recordatorio creado.');
    } catch (err) {
      setFormMsg(
        err instanceof Error ? err.message : 'No se pudo guardar el recordatorio. Inténtalo de nuevo.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePreset = async (preset: (typeof PRESETS)[number]) => {
    setSaving(true);
    setFormMsg('');
    try {
      await onSaveReminder({ ...preset, enabled: true });
      setFormMsg(`Se añadió "${preset.title}".`);
    } finally {
      setSaving(false);
    }
  };

  const handleMarkDone = async (r: CareReminder) => {
    await onMarkReminderDone(r);
    if (preferences.soundEnabled) playGentleChime();
    setDoneBanner(`Registrado: ${r.title}`);
    window.setTimeout(() => setDoneBanner(''), 3000);
  };

  const handleGoalStep = async (
    field: 'dailyWaterGoal' | 'dailyEyeDropsGoal' | 'dailySalivaGoal',
    delta: number,
  ) => {
    const nextVal = Math.max(1, Math.min(24, preferences[field] + delta));
    await onUpdateGoals({ ...preferences, [field]: nextVal });
  };

  const careGoalRows = [
    {
      label: 'Vasos de agua',
      countField: 'waterGlasses' as const,
      goalField: 'dailyWaterGoal' as const,
      count: todayCare.waterGlasses,
      goal: preferences.dailyWaterGoal,
      icon: Droplets,
    },
    {
      label: 'Lágrimas artificiales',
      countField: 'eyeDropsCount' as const,
      goalField: 'dailyEyeDropsGoal' as const,
      count: todayCare.eyeDropsCount,
      goal: preferences.dailyEyeDropsGoal,
      icon: Eye,
    },
    {
      label: 'Sustituto salival',
      countField: 'salivaCount' as const,
      goalField: 'dailySalivaGoal' as const,
      count: todayCare.salivaCount,
      goal: preferences.dailySalivaGoal,
      icon: Check,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Recordatorios y rutina
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-[65ch]">
            Organiza avisos suaves para mantenerte hidratado, aplicar tus lágrimas artificiales y
            usar sustitutos salivales a tiempo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleRequestNotifications()}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              preferences.notificationsEnabled
                ? 'bg-[#ECFEFF] border-[#0E7490] text-[#0E7490]'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {preferences.notificationsEnabled ? (
              <Bell className="w-4 h-4" aria-hidden="true" />
            ) : (
              <BellOff className="w-4 h-4" aria-hidden="true" />
            )}
            {preferences.notificationsEnabled ? 'Alertas activas' : 'Activar alertas'}
          </button>

          <button
            type="button"
            onClick={() => void handleToggleSound()}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              preferences.soundEnabled
                ? 'bg-[#ECFEFF] border-[#0E7490] text-[#0E7490]'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {preferences.soundEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
            {preferences.soundEnabled ? 'Sonido suave activo' : 'Sonido apagado'}
          </button>
        </div>
      </div>

      {(notifStatus || doneBanner) && (
        <p
          role="status"
          className="text-sm text-[#0E7490] bg-[#ECFEFF] border border-cyan-200 rounded-lg px-4 py-2.5"
        >
          {doneBanner || notifStatus}
        </p>
      )}

      {/* Daily targets & quick counter */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Metas diarias de autocuidado</h2>
          <p className="text-xs text-slate-500">
            Ajusta tu objetivo diario y registra cada toma con un solo toque.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100">
          {careGoalRows.map((row) => {
            const Icon = row.icon;
            return (
              <div key={row.goalField} className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Icon className="w-4 h-4 text-[#0E7490]" aria-hidden="true" />
                    <span>{row.label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onAdjustCare(row.countField, row.count + 1)}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#0E7490] hover:bg-[#155E75] rounded-md transition-colors whitespace-nowrap"
                  >
                    +1 hoy ({row.count})
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-slate-500">Objetivo diario</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Reducir meta de ${row.label}`}
                      onClick={() => void handleGoalStep(row.goalField, -1)}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                    >
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-8 text-center font-mono tabular-nums text-sm font-semibold text-slate-900">
                      {row.goal}
                    </span>
                    <button
                      type="button"
                      aria-label={`Aumentar meta de ${row.label}`}
                      onClick={() => void handleGoalStep(row.goalField, 1)}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main 2-col: Active Reminders list + Create/Edit form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Mis recordatorios</h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {reminders.length} configurados
              </span>
            </div>

            {reminders.length === 0 ? (
              <div className="p-6 space-y-4">
                <p className="text-sm text-slate-600">
                  Añade uno de estos recordatorios habituales con un clic o personaliza el tuyo en
                  el formulario:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PRESETS.map((p) => (
                    <button
                      key={p.title}
                      type="button"
                      onClick={() => void handlePreset(p)}
                      className="p-3.5 text-left border border-slate-200 hover:border-[#0E7490] hover:bg-[#ECFEFF]/50 rounded-lg transition-colors"
                    >
                      <p className="text-sm font-medium text-slate-900">{p.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatIntervalLabel(p.intervalMinutes)} · {p.startTime}–{p.endTime}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {reminders.map((r) => {
                  const slot = getNextReminderSlot(r.startTime, r.endTime, r.intervalMinutes);
                  return (
                    <li
                      key={r.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <p
                            className={`text-sm font-semibold ${
                              r.enabled ? 'text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {r.title}
                          </p>
                          <span className="text-xs text-slate-500">
                            {REMINDER_CATEGORY_SHORT[r.category]} ·{' '}
                            {formatIntervalLabel(r.intervalMinutes)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          Horario {r.startTime} – {r.endTime}
                          {r.enabled
                            ? ` · Próximo aviso: ${slot.timeLabel} (${formatMinutesAway(slot.minutesAway)})`
                            : ' · Pausado'}
                        </p>
                        {r.notes && (
                          <p className="text-xs text-slate-600 leading-relaxed">{r.notes}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleMarkDone(r)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#0E7490] hover:bg-[#155E75] rounded-md transition-colors whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Hecho
                        </button>
                        <button
                          type="button"
                          onClick={() => void onToggleReminder(r.id, !r.enabled)}
                          className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors whitespace-nowrap"
                        >
                          {r.enabled ? 'Pausar' : 'Activar'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Eliminar recordatorio ${r.title}`}
                          onClick={() => void onDeleteReminder(r.id)}
                          className="p-2 text-slate-400 hover:text-red-700 hover:bg-slate-100 rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Quick presets bar */}
          {reminders.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 mr-1">Añadir rápido:</span>
              {PRESETS.map((p) => (
                <button
                  key={p.title}
                  type="button"
                  onClick={() => void handlePreset(p)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:border-[#0E7490] hover:text-[#0E7490] rounded-md transition-colors whitespace-nowrap"
                >
                  + {p.title}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Create reminder form */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Editar recordatorio' : 'Nuevo recordatorio'}
          </h2>

          <div className="space-y-1.5">
            <label htmlFor="rem-title" className="text-xs font-medium text-slate-700">
              Título
            </label>
            <input
              id="rem-title"
              type="text"
              maxLength={80}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Lágrimas sin conservantes"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30 focus:border-[#0E7490]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="rem-cat" className="text-xs font-medium text-slate-700">
                Categoría
              </label>
              <select
                id="rem-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ReminderCategory)}
                className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30 focus:border-[#0E7490]"
              >
                {(Object.keys(REMINDER_CATEGORY_LABELS) as ReminderCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {REMINDER_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="rem-interval" className="text-xs font-medium text-slate-700">
                Frecuencia
              </label>
              <select
                id="rem-interval"
                value={intervalMinutes}
                onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30 focus:border-[#0E7490]"
              >
                <option value={20}>Cada 20 min</option>
                <option value={30}>Cada 30 min</option>
                <option value={45}>Cada 45 min</option>
                <option value={60}>Cada 1 hora</option>
                <option value={90}>Cada 1 h 30 min</option>
                <option value={120}>Cada 2 horas</option>
                <option value={180}>Cada 3 horas</option>
                <option value={240}>Cada 4 horas</option>
                <option value={360}>Cada 6 horas</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="rem-start" className="text-xs font-medium text-slate-700">
                Desde
              </label>
              <input
                id="rem-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30 focus:border-[#0E7490]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="rem-end" className="text-xs font-medium text-slate-700">
                Hasta
              </label>
              <input
                id="rem-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30 focus:border-[#0E7490]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rem-notes" className="text-xs font-medium text-slate-700">
              Nota opcional
            </label>
            <textarea
              id="rem-notes"
              rows={2}
              maxLength={240}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Una gota en cada ojo o gel antes de acostarse."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30 focus:border-[#0E7490] resize-none"
            />
          </div>

          {formMsg && (
            <p className="text-xs font-medium text-[#0E7490]" role="status">
              {formMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 text-sm font-medium text-white bg-[#0E7490] hover:bg-[#155E75] disabled:opacity-60 rounded-lg transition-colors"
          >
            {saving ? 'Guardando...' : 'Guardar recordatorio'}
          </button>
        </form>
      </div>
    </div>
  );
}
