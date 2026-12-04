# Arquitectura de `apps/mobile`

Las reglas internas de la app React Native / Expo y **la receta para agregar un feature nuevo**. Leelo antes de tocar `apps/mobile`.

Implementación de referencia inicial: **`apps/mobile/src/features/home`**.

---

## 1. Rol de `apps/mobile` (Offline-First sin duplicar dominio)

| Hace                                                                             | No hace                                                                          |
| :------------------------------------------------------------------------------- | :------------------------------------------------------------------------------- |
| Renderiza pantallas y controles táctiles (NativeWind, operación a una mano).     | Escribir o duplicar fórmulas/reglas de negocio puras (viven en `@forja/domain`). |
| Maneja estado en vivo de sesión en Zustand (cronómetro, descanso, serie activa). | Consultar PostgreSQL directo ni importar nada de `apps/api`.                     |
| Persiste datos offline en Expo SQLite + Drizzle y encola sync hacia `apps/api`.  | Guardar tokens JWT en AsyncStorage o SQLite (solo `expo-secure-store`).          |
| Lee sensores nativos (Health Connect pasos, GPS, notificaciones locales).        | Llamar `fetch` o SQLite desde componentes visuales (`components/`).              |

> Si estás por escribir una fórmula de cálculo o un `if` de regla de negocio pura en `apps/mobile`, su lugar es `@forja/domain` (si debe funcionar offline y en servidor) o un use case de `apps/api` (si es autoridad del servidor).

---

## 2. Estructura y regla de dependencias (`app → features → shared`)

Decidida en [ADR-0012](./decisions/0012-arquitectura-mobile-app-features-shared.md). Las dependencias fluyen en **una sola dirección**, verificada en `error` por `eslint-plugin-boundaries`:

```mermaid
graph LR
    APP["app/<br/>Thin Shell (solo rutas Expo Router)"]
    FEAT["features/&lt;modulo&gt;/<br/>index.ts → components → hooks → store / data"]
    SH["shared/<br/>ui, api, db, storage, hooks, lib"]
    DOM["@forja/domain<br/>Zod, enums, fórmulas puras"]

    APP -->|"solo vía index.ts"| FEAT
    APP --> SH
    FEAT --> SH
    FEAT --> DOM
    SH --> DOM
```

```text
apps/mobile/src/
├── app/                         # Thin Shell: SOLO rutas Expo Router (15-40 líneas)
│   ├── _layout.tsx              # Providers globales (QueryClientProvider, navegación)
│   └── index.tsx                # Monta HomeScreen desde @/features/home
├── features/                    # Una carpeta autocontenida por módulo de negocio
│   └── <modulo>/
│       ├── index.ts             # ÚNICA puerta pública del feature
│       ├── components/          # Pantallas (<Modulo>Screen.tsx) y piezas visuales puras
│       ├── hooks/               # Controllers (use<Modulo>Controller.ts) y hooks de TanStack Query
│       ├── store/               # Store Zustand (solo si maneja estado efímero en vivo)
│       └── data/                # Acceso a datos separado por fuente:
│           ├── <modulo>.local.ts   # Queries Drizzle sobre Expo SQLite + cola offline
│           └── <modulo>.remote.ts  # Llamadas HTTP vía shared/api/client + schemas @forja/domain
└── shared/                      # Infraestructura y UI transversal SIN conocimiento de ningún dominio
    ├── ui/                      # Componentes visuales base (botones ≥48dp, inputs, cards, estados)
    ├── api/                     # client.ts (apiFetch + refresh JWT) y query-client.ts
    ├── db/                      # client.ts (expo-sqlite + Drizzle) y schema.ts
    ├── storage/                 # secure-storage.ts (wrapper sobre expo-secure-store)
    ├── hooks/                   # Hooks genéricos sin dominio (ej. conectividad, teclado)
    └── lib/                     # Utilidades puras de presentación/dispositivo sin dominio
```

### Fronteras verificadas automáticamente por ESLint (`error`)

1. **`shared/`** nunca importa nada de `features/` ni de `app/`. Lo que necesite de un dominio lo recibe por props.
2. **`features/`** nunca importa nada de `app/`.
3. **`app/` (Thin Shell)** solo importa features a través de su `index.ts` (`@/features/<modulo>`) y nunca toca `shared/db/`.
4. **Aislamiento entre features:** un feature solo puede importar otro a través de su `index.ts` (`@/features/<otro>`), nunca subcarpetas internas (`components/`, `hooks/`, `store/`, `data/`). Sin ciclos entre features.
5. **Aislamiento de `components/`:** los componentes visuales nunca importan `data/`, `shared/db/`, `shared/api/`, `shared/storage/`, `drizzle-orm`, `expo-sqlite` ni `expo-secure-store`. Siempre pasan por un hook controller (`hooks/use<X>Controller.ts`).

> **Prueba de aislamiento:** si borrás `src/features/<modulo>/`, el único otro lugar que deberías tocar es su archivo de ruta en `src/app/`.

---

## 3. Qué va en cada carpeta (criterio operativo)

