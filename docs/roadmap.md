# Roadmap de Mejoras (Post-MVP / v2) — Forja

> **Última actualización:** 2026-12-05
> **Base actual:** MVP v1 completo en binario Android `0.3.0` (API en Fly.io + PostgreSQL en Supabase, contador local de pasos, mapa nativo interactivo MapLibre/OpenFreeMap oscuro/claro, parciales por km, compartir con foto estilo Strava y `expo-updates` habilitado).

Este documento organiza las próximas mejoras priorizadas por **impacto en el entrenamiento diario** y **costo de despliegue** (si salen por `eas update` sobre el `.apk` `0.3.0` o si requieren compilar un binario nativo nuevo).

---

## Resumen rápido

|  #  | Mejora                                            | Áreas                                         | Migración DB | Despliegue         | Prioridad |
| :-: | :------------------------------------------------ | :-------------------------------------------- | :----------: | :----------------- | :-------: |
|  1  | Mapa GPS en vivo durante Cardio                   | `apps/mobile`                                 |      No      | `eas update` (OTA) |   Alta    |
|  2  | Calculadora visual de discos en barra (Modo Gym)  | `@forja/domain`, `apps/mobile`                |      No      | `eas update` (OTA) |   Alta    |
|  3  | Series efectivas semanales por grupo muscular     | `@forja/domain`, `apps/mobile`                |      No      | `eas update` (OTA) |   Alta    |
|  4  | Gráfico de evolución de peso corporal y tendencia | `@forja/domain`, `apps/mobile`                |      No      | `eas update` (OTA) |   Alta    |
|  5  | Sugerencia de sobrecarga progresiva en Modo Gym   | `@forja/domain`, `apps/mobile`                |      No      | `eas update` (OTA) |   Media   |
|  6  | Sync unificado, botón "Sincronizar ahora" y CSV   | `@forja/domain`, `apps/mobile`                |      No      | `eas update` (OTA) |   Alta    |
|  7  | Notificaciones del descanso con pantalla apagada  | `apps/mobile` (`expo-notifications`)          |      No      | Nuevo `.apk`       |   Media   |
|  8  | Superseries en Modo Gym y medidas/fotos progreso  | `@forja/domain`, `apps/api`, `apps/mobile`    | PG + SQLite  | Nuevo `.apk` / OTA |   Baja    |
|  9  | Dominio propio (`api.huayralabs.com`) y descarga  | Infraestructura (Fly.io + DNS + web estática) |      No      | Infraestructura    |   Media   |

---

## Bloque A — Salen directo por `eas update` (sin compilar `.apk`)

Todas estas mejoras aprovechan librerías nativas ya presentes en el `.apk` `0.3.0` (`@maplibre/maplibre-react-native`, `react-native-svg`, `expo-sharing`, `expo-sqlite`).

### 1. Mapa GPS en vivo durante Cardio (`CardioLiveScreen`)

- **Problema que resuelve:** hoy el recorrido GPS recién se ve al finalizar la sesión en `CardioDetailScreen`.
- **Qué agrega:**
  - Vista colapsable o panel superior en `CardioLiveScreen` mostrando el mapa MapLibre en tiempo real con el trazo naranja creciendo a medida que llegan fixes GPS, marcador de posición actual y botón para centrar.
  - Mantiene el toggle Oscuro/Claro de OpenFreeMap y el modo solo-métricas para ahorrar batería si el usuario lo colapsa.
- **Dónde vive:** `apps/mobile/src/features/activity/components/CardioLiveScreen.tsx` reutilizando `FORJA_DARK_MAP_STYLE_URL` / `FORJA_LIGHT_MAP_STYLE_URL` y `routePoints` ya acumulados en `useCardioLiveController`.

### 2. Calculadora visual de discos en barra (Modo Gym)

- **Problema que resuelve:** calcular mentalmente qué discos poner en cada lado de la barra entre series cansa y lleva a errores.
- **Qué agrega:**
  - Algoritmo puro `calculateBarbellPlates(targetWeight, barWeight, availablePlates)` en `@forja/domain` (soporta `kg` y `lb`, barra olímpica `20 kg`, barra `15 kg`, barra `10 kg` y discos estándar configurables).
  - `BottomSheet` táctil en `LiveWorkoutScreen`: al tocar un ícono de barra junto al peso de una serie, dibuja ambos lados de la barra con discos coloreados y el peso exacto alcanzable.
- **Verificación:** tests unitarios en `tests/domain/` para pesos exactos, pesos menores a la barra, redondeo al disco más cercano y `kg`/`lb`.

### 3. Series efectivas semanales por grupo muscular

