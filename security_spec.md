# Especificación de seguridad — Bruma (Firestore)

## 1. Invariantes de datos y fuente de verdad

1. **Aislamiento total por paciente (PII y salud)**: Toda colección y subcolección vive bajo `/users/{userId}`. Solo el usuario autenticado con `request.auth.uid == userId` y `request.auth.token.email_verified == true` puede leer o escribir sus datos.
2. **Integridad de identidad inmutable**: Todo documento incluye `uid == request.auth.uid` en creación y prohíbe modificar `uid` o `createdAt` en actualización.
3. **Sincronización relacional (Master Gate)**: Las subcolecciones (`preferences`, `symptomLogs`, `careLogs`, `reminders`) requieren la existencia del documento padre `/users/{userId}` para operaciones de escritura.
4. **Rango clínico estricto**: Las escalas de síntomas (`ocularDryness`, `oralDryness`, `fatigue`, `jointPain`) deben ser números en `[0, 10]`; los contadores de cuidado diario en `[0, 40]`; los intervalos de recordatorio en `[15, 720]` minutos.
5. **Integridad temporal**: `createdAt` debe coincidir con `request.time` al crear; `updatedAt` debe coincidir con `request.time` al crear y actualizar.
6. **Cero campos sombra / cero arreglos sin límite**: `hasAll` y `hasOnly` en `create`, `affectedKeys().hasOnly(...)` en `update`, `triggers.size() <= 8` con lista blanca permitida, `savedTipIds.size() <= 30`, `completedReminderIds.size() <= 30`.
7. **Sin lecturas globales ni delegación al cliente**: Las reglas `list` evalúan `request.auth.uid == userId` y `resource.data.uid == request.auth.uid`.

## 2. "Dirty Dozen" — 12 payloads maliciosos bloqueados

1. **Cross-user read** (`GET /users/otro_uid/symptomLogs/2026-12-23`): `PERMISSION_DENIED` por `isVerifiedOwner(userId)`.
2. **Identity spoofing on create** (`uid: "otro_uid"` en `/users/mi_uid/reminders/rem_1`): `PERMISSION_DENIED` por `data.uid == request.auth.uid`.
3. **Unverified email write** (`email_verified: false`): `PERMISSION_DENIED` por `isVerifiedOwner(userId)`.
4. **Shadow field injection** (`isAdmin: true` en `/users/mi_uid`): `PERMISSION_DENIED` por `hasOnly(...)`.
5. **ID poisoning** (`reminderId` con longitud > 128 o caracteres especiales): `PERMISSION_DENIED` por `isValidId(reminderId)`.
6. **Out-of-range symptom score** (`ocularDryness: 99`): `PERMISSION_DENIED` por `isValidScore(data.ocularDryness)`.
7. **Unbounded notes string** (`notes` con 2000 caracteres): `PERMISSION_DENIED` por `data.notes.size() <= 600`.
8. **Invalid trigger injection** (`triggers: ["ataque_invalido"]`): `PERMISSION_DENIED` por `triggers.hasOnly([...])`.
9. **Client-forged timestamp** (`createdAt: Timestamp(2020-01-01)`): `PERMISSION_DENIED` por `data.createdAt == request.time`.
10. **Immutable field mutation** (actualizar `date` o `uid` en `symptomLogs`): `PERMISSION_DENIED` por `affectedKeys().hasOnly(...)` e igualdad con `existing()`.
11. **Value poisoning on update** (actualizar `intervalMinutes: -5` o `"rapido"`): `PERMISSION_DENIED` porque `isValidCareReminder(incoming())` envuelve todo `allow update`.
12. **Orphaned subcollection write** (crear `symptomLogs` sin existir `/users/{userId}`): `PERMISSION_DENIED` por `exists(/databases/$(database)/documents/users/$(userId))`.
