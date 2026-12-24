import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CareReminder,
  DailyCareLog,
  ReminderCategory,
  SymptomLog,
  TriggerKey,
  UserPreferences,
} from '../types';
import { formatCurrentClock, getDateKeyOffset, getTodayKey } from '../utils/dates';
import {
  ALLOWED_CATEGORIES,
  clampCount,
  clampGoal,
  clampInterval,
  clampScore,
  isValidDateStr,
  isValidId,
  isValidTimeStr,
  makeSafeReminderId,
  sanitizeText,
  sanitizeTipIds,
  sanitizeTriggers,
} from '../utils/validation';

export async function ensureUserProfileAndPrefs(user: User): Promise<UserPreferences> {
  const uid = user.uid;
  const profilePath = `users/${uid}`;
  const prefsPath = `users/${uid}/preferences/settings`;

  const displayName = sanitizeText(user.displayName || 'Paciente', 100) || 'Paciente';
  const email = sanitizeText(user.email || '', 160);
  if (!email) {
    throw new Error('Tu cuenta debe contar con un correo electrónico verificado.');
  }

  try {
    const profileRef = doc(db, 'users', uid);
    const profileSnap = await getDoc(profileRef);
    if (!profileSnap.exists()) {
      await setDoc(profileRef, {
        uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = profileSnap.data();
      if (existing.displayName !== displayName || existing.email !== email) {
        await updateDoc(profileRef, {
          displayName,
          email,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  try {
    const prefsRef = doc(db, 'users', uid, 'preferences', 'settings');
    const prefsSnap = await getDoc(prefsRef);
    if (!prefsSnap.exists()) {
      const defaults: UserPreferences = {
        uid,
        dailyWaterGoal: 8,
        dailyEyeDropsGoal: 6,
        dailySalivaGoal: 4,
        notificationsEnabled: false,
        soundEnabled: false,
        savedTipIds: [],
        seededDemo: false,
      };
      await setDoc(prefsRef, {
        ...defaults,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return defaults;
    }
    return prefsSnap.data() as UserPreferences;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, prefsPath);
  }
}

export async function fetchSymptomLogs(uid: string, maxRows = 120): Promise<SymptomLog[]> {
  const path = `users/${uid}/symptomLogs`;
  try {
    const q = query(
      collection(db, 'users', uid, 'symptomLogs'),
      where('uid', '==', uid),
      orderBy('date', 'asc'),
      limit(maxRows),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SymptomLog);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCareLogs(uid: string, maxRows = 60): Promise<DailyCareLog[]> {
  const path = `users/${uid}/careLogs`;
  try {
    const q = query(
      collection(db, 'users', uid, 'careLogs'),
      where('uid', '==', uid),
      orderBy('date', 'asc'),
      limit(maxRows),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DailyCareLog);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchReminders(uid: string): Promise<CareReminder[]> {
  const path = `users/${uid}/reminders`;
  try {
    const q = query(
      collection(db, 'users', uid, 'reminders'),
      where('uid', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as CareReminder)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSymptomLog(
  uid: string,
  payload: {
    date: string;
    ocularDryness: number;
    oralDryness: number;
    fatigue: number;
    jointPain: number;
    triggers: TriggerKey[];
    notes: string;
  },
): Promise<SymptomLog> {
  if (!isValidDateStr(payload.date)) {
    throw new Error('Fecha inválida. Usa el formato AAAA-MM-DD.');
  }
  const path = `users/${uid}/symptomLogs/${payload.date}`;
  const clean = {
    uid,
    date: payload.date,
    ocularDryness: clampScore(payload.ocularDryness),
    oralDryness: clampScore(payload.oralDryness),
    fatigue: clampScore(payload.fatigue),
    jointPain: clampScore(payload.jointPain),
    triggers: sanitizeTriggers(payload.triggers),
    notes: sanitizeText(payload.notes, 600),
  };

  try {
    const ref = doc(db, 'users', uid, 'symptomLogs', payload.date);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ocularDryness: clean.ocularDryness,
        oralDryness: clean.oralDryness,
        fatigue: clean.fatigue,
        jointPain: clean.jointPain,
        triggers: clean.triggers,
        notes: clean.notes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSymptomLog(uid: string, date: string): Promise<void> {
  if (!isValidDateStr(date)) return;
  const path = `users/${uid}/symptomLogs/${date}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'symptomLogs', date));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function buildEmptyCareLog(uid: string, date: string): DailyCareLog {
  return {
    uid,
    date,
    waterGlasses: 0,
    eyeDropsCount: 0,
    salivaCount: 0,
    lastWaterAt: '',
    lastEyeDropsAt: '',
    lastSalivaAt: '',
    completedReminderIds: [],
  };
}

export async function updateCareCounter(
  uid: string,
  date: string,
  field: 'waterGlasses' | 'eyeDropsCount' | 'salivaCount',
  nextValue: number,
  currentLog: DailyCareLog,
  reminderIdToMark?: string,
): Promise<DailyCareLog> {
  if (!isValidDateStr(date)) {
    throw new Error('Fecha inválida. Usa el formato AAAA-MM-DD.');
  }
  const safeVal = clampCount(nextValue, 40);
  const clock = formatCurrentClock();
  const path = `users/${uid}/careLogs/${date}`;
  const lastField =
    field === 'waterGlasses'
      ? 'lastWaterAt'
      : field === 'eyeDropsCount'
        ? 'lastEyeDropsAt'
        : 'lastSalivaAt';

  const completed = new Set(currentLog.completedReminderIds);
  if (reminderIdToMark && isValidId(reminderIdToMark)) {
    completed.add(reminderIdToMark);
  }
  const completedList = Array.from(completed).slice(0, 30);

  const nextLog: DailyCareLog = {
    ...currentLog,
    uid,
    date,
    [field]: safeVal,
    [lastField]: nextValue > currentLog[field] ? clock : currentLog[lastField],
    completedReminderIds: completedList,
  };

  try {
    const ref = doc(db, 'users', uid, 'careLogs', date);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...nextLog,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (reminderIdToMark) {
      await updateDoc(ref, {
        waterGlasses: nextLog.waterGlasses,
        eyeDropsCount: nextLog.eyeDropsCount,
        salivaCount: nextLog.salivaCount,
        lastWaterAt: nextLog.lastWaterAt,
        lastEyeDropsAt: nextLog.lastEyeDropsAt,
        lastSalivaAt: nextLog.lastSalivaAt,
        completedReminderIds: nextLog.completedReminderIds,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        [field]: nextLog[field],
        [lastField]: nextLog[lastField],
        updatedAt: serverTimestamp(),
      });
    }
    return nextLog;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markVisualRestDone(
  uid: string,
  date: string,
  currentLog: DailyCareLog,
  reminderId: string,
): Promise<DailyCareLog> {
  if (!isValidDateStr(date)) {
    throw new Error('Fecha inválida. Usa el formato AAAA-MM-DD.');
  }
  const path = `users/${uid}/careLogs/${date}`;
  const completed = Array.from(new Set([...currentLog.completedReminderIds, reminderId])).slice(0, 30);
  const nextLog: DailyCareLog = {
    ...currentLog,
    uid,
    date,
    completedReminderIds: completed,
  };

  try {
    const ref = doc(db, 'users', uid, 'careLogs', date);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...nextLog,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        completedReminderIds: completed,
        updatedAt: serverTimestamp(),
      });
    }
    return nextLog;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveReminder(
  uid: string,
  input: {
    id?: string;
    title: string;
    category: ReminderCategory;
    intervalMinutes: number;
    startTime: string;
    endTime: string;
    notes: string;
    enabled: boolean;
  },
): Promise<CareReminder> {
  const id = input.id && isValidId(input.id) ? input.id : makeSafeReminderId();
  const title = sanitizeText(input.title, 80);
  if (title.length < 2) {
    throw new Error('Escribe un título de al menos 2 caracteres.');
  }
  const category = ALLOWED_CATEGORIES.includes(input.category) ? input.category : 'hydration';
  const startTime = isValidTimeStr(input.startTime) ? input.startTime : '08:00';
  const endTime = isValidTimeStr(input.endTime) ? input.endTime : '22:00';
  if (startTime >= endTime) {
    throw new Error('La hora de fin debe ser posterior a la hora de inicio.');
  }
  const clean: CareReminder = {
    uid,
    id,
    title,
    category,
    intervalMinutes: clampInterval(input.intervalMinutes),
    startTime,
    endTime,
    notes: sanitizeText(input.notes, 240),
    enabled: Boolean(input.enabled),
  };

  const path = `users/${uid}/reminders/${id}`;
  try {
    const ref = doc(db, 'users', uid, 'reminders', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        title: clean.title,
        category: clean.category,
        intervalMinutes: clean.intervalMinutes,
        startTime: clean.startTime,
        endTime: clean.endTime,
        notes: clean.notes,
        enabled: clean.enabled,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleReminderEnabled(
  uid: string,
  reminderId: string,
  enabled: boolean,
): Promise<void> {
  const path = `users/${uid}/reminders/${reminderId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'reminders', reminderId), {
      enabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReminder(uid: string, reminderId: string): Promise<void> {
  const path = `users/${uid}/reminders/${reminderId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'reminders', reminderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateGoalPreferences(
  uid: string,
  goals: Pick<
    UserPreferences,
    'dailyWaterGoal' | 'dailyEyeDropsGoal' | 'dailySalivaGoal' | 'notificationsEnabled' | 'soundEnabled'
  >,
): Promise<void> {
  const path = `users/${uid}/preferences/settings`;
  try {
    await updateDoc(doc(db, 'users', uid, 'preferences', 'settings'), {
      dailyWaterGoal: clampGoal(goals.dailyWaterGoal),
      dailyEyeDropsGoal: clampGoal(goals.dailyEyeDropsGoal),
      dailySalivaGoal: clampGoal(goals.dailySalivaGoal),
      notificationsEnabled: Boolean(goals.notificationsEnabled),
      soundEnabled: Boolean(goals.soundEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSavedTips(uid: string, savedTipIds: string[]): Promise<void> {
  const path = `users/${uid}/preferences/settings`;
  const cleanIds = sanitizeTipIds(savedTipIds);
  try {
    await updateDoc(doc(db, 'users', uid, 'preferences', 'settings'), {
      savedTipIds: cleanIds,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedSamplePatientData(uid: string): Promise<void> {
  const path = `users/${uid}/seed`;
  try {
    const batch = writeBatch(db);

    const sampleSymptoms: Omit<SymptomLog, 'uid' | 'createdAt' | 'updatedAt'>[] = [
      {
        date: getDateKeyOffset(6),
        ocularDryness: 7,
        oralDryness: 6,
        fatigue: 6,
        jointPain: 5,
        triggers: ['dry_environment', 'screens'],
        notes: 'Día largo frente al ordenador con calefacción alta.',
      },
      {
        date: getDateKeyOffset(5),
        ocularDryness: 6,
        oralDryness: 5,
        fatigue: 7,
        jointPain: 6,
        triggers: ['poor_sleep', 'weather_change'],
        notes: 'Rigidez en las manos por la mañana. Mejoró tras ducha tibia.',
      },
      {
        date: getDateKeyOffset(4),
        ocularDryness: 5,
        oralDryness: 5,
        fatigue: 5,
        jointPain: 4,
        triggers: ['screens'],
        notes: 'Empecé a usar compresa tibia por la noche.',
      },
      {
        date: getDateKeyOffset(3),
        ocularDryness: 4,
        oralDryness: 4,
        fatigue: 4,
        jointPain: 3,
        triggers: ['dry_environment'],
        notes: 'Mayor constancia con sorbos de agua y lágrimas sin conservantes.',
      },
      {
        date: getDateKeyOffset(2),
        ocularDryness: 5,
        oralDryness: 6,
        fatigue: 6,
        jointPain: 4,
        triggers: ['ac_travel', 'low_hydration'],
        notes: 'Trayecto en transporte con aire acondicionado fuerte.',
      },
      {
        date: getDateKeyOffset(1),
        ocularDryness: 4,
        oralDryness: 4,
        fatigue: 4,
        jointPain: 3,
        triggers: ['screens'],
        notes: 'Jornada tranquila con pausas 20-20-20.',
      },
      {
        date: getTodayKey(),
        ocularDryness: 3,
        oralDryness: 4,
        fatigue: 4,
        jointPain: 2,
        triggers: ['dry_environment'],
        notes: 'Ojos más descansados con el humidificador al 45 %.',
      },
    ];

    for (const s of sampleSymptoms) {
      batch.set(doc(db, 'users', uid, 'symptomLogs', s.date), {
        uid,
        ...s,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const defaultReminders: Omit<CareReminder, 'uid' | 'createdAt' | 'updatedAt'>[] = [
      {
        id: 'rem_agua_frecuente',
        title: 'Sorbos de agua',
        category: 'hydration',
        intervalMinutes: 60,
        startTime: '08:30',
        endTime: '21:30',
        notes: 'Medio vaso o sorbos lentos para mantener la boca hidratada.',
        enabled: true,
      },
      {
        id: 'rem_lagrimas_dia',
        title: 'Lágrimas artificiales',
        category: 'eye_drops',
        intervalMinutes: 120,
        startTime: '09:00',
        endTime: '22:00',
        notes: 'Una gota sin conservantes en cada ojo.',
        enabled: true,
      },
      {
        id: 'rem_sustituto_salival',
        title: 'Spray o gel salival',
        category: 'saliva_substitute',
        intervalMinutes: 240,
        startTime: '10:00',
        endTime: '22:00',
        notes: 'Especialmente antes de hablar mucho o antes de dormir.',
        enabled: true,
      },
    ];

    for (const r of defaultReminders) {
      batch.set(doc(db, 'users', uid, 'reminders', r.id), {
        uid,
        ...r,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const todayKey = getTodayKey();
    batch.set(doc(db, 'users', uid, 'careLogs', todayKey), {
      uid,
      date: todayKey,
      waterGlasses: 4,
      eyeDropsCount: 3,
      salivaCount: 2,
      lastWaterAt: formatCurrentClock(),
      lastEyeDropsAt: formatCurrentClock(),
      lastSalivaAt: formatCurrentClock(),
      completedReminderIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'users', uid, 'preferences', 'settings'), {
      seededDemo: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
