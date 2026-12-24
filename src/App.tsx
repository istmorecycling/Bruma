import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Bell,
  BookOpen,
  CalendarCheck,
  Droplets,
  Home,
  LineChart,
  LogOut,
  X,
} from 'lucide-react';
import { auth, googleProvider, testConnection } from './firebase';
import type {
  AppSection,
  CareReminder,
  DailyCareLog,
  ReminderCategory,
  SymptomLog,
  TriggerKey,
  UserPreferences,
} from './types';
import {
  buildEmptyCareLog,
  deleteReminder,
  deleteSymptomLog,
  ensureUserProfileAndPrefs,
  fetchCareLogs,
  fetchReminders,
  fetchSymptomLogs,
  markVisualRestDone,
  saveReminder,
  saveSymptomLog,
  seedSamplePatientData,
  toggleReminderEnabled,
  updateCareCounter,
  updateGoalPreferences,
  updateSavedTips,
} from './services/firestoreService';
import { formatCurrentClock, getTodayKey, timeStrToMinutes } from './utils/dates';
import { playGentleChime } from './utils/sound';
import { GuestWelcome } from './components/GuestWelcome';
import { OverviewView } from './components/OverviewView';
import { SymptomDiaryView } from './components/SymptomDiaryView';
import { EvolutionChartsView } from './components/EvolutionChartsView';
import { RemindersView } from './components/RemindersView';
import { TipsView } from './components/TipsView';

const DEFAULT_PREFS: UserPreferences = {
  uid: '',
  dailyWaterGoal: 8,
  dailyEyeDropsGoal: 6,
  dailySalivaGoal: 4,
  notificationsEnabled: false,
  soundEnabled: false,
  savedTipIds: [],
  seededDemo: false,
};