| Si estás escribiendo...                                          | Va en                                                           |
| :--------------------------------------------------------------- | :-------------------------------------------------------------- |
| Un archivo de ruta o layout de Expo Router                       | `src/app/` (máximo ~30 líneas, sin lógica)                      |
| Una pantalla o componente visual (NativeWind)                    | `features/<modulo>/components/` (`<Modulo>Screen.tsx` + piezas) |
| Estado de pantalla, handlers, orquestación de queries/mutaciones | `features/<modulo>/hooks/use<Modulo>Controller.ts`              |
| Cronómetro, temporizador de descanso o sesión activa en vivo     | `features/<modulo>/store/` (Zustand)                            |
| Lecturas/escrituras a Expo SQLite (Drizzle) y encolado offline   | `features/<modulo>/data/<modulo>.local.ts`                      |
| Llamadas HTTP a `apps/api` validadas con Zod                     | `features/<modulo>/data/<modulo>.remote.ts`                     |
| Un botón, card, input o estado vacío reutilizable en toda la app | `src/shared/ui/` (cero imports de dominio)                      |
| Una fórmula de calorías, 1RM, volumen efectivo o schema Zod      | `packages/domain` (`@forja/domain`)                             |

---

## 4. Cómo partir una pantalla (SOLID en React Native)

- **Una responsabilidad por pieza:** cada pantalla se parte en un controller (`use<X>Controller`), componentes que solo muestran (`<X>Screen` y subcomponentes hoja) y funciones de acceso a datos en `data/`.
- **Límites de tamaño:** si un archivo supera ~300 líneas o un componente supera ~150 líneas, partilo en piezas más chicas.
- **Props chicas:** si un subcomponente usa 3 campos, recibe esos 3 campos, no el objeto entero de la sesión o rutina.
- **Componentes desacoplados de datos:** como `components/` no importa `data/` ni `shared/api/` ni `shared/db/`, se puede rediseñar la UI sin tocar persistencia ni sync, y testear controllers/datos en `tests/mobile/` con mocks planos.
- **Manejo de errores explícito:** toda pantalla que consulta datos define estados de carga, vacío y error con recuperación clara; en modo offline, las operaciones locales nunca fallan por falta de red y reflejan el estado de sincronización pendiente cuando corresponde.

---

## 5. Dónde vive cada tipo de estado

| Tipo de estado                 | Herramienta                 | Ubicación                                                            |
| :----------------------------- | :-------------------------- | :------------------------------------------------------------------- |
| **Persistencia offline**       | Expo SQLite + Drizzle       | `src/shared/db/` + `features/<mod>/data/<mod>.local.ts`              |
| **Estado en vivo de sesión**   | Zustand                     | `features/<mod>/store/`                                              |
| **Sincronización remota**      | TanStack Query + `apiFetch` | `src/shared/api/` + `features/<mod>/data/<mod>.remote.ts` + `hooks/` |
| **Credenciales JWT**           | Expo Secure Store           | `src/shared/storage/secure-storage.ts`                               |
| **Contratos y cálculos puros** | `@forja/domain`             | `packages/domain/`                                                   |

---

## 6. UX móvil en movimiento y sensores nativos

- **Operación con una sola mano:** acciones primarias (completar serie, iniciar descanso, pausar cardio) ubicadas en la zona inferior alcanzable con el pulgar, con áreas táctiles mínimas de `48x48 dp`.
- **Cero bloqueo por red en entrenamiento:** Modo Gym y Cardio En Vivo leen y escriben únicamente contra SQLite + Zustand.
- **Pasos:** Health Connect (Android) mediante lectura agregada bajo demanda / intervalo razonable.
- **GPS (Cardio en vivo):** `expo-location` + `expo-task-manager` solo mientras la sesión está activa, deteniendo explícitamente la suscripción al pausar o finalizar.
- **Temporizador de descanso:** basado en timestamp de fin + notificación local (`expo-notifications`), nunca solo `setInterval` en JS.

---

## 7. Receta: agregar un feature nuevo en `apps/mobile`

1. **Contratos compartidos:** confirmar que todos los DTOs Zod, enums y fórmulas existen en `@forja/domain`.
2. **Persistencia local (si guarda datos offline):**
   - Agregar las tablas en `src/shared/db/schema.ts`.
   - Generar la migración embebible con `pnpm --filter @forja/mobile db:generate`.
3. **Capa de datos del feature (`src/features/<modulo>/data/`):**
   - `<modulo>.local.ts`: operaciones Drizzle sobre `localDb` (y encolado offline cuando muta).
   - `<modulo>.remote.ts`: métodos tipados usando `apiFetch` (`@/shared/api/client`) + schemas de `@forja/domain`.
4. **Estado y controller:**
   - `store/` (Zustand) solo si el feature tiene estado efímero en vivo.
   - `hooks/use<Modulo>Controller.ts`: coordina `data/`, `store/` y TanStack Query, devolviendo un estado y acciones limpias.
5. **UI (`src/features/<modulo>/components/`):**
   - `<Modulo>Screen.tsx` + subcomponentes con NativeWind y estados vacío/cargando/error explícitos (sin tocar `data/` ni `shared/db/`).
6. **Superficie pública:** exportar en `src/features/<modulo>/index.ts` solo lo que consumen rutas u otros features.
7. **Ruta Thin Shell:** crear la pantalla en `src/app/...` (~15-30 líneas) importando únicamente desde `@/features/<modulo>`.
8. **Tests:** agregar tests unitarios en `tests/mobile/<modulo>.spec.ts` cubriendo stores, helpers de datos o lógica del controller con mocks planos.
9. **Verificación real:**
   ```bash
   pnpm run lint
   pnpm run format:check
   pnpm run typecheck
   pnpm run test
   ```
   Probar el flujo en Expo (y en modo avión si el feature opera offline).
10. **Docs:** actualizar `docs/status.md` (y crear ADR si hubo decisión de arquitectura).
