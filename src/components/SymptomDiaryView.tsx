import { useEffect, useState } from 'react';
import { Download, Pencil, Save, Trash2 } from 'lucide-react';
import type { SymptomLog, TriggerKey } from '../types';
import {
  calculateEsspriEstimate,
  severityLabel,
  TRIGGER_OPTIONS,
} from '../types';
import { formatLongDate, getTodayKey } from '../utils/dates';

interface SymptomDiaryViewProps {
  logs: SymptomLog[];
  onSaveLog: (payload: {
    date: string;
    ocularDryness: number;
    oralDryness: number;
    fatigue: number;
    jointPain: number;
    triggers: TriggerKey[];
    notes: string;
  }) => Promise<void>;
  onDeleteLog: (date: string) => Promise<void>;
}

const SCALE_CONFIG = [
  {
    key: 'ocularDryness' as const,
    label: 'Sequedad ocular',
    description: 'Arenilla, ardor, enrojecimiento o necesidad frecuente de gotas.',
    color: '#0E7490',
    textColor: 'text-[#0E7490]',
  },
  {
    key: 'oralDryness' as const,
    label: 'Sequedad bucal',
    description: 'Sensación pegajosa, dificultad al tragar o sed durante el día o la noche.',
    color: '#0F766E',
    textColor: 'text-[#0F766E]',
  },
  {
    key: 'fatigue' as const,
    label: 'Fatiga',
    description: 'Cansancio físico o mental que limita tus actividades cotidianas.',
    color: '#B45309',
    textColor: 'text-[#B45309]',
  },
  {
    key: 'jointPain' as const,
    label: 'Dolor articular',
    description: 'Rigidez matutina, inflamación o molestia en articulaciones y músculos.',
    color: '#B91C1C',
    textColor: 'text-[#B91C1C]',
  },
];

