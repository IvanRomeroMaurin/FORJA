# Arquitectura de Dominio Compartido (`packages/domain`)

Leé este documento antes de tocar cualquier archivo dentro de `packages/domain/`.

## 1. Propósito y fronteras

`@forja/domain` es el núcleo compartido en **TypeScript puro**. Su única dependencia de runtime permitida es `zod`.

**Qué vive aquí:**

- Contratos HTTP y de formularios (esquemas Zod + tipos inferidos con `z.infer`).
- Enums y constantes de negocio (grupos musculares, tipos de ejercicio, equipamiento, tipos de serie, disciplinas de cardio, unidades).
- Fórmulas y utilidades puras: conversiones (`kg <-> lb`, `km <-> mi`), cálculo de 1RM, volumen efectivo (excluyendo calentamiento), detección de PRs y cálculos metabólicos (TMB / METs / pasos).

**Qué NO puede vivir aquí:**

- Decoradores de NestJS, lógica HTTP, repositorios, consultas SQL/Drizzle, hooks de React o APIs de Expo. ESLint bloquea estos imports automáticamente.

## 2. Estructura

```text
packages/domain/src/
├── index.ts                  # Reexportación pública única
├── enums/                    # Constantes, Zod enums y tipos
├── contracts/                # DTOs de entrada/salida (un archivo por módulo)
├── calculations/             # Fórmulas puras (fuerza, cardio, calorías, PRs)
└── utils/                    # Conversiones y utilidades puras
```

## 3. Reglas de diseño

- Toda función de cálculo debe ser **determinista y pura** (sin leer `Date.now()` ni `Math.random()` adentro; recibir la fecha por parámetro si se necesita).
- Validar rangos inválidos explícitamente (`RangeError` para entradas imposibles como pesos negativos o repeticiones < 1).
- Un cambio de contrato en `contracts/` rompe compilación en `apps/api` y `apps/mobile` a la vez: actualizar ambos consumidores en el mismo PR.

## 4. Receta: agregar un contrato o regla en `@forja/domain`

1. **Verificar duplicados:** buscá en `packages/domain/src/` si ya existe un enum, schema o función reutilizable.
2. **Enums:** si la feature introduce nuevos valores discretos, agregalos en `src/enums/<dominio>.enums.ts` con array `as const`, `z.enum(...)` y tipo `z.infer`.
3. **Contrato Zod:** creá o editá `src/contracts/<modulo>.schema.ts` definiendo los schemas de request y response con límites concretos (longitudes mín/máx, rangos numéricos).
4. **Fórmula pura (si aplica):** agregá la función en `src/calculations/<modulo>.ts` con comentario JSDoc explicando la fórmula elegida y sus invariantes.
5. **Exportar:** reexportá los nuevos módulos desde `src/index.ts`.
6. **Tests unitarios obligatorios:** creá `tests/domain/<archivo>.spec.ts` en la raíz del repo cubriendo casos normales, bordes y entradas inválidas.
7. **Verificar:**
   ```bash
   pnpm run test
   pnpm --filter @forja/domain build
   pnpm run typecheck
   ```
8. **Docs:** actualizá `docs/status.md`.