- **Problema que resuelve:** el volumen total en kg no muestra si falta estímulo en espalda, isquios o deltoides.
- **Qué agrega:**
  - Función pura `summarizeWeeklyMuscleSets(sessions, exercises, weekStart)` en `@forja/domain` que cuenta series completadas excluyendo `CALENTAMIENTO` (regla no negociable #10) agrupadas por `primaryMuscleGroup` (y opcionalmente 0.5 por músculo secundario).
  - Tarjeta de barras horizontales en `ProgressScreen` comparando la semana actual contra un rango orientativo (ej. 10–20 series/semana por grupo).
- **Verificación:** tests en `tests/domain/` validando exclusión de `CALENTAMIENTO` y series sin completar.

### 4. Gráfico de evolución de peso corporal y tendencia (7 días)

- **Problema que resuelve:** `body_weight_logs` ya se persiste en la API, pero el usuario solo ve el último peso registrado.
- **Qué agrega:**
  - Función pura `buildWeightTrendSeries(logs)` en `@forja/domain` con promedio móvil de 7 días para suavizar fluctuaciones diarias de agua/sodio.
  - Gráfico `LineChart` en `ProfileScreen` o `ProgressScreen` con peso real, línea de tendencia y variación de los últimos 30 días (`+0.6 kg` / `-1.2 kg`).

### 5. Sugerencia de sobrecarga progresiva en Modo Gym

- **Problema que resuelve:** decidir cuándo subir peso o repeticiones respecto al último entrenamiento del mismo ejercicio.
- **Qué agrega:**
  - Regla pura `suggestNextTarget(lastPerformance, targetRepsMax, incrementKg)` en `@forja/domain`: si en la última sesión todas las series efectivas alcanzaron el tope del rango objetivo (ej. `3 × 12 @ 60 kg`), sugiere subir peso (`+2.5 kg` en compuestos / `+1.25 kg` en aislamiento) o sumar `+1 rep` si aún no llegó al tope.
  - Pill discreta en `LiveWorkoutScreen` junto a la referencia de última marca, aplicable con un toque sin forzar al usuario.

### 6. Motor de sincronización unificado, botón "Sincronizar ahora" y exportación CSV

- **Problema que resuelve:**
  1. Hoy cada feature dispara su propio `createSyncEngine` sobre la misma tabla `sync_queue`, lo que incrementa `attempts` en items de otros módulos hasta que corre su motor correspondiente.
  2. El usuario no tiene un lugar central para ver si hay operaciones pendientes ni para respaldar sus datos en archivo.
- **Qué agrega:**
  - Registro único de handlers (`exercises`, `routines`, `workouts`, `activity`) en un solo `flushAllPendingSync()` en `apps/mobile/src/shared/sync/`, filtrando o despachando cada `entityType` sin marcar falsos fallos.
  - En `ProfileScreen`: estado de sincronización (`Todo sincronizado` o `N cambios pendientes`), botón **"Sincronizar ahora"** y botón **"Exportar historial (CSV)"** generando archivos de sesiones de gym, cardio y PRs compartibles vía `expo-sharing`.

---

## Bloque B — Mejoras más grandes (requieren nuevo `.apk`, migraciones o infraestructura)

### 7. Notificaciones locales del temporizador de descanso (`expo-notifications`)

- **Problema que resuelve:** hoy el temporizador de descanso funciona por timestamp y vibra si la app está en primer plano, pero no avisa si el usuario bloquea la pantalla o cambia a otra app.
- **Qué agrega:**
  - Instalar `expo-notifications`, solicitar permiso `POST_NOTIFICATIONS` (ya declarado en `app.json`) y programar una notificación local exacta al timestamp `restTimerEndsAt`, cancelándola si el usuario salta o modifica el descanso (`-15s` / `+15s`).
- **Despliegue:** requiere compilar un nuevo `.apk` (`0.4.0`).

### 8. Superseries en Modo Gym + medidas corporales y fotos de progreso

- **Alcance:**
  - **Superseries:** campo opcional `supersetGroupId` en `routine_day_exercises` y `workout_session_exercises` (migración PG + SQLite) para alternar automáticamente entre ejercicios A/B antes de disparar el descanso largo.
  - **Medidas y fotos de progreso:** nueva tabla `body_measurements` (cintura, pecho, brazo, muslo) + fotos locales privadas con comparador lado a lado (reutilizando `expo-image-picker`).

### 9. Dominio propio (`api.huayralabs.com`) y página de descarga

- **Alcance:**
  - Conectar dominio custom en Fly.io (`fly certs add api.huayralabs.com`) con TLS automático y actualizar `EXPO_PUBLIC_API_URL` en EAS Environment Variables.
  - Landing estática minimalista (Cloudflare Pages gratis) con enlace al último `.apk` de preview para compartir Forja con testers/amigos.