const NAV_ITEMS: { id: AppSection; label: string; icon: typeof Home }[] = [
  { id: 'overview', label: 'Inicio', icon: Home },
  { id: 'diary', label: 'Registro', icon: CalendarCheck },
  { id: 'charts', label: 'Evolución', icon: LineChart },
  { id: 'reminders', label: 'Recordatorios', icon: Bell },
  { id: 'tips', label: 'Consejos', icon: BookOpen },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [section, setSection] = useState<AppSection>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');
  const [seeding, setSeeding] = useState(false);

  const [logs, setLogs] = useState<SymptomLog[]>([]);
  const [careLogs, setCareLogs] = useState<DailyCareLog[]>([]);
  const [reminders, setReminders] = useState<CareReminder[]>([]);
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFS);
  const [guestSavedTips, setGuestSavedTips] = useState<string[]>([]);

  const [activeAlert, setActiveAlert] = useState<CareReminder | null>(null);
  const lastFiredSlotRef = useRef<Set<string>>(new Set());

  const todayKey = getTodayKey();

  const todayCare = useMemo<DailyCareLog>(() => {
    const match = careLogs.find((c) => c.date === todayKey);
    return match ?? buildEmptyCareLog(user?.uid ?? '', todayKey);
  }, [careLogs, todayKey, user?.uid]);

  // Run startup connectivity check once
  useEffect(() => {
    void testConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setLogs([]);
        setCareLogs([]);
        setReminders([]);
        setPrefs(DEFAULT_PREFS);
        setLoadingData(false);
      }
    });
    return unsub;
  }, []);

  const loadUserWorkspace = useCallback(async (firebaseUser: User) => {
    setLoadingData(true);
    setDataError('');
    try {
      const userPrefs = await ensureUserProfileAndPrefs(firebaseUser);
      setPrefs(userPrefs);
      const [symRows, careRows, remRows] = await Promise.all([
        fetchSymptomLogs(firebaseUser.uid, 120),
        fetchCareLogs(firebaseUser.uid, 60),
        fetchReminders(firebaseUser.uid),
      ]);
      setLogs(symRows);
      setCareLogs(careRows);
      setReminders(remRows);
    } catch {
      setDataError('No pudimos cargar tus registros en este momento. Intenta recargar la página.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && user) {
      void loadUserWorkspace(user);
    }
  }, [authReady, user, loadUserWorkspace]);

  // Gentle in-app + optional browser reminder checker (runs every 30s while app is open)
  useEffect(() => {
    if (!user || reminders.length === 0) return;

    const checkSchedule = () => {
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const clock = formatCurrentClock();

      for (const r of reminders) {
        if (!r.enabled) continue;
        const startMin = timeStrToMinutes(r.startTime);
        const endMin = timeStrToMinutes(r.endTime);
        if (nowMin < startMin || nowMin > endMin) continue;

        const diff = nowMin - startMin;
        if (diff > 0 && diff % Math.max(15, r.intervalMinutes) === 0) {
          const slotKey = `${todayKey}_${r.id}_${clock}`;
          if (lastFiredSlotRef.current.has(slotKey)) continue;
          lastFiredSlotRef.current.add(slotKey);

          setActiveAlert(r);
          if (prefs.soundEnabled) {
            playGentleChime();
          }
          if (
            prefs.notificationsEnabled &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            try {
              new Notification(`Bruma · ${r.title}`, {
                body: r.notes || 'Es buen momento para tu rutina de hidratación o cuidado.',
              });
            } catch {
              // Silent fallback to in-app banner
            }
          }
          break;
        }
      }
    };

    const timer = window.setInterval(checkSchedule, 30000);
    return () => window.clearInterval(timer);
  }, [user, reminders, prefs.notificationsEnabled, prefs.soundEnabled, todayKey]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      setSection('overview');
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code !== 'auth/popup-closed-by-user') {
        setAuthError('No se pudo completar el inicio de sesión. Inténtalo de nuevo.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSection('overview');
    setActiveAlert(null);
  };

  const handleSaveSymptomLog = async (payload: {
    date: string;
    ocularDryness: number;
    oralDryness: number;
    fatigue: number;
    jointPain: number;
    triggers: TriggerKey[];
    notes: string;
  }) => {
    if (!user) return;
    const saved = await saveSymptomLog(user.uid, payload);
    setLogs((prev) => {
      const without = prev.filter((item) => item.date !== saved.date);
      return [...without, saved].sort((a, b) => a.date.localeCompare(b.date));
    });
  };

  const handleDeleteSymptomLog = async (date: string) => {
    if (!user) return;
    await deleteSymptomLog(user.uid, date);
    setLogs((prev) => prev.filter((item) => item.date !== date));
  };

  const handleAdjustCare = async (
    field: 'waterGlasses' | 'eyeDropsCount' | 'salivaCount',
    nextValue: number,
    reminderId?: string,
  ) => {
    if (!user) return;
    const updated = await updateCareCounter(
      user.uid,
      todayKey,
      field,
      nextValue,
      todayCare,
      reminderId,
    );
    setCareLogs((prev) => {
      const without = prev.filter((c) => c.date !== todayKey);
      return [...without, updated].sort((a, b) => a.date.localeCompare(b.date));
    });
  };

  const handleSaveReminder = async (input: {
    id?: string;
    title: string;
    category: ReminderCategory;
    intervalMinutes: number;
    startTime: string;
    endTime: string;
    notes: string;
    enabled: boolean;
  }) => {
    if (!user) return;
    const saved = await saveReminder(user.uid, input);
    setReminders((prev) => {
      const without = prev.filter((r) => r.id !== saved.id);
      return [...without, saved].sort((a, b) => a.startTime.localeCompare(b.startTime));
    });
  };

  const handleToggleReminder = async (reminderId: string, enabled: boolean) => {
    if (!user) return;
    await toggleReminderEnabled(user.uid, reminderId, enabled);
    setReminders((prev) =>
      prev.map((r) => (r.id === reminderId ? { ...r, enabled } : r)),
    );
  };

  const handleDeleteReminder = async (reminderId: string) => {
    if (!user) return;
    await deleteReminder(user.uid, reminderId);
    setReminders((prev) => prev.filter((r) => r.id !== reminderId));
  };

  const handleMarkReminderDone = async (reminder: CareReminder) => {
    if (!user) return;
    if (reminder.category === 'hydration') {
      await handleAdjustCare('waterGlasses', todayCare.waterGlasses + 1, reminder.id);
    } else if (reminder.category === 'eye_drops') {
      await handleAdjustCare('eyeDropsCount', todayCare.eyeDropsCount + 1, reminder.id);
    } else if (reminder.category === 'saliva_substitute') {
      await handleAdjustCare('salivaCount', todayCare.salivaCount + 1, reminder.id);
    } else {
      const updated = await markVisualRestDone(user.uid, todayKey, todayCare, reminder.id);
      setCareLogs((prev) => {
        const without = prev.filter((c) => c.date !== todayKey);
        return [...without, updated].sort((a, b) => a.date.localeCompare(b.date));
      });
    }
    if (activeAlert?.id === reminder.id) setActiveAlert(null);
  };

  const handleUpdateGoals = async (
    next: Pick<
      UserPreferences,
      'dailyWaterGoal' | 'dailyEyeDropsGoal' | 'dailySalivaGoal' | 'notificationsEnabled' | 'soundEnabled'
    >,
  ) => {
    if (!user) return;
    const merged: UserPreferences = { ...prefs, ...next };
    setPrefs(merged);
    await updateGoalPreferences(user.uid, next);
  };

  const handleToggleSaveTip = (tipId: string) => {
    if (!user) {
      setGuestSavedTips((prev) =>
        prev.includes(tipId) ? prev.filter((id) => id !== tipId) : [...prev, tipId],
      );
      return;
    }
    const nextIds = prefs.savedTipIds.includes(tipId)
      ? prefs.savedTipIds.filter((id) => id !== tipId)
      : [...prefs.savedTipIds, tipId].slice(0, 30);
    setPrefs((prev) => ({ ...prev, savedTipIds: nextIds }));
    void updateSavedTips(user.uid, nextIds);
  };

  const handleSeedSample = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedSamplePatientData(user.uid);
      await loadUserWorkspace(user);
    } finally {
      setSeeding(false);
    }
  };

  const savedTipIds = user ? prefs.savedTipIds : guestSavedTips;

  const navigate = (next: AppSection) => {
    setSection(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-slate-900">
      {/* Top Bar Contract: exactly 3 zones (Brand · Nav links · 1 primary action) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 no-print">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
          >
            Bruma
          </button>

          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.filter((item) => user || item.id === 'overview' || item.id === 'tips').map(
              (item) => {
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                      active
                        ? 'text-[#0E7490] border-[#0E7490]'
                        : 'text-slate-600 border-transparent hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              },
            )}
          </nav>

          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => navigate('diary')}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#0E7490] hover:bg-[#155E75] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Registrar hoy
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                disabled={signingIn}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#0E7490] hover:bg-[#155E75] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {signingIn ? 'Conectando...' : 'Iniciar sesión'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Active gentle reminder toast */}
      {activeAlert && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 max-w-sm w-[calc(100%-2rem)] bg-white border border-[#0E7490] rounded-xl p-4 shadow-lg no-print"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Droplets className="w-5 h-5 text-[#0E7490] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">{activeAlert.title}</p>
                <p className="text-xs text-slate-600">
                  {activeAlert.notes || 'Es momento de realizar tu pausa de autocuidado.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Cerrar recordatorio"
              onClick={() => setActiveAlert(null)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setActiveAlert(null)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Posponer
            </button>
            <button
              type="button"
              onClick={() => void handleMarkReminderDone(activeAlert)}
              className="px-3 py-1.5 text-xs font-medium text-white bg-[#0E7490] hover:bg-[#155E75] rounded-md"
            >
              Marcar hecho
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12">
        {!authReady ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-44 bg-white border border-slate-200 rounded-2xl" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="h-32 bg-white border border-slate-200 rounded-xl" />
              <div className="h-32 bg-white border border-slate-200 rounded-xl" />
              <div className="h-32 bg-white border border-slate-200 rounded-xl" />
            </div>
          </div>
        ) : !user ? (
          section === 'tips' ? (
            <TipsView
              savedTipIds={savedTipIds}
              onToggleSaveTip={handleToggleSaveTip}
              isSignedIn={false}
            />
          ) : (
            <GuestWelcome
              onSignIn={handleSignIn}
              onOpenTips={() => navigate('tips')}
              signingIn={signingIn}
              authError={authError}
            />
          )
        ) : loadingData ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-40 bg-white border border-slate-200 rounded-2xl" />
            <div className="h-28 bg-white border border-slate-200 rounded-xl" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="h-36 bg-white border border-slate-200 rounded-xl" />
              <div className="h-36 bg-white border border-slate-200 rounded-xl" />
              <div className="h-36 bg-white border border-slate-200 rounded-xl" />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {dataError && (
              <div
                role="alert"
                className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3"
              >
                {dataError}
              </div>
            )}

            {section === 'overview' && (
              <OverviewView
                userName={user.displayName || 'Paciente'}
                logs={logs}
                todayCare={todayCare}
                preferences={prefs}
                reminders={reminders}
                seeding={seeding}
                onNavigate={navigate}
                onAdjustCare={handleAdjustCare}
                onSeedSample={handleSeedSample}
              />
            )}

            {section === 'diary' && (
              <SymptomDiaryView
                logs={logs}
                onSaveLog={handleSaveSymptomLog}
                onDeleteLog={handleDeleteSymptomLog}
              />
            )}

            {section === 'charts' && (
              <EvolutionChartsView
                logs={logs}
                careLogs={careLogs}
                onGoToDiary={() => navigate('diary')}
              />
            )}

            {section === 'reminders' && (
              <RemindersView
                reminders={reminders}
                todayCare={todayCare}
                preferences={prefs}
                onSaveReminder={handleSaveReminder}
                onToggleReminder={handleToggleReminder}
                onDeleteReminder={handleDeleteReminder}
                onMarkReminderDone={handleMarkReminderDone}
                onAdjustCare={handleAdjustCare}
                onUpdateGoals={handleUpdateGoals}
              />
            )}

            {section === 'tips' && (
              <TipsView
                savedTipIds={savedTipIds}
                onToggleSaveTip={handleToggleSaveTip}
                isSignedIn={true}
              />
            )}
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white no-print mb-14 md:mb-0">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p className="max-w-xl leading-relaxed">
            Bruma es una herramienta de seguimiento y apoyo cotidiano para pacientes con síndrome de
            Sjögren. No sustituye la valoración ni el tratamiento de tu médico o especialista.
          </p>
          {user && (
            <div className="flex items-center gap-4 shrink-0">
              <span className="truncate max-w-[200px]">{user.email}</span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1.5 text-slate-700 hover:text-slate-900 font-medium whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </footer>

      {/* Mobile bottom tab bar (compact: 56px) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-t border-slate-200 flex items-center justify-around px-1 no-print"
      >
        {NAV_ITEMS.filter((item) => user || item.id === 'overview' || item.id === 'tips').map(
          (item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                  active ? 'text-[#0E7490]' : 'text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          },
        )}
      </nav>
    </div>
  );
}
