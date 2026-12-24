import { useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { PRACTICAL_TIPS, TIP_CATEGORY_LABELS } from '../data/tips';
import type { PracticalTip } from '../types';

interface TipsViewProps {
  savedTipIds: string[];
  onToggleSaveTip: (tipId: string) => void;
  isSignedIn: boolean;
}

type FilterKey = 'all' | PracticalTip['category'] | 'saved';

const EYE_IMAGE = '/src/assets/images/eye_care_comfort_1798082949772.jpg';
const HUMIDIFIER_IMAGE = '/src/assets/images/calm_daily_routine_1798082949581.jpg';

export function TipsView({ savedTipIds, onToggleSaveTip, isSignedIn }: TipsViewProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const filteredTips = useMemo(() => {
    if (filter === 'all') return PRACTICAL_TIPS;
    if (filter === 'saved') return PRACTICAL_TIPS.filter((t) => savedTipIds.includes(t.id));
    return PRACTICAL_TIPS.filter((t) => t.category === filter);
  }, [filter, savedTipIds]);

  const filters: { key: FilterKey; label: string }[] = [
    { key: 'all', label: 'Todos' },
    { key: 'ocular', label: 'Ocular' },
    { key: 'oral', label: 'Bucal' },
    { key: 'fatigue', label: 'Fatiga y dolor' },
    { key: 'environment', label: 'Entorno' },
    { key: 'saved', label: `Guardados (${savedTipIds.length})` },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
          Consejos prácticos para el día a día
        </h1>
        <p className="text-sm text-slate-600 max-w-[68ch] leading-relaxed">
          Estrategias cotidianas para aliviar la sequedad ocular y bucal, dosificar la energía y
          preparar tus revisiones.{' '}
          {!isSignedIn && 'Inicia sesión si deseas guardar tus consejos favoritos en tu cuenta.'}
        </p>
      </div>

      {/* Category filter bar */}
      <div
        className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/60 rounded-lg w-fit"
        role="group"
        aria-label="Filtrar consejos por categoría"
      >
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === f.key
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Editorial banner pair when viewing all */}
      {filter === 'all' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex items-stretch min-h-[140px]">
            <div className="w-36 sm:w-44 shrink-0 bg-slate-100">
              {!imgFailed.eye ? (
                <img
                  src={EYE_IMAGE}
                  alt="Cuentagotas y compresa suave de algodón"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed((p) => ({ ...p, eye: true }))}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-slate-100" />
              )}
            </div>
            <div className="p-5 flex flex-col justify-center gap-1.5">
              <p className="text-xs text-[#0E7490] font-medium">Rutina ocular</p>
              <h2 className="text-base font-semibold text-slate-900">
                Prevención antes que alivio puntual
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Aplicar gotas sin conservantes de forma regular protege mejor la córnea que esperar
                al ardor.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex items-stretch min-h-[140px]">
            <div className="w-36 sm:w-44 shrink-0 bg-slate-100">
              {!imgFailed.env ? (
                <img
                  src={HUMIDIFIER_IMAGE}
                  alt="Humidificador cerámico en habitación luminosa"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed((p) => ({ ...p, env: true }))}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-slate-100" />
              )}
            </div>
            <div className="p-5 flex flex-col justify-center gap-1.5">
              <p className="text-xs text-[#0F766E] font-medium">Ambiente interior</p>
              <h2 className="text-base font-semibold text-slate-900">
                Humedad ideal entre 40 % y 50 %
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Un entorno templado con aire ligeramente húmedo alivia los ojos, la nariz y la
                garganta al despertar.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tips grid */}
      {filteredTips.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
          Todavía no has guardado ningún consejo. Pulsa el icono de marcador en cualquier tarjeta
          para encontrarlo aquí rápidamente.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredTips.map((tip) => {
            const isSaved = savedTipIds.includes(tip.id);
            return (
              <article
                key={tip.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500">
                      {TIP_CATEGORY_LABELS[tip.category]} · {tip.frequency}
                    </p>
                    <h3 className="text-lg font-semibold text-slate-900 leading-snug">
                      {tip.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    aria-label={
                      isSaved ? `Quitar "${tip.title}" de guardados` : `Guardar "${tip.title}"`
                    }
                    onClick={() => onToggleSaveTip(tip.id)}
                    className={`p-2 rounded-lg transition-colors shrink-0 ${
                      isSaved
                        ? 'text-[#0E7490] bg-[#ECFEFF]'
                        : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {isSaved ? (
                      <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Bookmark className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">{tip.summary}</p>

                <ul className="space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                  {tip.steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                      <span className="font-mono tabular-nums text-xs text-slate-400 mt-1 shrink-0">
                        0{idx + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>

                {tip.whenToConsult && (
                  <p className="text-xs text-slate-500 pt-2 border-t border-slate-100 leading-relaxed">
                    Cuándo consultar: {tip.whenToConsult}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
