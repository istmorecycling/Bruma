import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Printer } from 'lucide-react';
import type { DailyCareLog, SymptomLog } from '../types';
import { calculateEsspriEstimate, TRIGGER_OPTIONS } from '../types';
import { formatShortDate, getDateKeyOffset } from '../utils/dates';

interface EvolutionChartsViewProps {
  logs: SymptomLog[];
  careLogs: DailyCareLog[];
  onGoToDiary: () => void;
}

type RangeKey = '7' | '14' | '30' | 'all';

const SERIES = [
  { key: 'ocularDryness' as const, label: 'Sequedad ocular', color: '#0E7490' },
  { key: 'oralDryness' as const, label: 'Sequedad bucal', color: '#0F766E' },
  { key: 'fatigue' as const, label: 'Fatiga', color: '#B45309' },
  { key: 'jointPain' as const, label: 'Dolor articular', color: '#B91C1C' },
];

export function EvolutionChartsView({
  logs,
  careLogs,
  onGoToDiary,
}: EvolutionChartsViewProps) {
  const [range, setRange] = useState<RangeKey>('14');
  const [visible, setVisible] = useState<Record<string, boolean>>({
    ocularDryness: true,
    oralDryness: true,
    fatigue: true,
    jointPain: true,
  });

  const filteredLogs = useMemo(() => {
    const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
    if (range === 'all') return sorted;
    const cutoff = getDateKeyOffset(Number(range) - 1);
    return sorted.filter((l) => l.date >= cutoff);
  }, [logs, range]);

  const careByDate = useMemo(() => {
    const map = new Map<string, DailyCareLog>();
    careLogs.forEach((c) => map.set(c.date, c));
    return map;
  }, [careLogs]);

  const chartData = useMemo(
    () =>
      filteredLogs.map((l) => {
        const care = careByDate.get(l.date);
        return {
          date: l.date,
          label: formatShortDate(l.date),
          ocularDryness: l.ocularDryness,
          oralDryness: l.oralDryness,
          fatigue: l.fatigue,
          jointPain: l.jointPain,
          esspri: calculateEsspriEstimate(l),
          waterGlasses: care?.waterGlasses ?? 0,
          eyeDropsCount: care?.eyeDropsCount ?? 0,
        };
      }),
    [filteredLogs, careByDate],
  );

  const summaryStats = useMemo(() => {
    if (filteredLogs.length === 0) return null;
    const avg = (arr: number[]) =>
      Number((arr.reduce((sum, n) => sum + n, 0) / arr.length).toFixed(1));
    const min = (arr: number[]) => Math.min(...arr);
    const max = (arr: number[]) => Math.max(...arr);

    const triggerCounts = new Map<string, number>();
    filteredLogs.forEach((l) => {
      l.triggers.forEach((t) => triggerCounts.set(t, (triggerCounts.get(t) ?? 0) + 1));
    });
    const labelMap = new Map(TRIGGER_OPTIONS.map((t) => [t.key, t.label]));
    const topTriggers = Array.from(triggerCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k, count]) => ({ label: labelMap.get(k as never) || k, count }));

    return {
      count: filteredLogs.length,
      esspriAvg: avg(filteredLogs.map((l) => calculateEsspriEstimate(l))),
      rows: SERIES.map((s) => {
        const vals = filteredLogs.map((l) => l[s.key]);
        return {
          ...s,
          avg: avg(vals),
          min: min(vals),
          max: max(vals),
        };
      }),
      topTriggers,
    };
  }, [filteredLogs]);

  const toggleSeries = (key: string) => {
    setVisible((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Evolución temporal
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-[65ch]">
            Observa cómo varían tus síntomas a lo largo del tiempo para compartir tendencias claras
            en tu consulta médica.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 no-print">
          <div
            className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg"
            role="group"
            aria-label="Rango de fechas"
          >
            {(
              [
                ['7', '7 días'],
                ['14', '14 días'],
                ['30', '30 días'],
                ['all', 'Todo'],
              ] as [RangeKey, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setRange(k)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  range === k
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredLogs.length > 0 && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              Imprimir resumen
            </button>
          )}
        </div>
      </div>

      {chartData.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            No hay suficientes datos en este período
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Registra tus síntomas diarios para comenzar a visualizar las curvas de sequedad, fatiga
            y dolor articular.
          </p>
          <button
            type="button"
            onClick={onGoToDiary}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg transition-colors whitespace-nowrap"
          >
            Ir al registro diario
          </button>
        </section>
      ) : (
        <>
          {/* Multi-line symptom chart */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Evolución por síntoma (escala 0–10)
                </h2>
                <p className="text-xs text-slate-500">
                  Pulsa sobre un síntoma para mostrar u ocultar su línea.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {SERIES.map((s) => {
                  const active = visible[s.key];
                  return (
                    <button
                      key={s.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSeries(s.key)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white border-slate-300 text-slate-900'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: active ? s.color : '#CBD5E1' }}
                        aria-hidden="true"
                      />
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="w-full h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#64748B', fontSize: 12 }}
                    tickLine={false}
                    axisLine={{ stroke: '#CBD5E1' }}
                  />
                  <YAxis
                    domain={[0, 10]}
                    ticks={[0, 2, 4, 6, 8, 10]}
                    tick={{ fill: '#64748B', fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  {SERIES.filter((s) => visible[s.key]).map((s) => (
                    <Line
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      name={s.label}
                      stroke={s.color}
                      strokeWidth={2.5}
                      dot={{ r: 3.5, strokeWidth: 2, fill: '#FFFFFF' }}
                      activeDot={{ r: 5.5 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Secondary charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Índice ESSPRI estimado
                </h2>
                <p className="text-xs text-slate-500">
                  Media combinada de sequedad, fatiga y dolor articular.
                </p>
              </div>
              <div className="w-full h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="esspriFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0E7490" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#0E7490" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#64748B', fontSize: 12 }}
                      tickLine={false}
                      axisLine={{ stroke: '#CBD5E1' }}
                    />
                    <YAxis
                      domain={[0, 10]}
                      ticks={[0, 2, 4, 6, 8, 10]}
                      tick={{ fill: '#64748B', fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="esspri"
                      name="ESSPRI estimado"
                      stroke="#0E7490"
                      strokeWidth={2.2}
                      fill="url(#esspriFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Hidratación y gotas registradas
                </h2>
                <p className="text-xs text-slate-500">
                  Conteo diario frente a los días de seguimiento de síntomas.
                </p>
              </div>
              <div className="w-full h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#64748B', fontSize: 12 }}
                      tickLine={false}
                      axisLine={{ stroke: '#CBD5E1' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#64748B', fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="waterGlasses"
                      name="Vasos de agua"
                      fill="#0E7490"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="eyeDropsCount"
                      name="Lágrimas artificiales"
                      fill="#0F766E"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Summary table for medical appointments */}
          {summaryStats && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Resumen para consulta médica
                  </h2>
                  <p className="text-xs text-slate-500">
                    {summaryStats.count} {summaryStats.count === 1 ? 'día analizado' : 'días analizados'} ·
                    Promedio ESSPRI estimado:{' '}
                    <span className="font-mono tabular-nums text-slate-800 font-medium">
                      {summaryStats.esspriAvg}/10
                    </span>
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/70">
                      <th className="py-3 px-6">Síntoma</th>
                      <th className="py-3 px-4 text-right">Promedio</th>
                      <th className="py-3 px-4 text-right">Mínimo</th>
                      <th className="py-3 px-6 text-right">Máximo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summaryStats.rows.map((r) => (
                      <tr key={r.key}>
                        <td className="py-3 px-6 font-medium text-slate-900">{r.label}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 font-semibold">
                          {r.avg}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                          {r.min}
                        </td>
                        <td className="py-3 px-6 text-right font-mono tabular-nums text-slate-600">
                          {r.max}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {summaryStats.topTriggers.length > 0 && (
                <div className="px-6 py-4 border-t border-slate-100 text-xs text-slate-600">
                  Desencadenantes más frecuentes:{' '}
                  {summaryStats.topTriggers
                    .map((t) => `${t.label} (${t.count} ${t.count === 1 ? 'vez' : 'veces'})`)
                    .join(' · ')}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
