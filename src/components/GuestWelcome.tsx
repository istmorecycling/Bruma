import { useState } from 'react';
import { Bell, CalendarCheck, LineChart, BookOpen, LogIn } from 'lucide-react';

interface GuestWelcomeProps {
  onSignIn: () => Promise<void>;
  onOpenTips: () => void;
  signingIn: boolean;
  authError: string;
}

const HERO_IMAGE = '/src/assets/images/hero_mist_wellness_1798082950891.jpg';
const EYE_IMAGE = '/src/assets/images/eye_care_comfort_1798082949772.jpg';
const HUMIDIFIER_IMAGE = '/src/assets/images/calm_daily_routine_1798082949581.jpg';

export function GuestWelcome({ onSignIn, onOpenTips, signingIn, authError }: GuestWelcomeProps) {
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-10">
      {/* Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <p className="text-sm font-medium text-[#0E7490]">
              Síndrome de Sjögren · Diario y autocuidado
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold tracking-tight text-slate-900 leading-[1.15]">
              Acompañamiento sereno para cuidar tu sequedad, tu energía y tus consultas.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-[62ch]">
              Registra en menos de un minuto cómo evolucionan tu sequedad ocular, tu sequedad bucal,
              la fatiga y el dolor articular. Organiza recordatorios suaves de hidratación y gotas,
              y lleva gráficos claros a tu reumatólogo u oftalmólogo.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void onSignIn()}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#0E7490] hover:bg-[#155E75] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                {signingIn ? 'Conectando...' : 'Iniciar sesión con Google'}
              </button>
              <button
                type="button"
                onClick={onOpenTips}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                Explorar consejos prácticos
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Tus registros son estrictamente privados y se guardan asociados únicamente a tu cuenta.
            </p>
            {authError && (
              <p className="text-sm text-red-700" role="alert">
                {authError}
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[280px] lg:min-h-0 bg-slate-100">
          {!imgFailed.hero ? (
            <img
              src={HERO_IMAGE}
              alt="Jarra y vaso de agua fresca sobre piedra clara junto a cortinas de lino"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed((prev) => ({ ...prev, hero: true }))}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-cyan-50 via-slate-100 to-slate-200 flex items-center justify-center p-8 text-slate-500 text-sm">
              Bruma · Hidratación y calma diaria
            </div>
          )}
        </div>
      </section>

      {/* Feature Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-3">
          <CalendarCheck className="w-5 h-5 text-[#0E7490]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900">Registro diario guiado</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Escalas de 0 a 10 para sequedad ocular, sequedad bucal, fatiga y dolor articular, con
            cálculo orientativo del índice ESSPRI y notas de desencadenantes.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-3">
          <LineChart className="w-5 h-5 text-[#0F766E]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900">Evolución temporal clara</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Gráficos interactivos por 7, 14 o 30 días para detectar patrones, junto con exportación
            en CSV y vista lista para imprimir antes de tu consulta médica.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-3">
          <Bell className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900">Recordatorios a tu ritmo</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Configura avisos suaves para beber pequeños sorbos de agua, aplicar lágrimas artificiales
            o usar sustituto salival dentro de tu horario habitual.
          </p>
        </div>
      </section>

      {/* Visual editorial pair */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="h-52 bg-slate-100 overflow-hidden">
            {!imgFailed.eye ? (
              <img
                src={EYE_IMAGE}
                alt="Frasco cuentagotas de cristal esmerilado junto a toalla de algodón suave"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed((prev) => ({ ...prev, eye: true }))}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-slate-100" />
            )}
          </div>
          <div className="p-6 flex flex-col gap-2">
            <p className="text-xs text-slate-500">Cuidado ocular y bucal · Rutina diaria</p>
            <h3 className="text-lg font-semibold text-slate-900">
              Pequeños hábitos antes de que aparezca la molestia
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Anticipar la lubricación ocular y los sorbos de agua reduce la sensación de arenilla y
              ardor al final del día.
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="h-52 bg-slate-100 overflow-hidden">
            {!imgFailed.humidifier ? (
              <img
                src={HUMIDIFIER_IMAGE}
                alt="Humidificador cerámico blanco emitiendo una bruma suave en una habitación luminosa"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed((prev) => ({ ...prev, humidifier: true }))}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-slate-100" />
            )}
          </div>
          <div className="p-6 flex flex-col gap-2">
            <p className="text-xs text-slate-500">Entorno y descanso · 40 % – 50 % humedad</p>
            <h3 className="text-lg font-semibold text-slate-900">
              Consejos prácticos basados en el manejo cotidiano
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Guía organizada por área con pasos concretos para el hogar, las pantallas, el cuidado
              dental y el control de la fatiga.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