function escapeCsvCell(raw: string): string {
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function SymptomDiaryView({ logs, onSaveLog, onDeleteLog }: SymptomDiaryViewProps) {
  const [selectedDate, setSelectedDate] = useState(getTodayKey());
  const [ocularDryness, setOcularDryness] = useState(3);
  const [oralDryness, setOralDryness] = useState(3);
  const [fatigue, setFatigue] = useState(3);
  const [jointPain, setJointPain] = useState(2);
  const [triggers, setTriggers] = useState<TriggerKey[]>([]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteDate, setConfirmDeleteDate] = useState<string | null>(null);

  const existingForDate = logs.find((l) => l.date === selectedDate) ?? null;

  // Populate form when user changes date
  useEffect(() => {
    const match = logs.find((l) => l.date === selectedDate);
    if (match) {
      setOcularDryness(match.ocularDryness);
      setOralDryness(match.oralDryness);
      setFatigue(match.fatigue);
      setJointPain(match.jointPain);
      setTriggers(match.triggers);
      setNotes(match.notes);
    } else {
      setOcularDryness(3);
      setOralDryness(3);
      setFatigue(3);
      setJointPain(2);
      setTriggers([]);
      setNotes('');
    }
    setFeedback(null);
  }, [selectedDate, logs]);

  const valuesMap = {
    ocularDryness,
    oralDryness,
    fatigue,
    jointPain,
  };

  const setValueFor = (key: keyof typeof valuesMap, val: number) => {
    if (key === 'ocularDryness') setOcularDryness(val);
    else if (key === 'oralDryness') setOralDryness(val);
    else if (key === 'fatigue') setFatigue(val);
    else setJointPain(val);
  };

  const toggleTrigger = (key: TriggerKey) => {
    setTriggers((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key].slice(0, 8),
    );
  };

  const esspri = calculateEsspriEstimate({ ocularDryness, oralDryness, fatigue, jointPain });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await onSaveLog({
        date: selectedDate,
        ocularDryness,
        oralDryness,
        fatigue,
        jointPain,
        triggers,
        notes,
      });
      setFeedback({
        type: 'ok',
        text: existingForDate
          ? `Registro del ${selectedDate} actualizado correctamente.`
          : `Registro del ${selectedDate} guardado correctamente.`,
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'No se pudo guardar el registro. Verifica tu conexión e inténtalo de nuevo.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Fecha',
      'Sequedad ocular (0-10)',
      'Sequedad bucal (0-10)',
      'Fatiga (0-10)',
      'Dolor articular (0-10)',
      'Indice ESSPRI estimado',
      'Desencadenantes',
      'Notas',
    ];
    const triggerLabelMap = new Map(TRIGGER_OPTIONS.map((t) => [t.key, t.label]));
    const rows = [...logs]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((l) => [
        escapeCsvCell(l.date),
        String(l.ocularDryness),
        String(l.oralDryness),
        String(l.fatigue),
        String(l.jointPain),
        String(calculateEsspriEstimate(l)),
        escapeCsvCell(l.triggers.map((k) => triggerLabelMap.get(k) || k).join('; ')),
        escapeCsvCell(l.notes),
      ]);

    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bruma_sintomas_${getTodayKey()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sortedHistory = [...logs].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Registro diario de síntomas
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-[65ch]">
            Evalúa cómo te sientes hoy del 0 (sin molestia) al 10 (molestia máxima). Solo puedes
            guardar un registro por fecha; si eliges una ya registrada, podrás editarla.
          </p>
        </div>
        {logs.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Exportar CSV
          </button>
        )}
      </div>

      {/* Main logging form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="symptom-date" className="text-sm font-medium text-slate-700">
              Fecha del registro
            </label>
            <input
              id="symptom-date"
              type="date"
              max={getTodayKey()}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30 focus:border-[#0E7490]"
            />
            <span className="text-xs text-slate-500 capitalize">
              {formatLongDate(selectedDate)}
              {existingForDate ? ' · Registro existente (editando)' : ' · Nuevo registro'}
            </span>
          </div>

          <div className="text-right">
            <p className="text-xs text-slate-500">Índice ESSPRI estimado</p>
            <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
              {esspri} <span className="text-xs font-normal text-slate-500">/ 10 · {severityLabel(Math.round(esspri))}</span>
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          {/* 4 Symptom Scales */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {SCALE_CONFIG.map((item) => {
              const val = valuesMap[item.key];
              return (
                <div key={item.key} className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <label
                        htmlFor={`scale-${item.key}`}
                        className="text-base font-semibold text-slate-900"
                      >
                        {item.label}
                      </label>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`text-2xl font-mono tabular-nums font-semibold ${item.textColor}`}
                      >
                        {val}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">/10</span>
                      <p className="text-xs text-slate-600">{severityLabel(val)}</p>
                    </div>
                  </div>

                  <input
                    id={`scale-${item.key}`}
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    value={val}
                    onChange={(e) => setValueFor(item.key, Number(e.target.value))}
                    className="bruma-slider"
                    style={{ '--thumb-color': item.color } as React.CSSProperties}
                  />

                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-400">
                    <span>0 Sin molestia</span>
                    <span>5 Moderada</span>
                    <span>10 Máxima</span>
                  </div>
                </div>
              );
            })}
          </div>

          <hr className="border-slate-100" />

          {/* Triggers */}
          <div className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Factores desencadenantes observados (opcional)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Selecciona los que creas que han influido hoy para detectarlos luego en tus
                gráficos.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {TRIGGER_OPTIONS.map((t) => {
                const active = triggers.includes(t.key);
                return (
                  <button
                    key={t.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTrigger(t.key)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#ECFEFF] border-[#0E7490] text-[#0E7490]'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="symptom-notes" className="text-sm font-semibold text-slate-900">
                Notas del día (opcional)
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {notes.length}/600
              </span>
            </div>
            <textarea
              id="symptom-notes"
              rows={3}
              maxLength={600}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ejemplo: rigidez matutina en dedos, usé compresa tibia por la tarde o dormí con humidificador."
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30 focus:border-[#0E7490] resize-y"
            />
          </div>

          {/* Feedback + Submit */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="min-h-[20px]">
              {feedback && (
                <p
                  role="status"
                  className={`text-sm font-medium ${
                    feedback.type === 'ok' ? 'text-[#0F766E]' : 'text-red-700'
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#0E7490] hover:bg-[#155E75] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              {saving
                ? 'Guardando...'
                : existingForDate
                  ? 'Actualizar registro'
                  : 'Guardar registro'}
            </button>
          </div>
        </div>
      </form>

      {/* History table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Historial de registros</h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {sortedHistory.length} {sortedHistory.length === 1 ? 'día' : 'días'}
          </span>
        </div>

        {sortedHistory.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Aún no hay registros anteriores. Guarda tu primer registro arriba para empezar a ver tu
            historial.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-6 whitespace-nowrap">Fecha</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Ocular</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Bucal</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Fatiga</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Articular</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">ESSPRI</th>
                  <th className="py-3 px-4">Notas</th>
                  <th className="py-3 px-6 text-right whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedHistory.map((row) => (
                  <tr
                    key={row.date}
                    className={`hover:bg-slate-50/70 transition-colors ${
                      row.date === selectedDate ? 'bg-cyan-50/40' : ''
                    }`}
                  >
                    <td className="py-3 px-6 font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {row.date}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0E7490] font-medium">
                      {row.ocularDryness}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0F766E] font-medium">
                      {row.oralDryness}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#B45309] font-medium">
                      {row.fatigue}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#B91C1C] font-medium">
                      {row.jointPain}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 font-semibold">
                      {calculateEsspriEstimate(row)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-[260px] truncate">
                      {row.notes || '—'}
                    </td>
                    <td className="py-3 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDate(row.date);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          aria-label={`Editar registro del ${row.date}`}
                          className="p-2 text-slate-500 hover:text-[#0E7490] rounded-md hover:bg-slate-100 transition-colors"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </button>
                        {confirmDeleteDate === row.date ? (
                          <button
                            type="button"
                            onClick={() => {
                              void onDeleteLog(row.date);
                              setConfirmDeleteDate(null);
                            }}
                            className="px-2.5 py-1 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md transition-colors"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDate(row.date)}
                            aria-label={`Eliminar registro del ${row.date}`}
                            className="p-2 text-slate-500 hover:text-red-700 rounded-md hover:bg-slate-100 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
