# Arquitectura de `apps/api` (Monolito Modular)

Las reglas internas del backend NestJS y **la receta para agregar un módulo nuevo**. Leelo antes de tocar `apps/api`.

Implementación de referencia inicial: **`apps/api/src/modules/health`**. Cuando dudes de dónde va una pieza, revisá este documento y los módulos existentes antes de improvisar.

---

## 1. Las cuatro capas por módulo y la regla de dependencia

`apps/api` es un **Monolito Modular**: cada dominio de negocio vive en su propio directorio autocontenido `src/modules/<modulo>/` con cuatro capas concéntricas cuyas dependencias apuntan siempre hacia adentro (verificado por máquina con `eslint-plugin-boundaries`):

```mermaid
graph RL
    P["presentation<br/>controllers, guards, decorators"]
    I["infrastructure<br/>Drizzle repositories, mappers, adapters"]
    A["application<br/>use cases (1 clase = 1 .execute), DTOs"]
    D["domain<br/>entidades, ports, eventos, excepciones"]

    P --> A
    I --> A
    I --> D
    A --> D
```

| Capa               | Carpeta dentro de `src/modules/<modulo>/` | Qué contiene                                                                                                                                                            | Puede depender de                                                  |
| :----------------- | :---------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------- |
| **domain**         | `domain/`                                 | Entidades con comportamiento, puertos (interfaces + tokens `Symbol`), eventos, excepciones, tipos de creación/actualización (`*.types.ts`), defaults (`*.defaults.ts`). | `@forja/domain` (nada de NestJS ni Drizzle).                       |
| **application**    | `application/`                            | Use cases (1 clase = 1 caso de uso con `.execute()`), DTOs/schemas de entrada.                                                                                          | `domain/` del mismo módulo, `@forja/domain` y `common/contracts/`. |
| **infrastructure** | `infrastructure/`                         | `DrizzleXxxRepository` (solo queries), mappers raw→entidad, adaptadores de puertos (único lugar que importa `EventEmitter2` o proveedores externos).                    | `application/`, `domain/`, `database/`.                            |
| **presentation**   | `presentation/`                           | Controllers delgados, guards propios, pipes (`ZodValidationPipe`), decorators.                                                                                          | `application/`, `@forja/domain`.                                   |

### Estructura completa de `apps/api/src/`

```text
apps/api/src/
├── main.ts                                  # Prefijo /api/v1 + DomainExceptionFilter global
├── app.module.ts                            # EventEmitterModule + DatabaseModule + módulos de negocio
├── config/
│   ├── load-env.ts                          # Carga .env de la raíz del monorepo
│   └── env.schema.ts                        # Validación Zod de variables de entorno
├── database/
│   ├── database.module.ts                   # @Global() — exporta DatabaseService y UNIT_OF_WORK
│   ├── database.service.ts                  # .db deriva automáticamente a transaccionEnCurso
│   ├── drizzle-unit-of-work.ts              # Implementa IUnitOfWork + retiene eventos hasta commit
│   ├── transaccion-en-curso.ts              # AsyncLocalStorage<TransaccionEnCurso>
│   ├── migrate.ts                           # Runner de migraciones (DATABASE_MIGRATION_URL)
│   └── schema/index.ts                      # Reexportación de tablas Drizzle por módulo
├── common/
│   ├── contracts/                           # Contratos cross-módulo (interfaz mínima + token Symbol)
│   │   └── unit-of-work.contract.ts
│   ├── filters/
│   │   └── domain-exception.filter.ts       # DomainError + DOMAIN_ERROR_HTTP_MAP + @Catch(DomainError)
│   └── pipes/
│       └── zod-validation.pipe.ts           # Validación de DTOs con schemas de @forja/domain
└── modules/
    └── <modulo>/
        ├── <modulo>.module.ts
        ├── domain/
        │   ├── entities/
        │   ├── exceptions/
        │   ├── events/
        │   └── ports/
        ├── application/
        │   ├── dto/
        │   └── use-cases/
        ├── infrastructure/
        │   ├── mappers/
        │   ├── persistence/
        │   └── adapters/
        └── presentation/
            ├── controllers/
            └── guards/
```

### Qué va en cada capa (criterio operativo)

| Si estás escribiendo...                                     | Va en                                                            |
| :---------------------------------------------------------- | :--------------------------------------------------------------- |
| Un `if` que decide algo del negocio                         | **use case** (`application/use-cases/`)                          |
| Un `if` sobre campos de una entidad (`session.canAddSet()`) | **método de la entidad** con nombre de negocio                   |
| Un filtro de query (`eq(routines.userId, userId)`)          | **repositorio** (`infrastructure/persistence/`)                  |
| Validación de forma del input (requerido, rango, formato)   | **schema Zod** en `@forja/domain` + `ZodValidationPipe`          |
| Validación de negocio (ejercicio duplicado, rutina ajena)   | **use case**                                                     |
| Traducción fila Drizzle → entidad de dominio                | **mapper** (`infrastructure/mappers/`)                           |
| `EventEmitter2.emit(...)`                                   | **adaptador** (`infrastructure/adapters/`), nunca en el use case |

> **Un controller con un `if` de negocio está mal ubicado. Un repositorio con un `if` de negocio está mal ubicado.**

---

## 2. La entidad de dominio: forma obligatoria

Una entidad no es un _data-bag_ con getters. Todos los atributos van como `public readonly` en el constructor, uno por parámetro posicional:

```ts
export class Routine {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly name: string,
    public readonly isActive: boolean,
    public readonly isTemplate: boolean,
  ) {}

  canBeEditedBy(actorUserId: string): boolean {
    return !this.isTemplate && this.userId === actorUserId;
  }
}
```

- **Nunca** escribir wrappers `constructor(private readonly data: RowType) {}` con getters triviales.
- Un mapper estático (`RoutineMapper.toDomain(raw)`) construye la entidad **campo por campo**.
- Los puertos de repositorio reciben tipos propios del dominio en `domain/entities/<modulo>.types.ts` en `camelCase` semántico (no nombres de columna `snake_case` ni DTOs HTTP crudos).
- El campo de soft-delete (`archivedAt` / `deletedAt`) **nunca** aparece en el tipo de `Update`; solo un método dedicado (`archive()` / `delete()`) puede modificarlo.
- Los defaults del ciclo de vida (`isActive: false`, `isTemplate: false`) viven en `domain/entities/<modulo>.defaults.ts`, no como `?? false` repartidos entre use cases y mappers.

---

## 3. Errores: excepciones de dominio, nunca HTTP

Los use cases **no conocen HTTP** ni importan excepciones de `@nestjs/common` (ver [ADR-0009](./decisions/0009-excepciones-de-dominio-y-filter-global.md)):

```ts
// ❌ en un use case
throw new NotFoundException(`Rutina ${id} no existe`);

// ✅
throw new RoutineNotFoundError(id);
```

1. Cada módulo define `domain/exceptions/<modulo>.errors.ts` con una clase base que extiende `DomainError` (de `common/filters/domain-exception.filter.ts`) y sus subclases concretas.
2. `DomainExceptionFilter`, registrado globalmente en `main.ts`, las traduce al código HTTP definido en `DOMAIN_ERROR_HTTP_MAP`.
3. **Regla crítica:** agregar explícitamente cada excepción nueva a `DOMAIN_ERROR_HTTP_MAP`. Si falta, cae al default `422 Unprocessable Entity` sin warnings ni errores de compilación (falla silenciosa).

---

## 4. Comunicación entre módulos: contratos en `common/contracts/`

**Un use case nunca importa un archivo de otro módulo** (`../../../<otro>/...`), ni siquiera si está exportado (ver [ADR-0008](./decisions/0008-contratos-entre-modulos.md); ESLint lo bloquea).

El patrón en 4 pasos:

1. Definir el contrato en `src/common/contracts/<algo>.contract.ts`: interfaz **mínima** (solo el método necesario, no la entidad entera) + token `Symbol`.
2. El módulo dueño del dato hace que su use case existente **implemente también** esa interfaz (`GetExerciseByIdUseCase implements IExerciseLookupContract`).
3. En `<dueño>.module.ts`, exponer el token con `useExisting`:
   ```ts
   { provide: EXERCISE_LOOKUP_CONTRACT, useExisting: GetExerciseByIdUseCase }
   ```
   y exportarlo en `exports: [EXERCISE_LOOKUP_CONTRACT]`.
4. El consumidor importa el módulo dueño en sus `imports` de NestJS (para la DI), pero sus use cases solo importan el contrato desde `common/contracts/`.

La misma regla aplica a los datos: un módulo no hace `JOIN` dentro de tablas de otro módulo para saltarse sus reglas; pide el dato al módulo dueño vía contrato (o batchea IDs con `inArray` cuando consulta múltiples registros).

---

## 5. Operaciones multi-paso: Unidad de Trabajo (`IUnitOfWork`)

Cuando un use case orquesta varios repositorios o use cases que deben confirmarse o revertirse **juntos** (por ejemplo: cerrar una sesión de gym, guardar series y actualizar PRs en una misma operación):

```ts
@Inject(UNIT_OF_WORK) private readonly unitOfWork: IUnitOfWork;

await this.unitOfWork.execute(async () => {
  // Todos los repositorios invocados aquí usan automáticamente la misma transacción Drizzle
});
```

- `DatabaseService.db` consulta `transaccionEnCurso` (`AsyncLocalStorage`) en cada acceso: los repositorios no cambian ni reciben `tx?` como parámetro.
- Los eventos de dominio emitidos dentro de `execute()` se retienen y se despachan **recién al confirmar**; si se lanza una excepción de dominio, la transacción hace rollback automático y ningún evento sale (ver [ADR-0010](./decisions/0010-eventos-por-puerto-propio-y-unidad-de-trabajo.md)).
- **Nunca abrir `db.transaction()` a mano en un use case para coordinar múltiples pasos.**

---

## 6. Eventos de dominio por puerto propio

Los side-effects (actualizar estadísticas/PRs, enviar email de recuperación, auditoría) no se escriben inline dentro del use case principal:

- Puerto en `domain/ports/<modulo>-event-publisher.port.ts` (interfaz con métodos tipados + token `Symbol`).
- Adaptador en `infrastructure/adapters/<modulo>-event-publisher.adapter.ts` (el **único** archivo del módulo que importa `EventEmitter2`; ESLint bloquea `EventEmitter2` en `application`).

---

## 7. Receta: agregar un módulo nuevo

### 1 · Contrato compartido (`@forja/domain`)

1. Definir o actualizar enums, schemas Zod de request/response y fórmulas puras en `packages/domain/src/` (ver `docs/domain-architecture.md`).

### 2 · Dominio (`src/modules/<modulo>/domain/`)

2. `domain/entities/<modulo>.entity.ts` — entidad con atributos `public readonly` posicionales y métodos de negocio.
3. `domain/entities/<modulo>.types.ts` — tipos de creación/actualización en `camelCase` semántico (sin campo de borrado/archivado en `Update`).
4. `domain/entities/<modulo>.defaults.ts` — defaults del ciclo de vida.
5. `domain/ports/<modulo>-repository.port.ts` — interfaz del repositorio + token `Symbol`.
6. `domain/exceptions/<modulo>.errors.ts` — clase base que extiende `DomainError` + subclases concretas.
7. `domain/ports/<modulo>-event-publisher.port.ts` + `domain/events/` si el módulo emite eventos.

### 3 · Persistencia (si requiere tablas nuevas en PostgreSQL)

8. Crear `src/database/schema/<modulo>.schema.ts` y reexportarlo en `src/database/schema/index.ts`.
9. Generar y aplicar migración: `./scripts/db.sh new <nombre>` → revisar SQL en `apps/api/drizzle/` → `./scripts/db.sh migrate && ./scripts/db.sh validate && ./scripts/db.sh dump`.

### 4 · Aplicación (`src/modules/<modulo>/application/`)

10. `application/use-cases/<accion>-<recurso>.use-case.ts` — 1 archivo = 1 clase con `.execute()`. Validar reglas de negocio, propiedad del recurso (`userId` del token verificado, nunca del body), orquestar `IUnitOfWork` si hay varios pasos y emitir eventos por puerto propio.

### 5 · Infraestructura (`src/modules/<modulo>/infrastructure/`)

11. `infrastructure/mappers/<modulo>.mapper.ts` — `toDomain(raw)` campo por campo y traducción dominio → Drizzle.
12. `infrastructure/persistence/drizzle-<modulo>.repository.ts` — inyecta `DatabaseService` (`this.database.db`), un método = una query, cero `if` de negocio.
13. `infrastructure/adapters/` — adaptadores de `EventEmitter2` o proveedores externos.

### 6 · Presentación (`src/modules/<modulo>/presentation/`)

14. `presentation/controllers/<modulo>.controller.ts` — controller delgado: valida input con `ZodValidationPipe(SchemaDeForjaDomain)`, protege con `JwtAuthGuard`, llama **un** use case y devuelve su resultado.

### 7 · Cablear

15. `<modulo>.module.ts` — registra controllers, use cases, repositorios por token, adaptadores y contratos expuestos con `useExisting`.
16. Registrar el módulo en `src/app.module.ts`.
17. Agregar **cada excepción nueva** a `DOMAIN_ERROR_HTTP_MAP` en `src/common/filters/domain-exception.filter.ts`.

### 8 · Tests (en `tests/` en la raíz)

18. `tests/application/<accion>-<recurso>.spec.ts` — happy path, cada rama de error (`rejects.toThrow(XxxError)`) y verificación de propiedad/autorización. Mocks planos sin `TestingModule`.
19. `tests/domain/<entidad>-entity.spec.ts` — comportamiento de la entidad (solo métodos usados por use cases reales).

### 9 · Verificar y cerrar

20. Correr verificación completa:
    ```bash
    pnpm run lint
    pnpm run format:check
    pnpm run typecheck
    pnpm run build
    pnpm run test
    ```
21. Probar el endpoint real levantando la API (`pnpm run dev:api`) y pegándole con `curl`.
22. Actualizar `docs/status.md` (y agregar ADR si hubo decisión de arquitectura).

---

## 8. Tests (`tests/` por capa)

Ver [ADR-0011](./decisions/0011-tests-fuera-del-codigo-fuente.md).

- Los tests **no van co-localizados** dentro de `src/`. Viven en `tests/` en la raíz por capa: `tests/domain/`, `tests/application/`, `tests/infrastructure/`, `tests/integration/`, `tests/mobile/`.
- Imports con alias `@/` (apunta a `apps/api/src`), `@forja/domain` y `@mobile`.
- Naming sin sufijo de tipo: `check-health.use-case.ts` → `tests/application/check-health.spec.ts`.
- Mocks planos: `{ check: vi.fn() } as unknown as IHealthDatabaseProbe`, sin `Test.createTestingModule`.
- Mappers y repositorios triviales no llevan test unitario propio (si necesitan uno, tienen lógica mal ubicada).

---

## 9. Skills a consultar

El repo incluye skills en `.claude/skills/` para mantener el mismo nivel de calidad al construir módulos:

| Skill                                  | Cuándo                                                                         |
| :------------------------------------- | :----------------------------------------------------------------------------- |
| `forja-nueva-feature`                  | Receta completa de punta a punta para cualquier feature nueva en Forja.        |
| `forja-pr-checklist`                   | Auditoría antes de abrir PR.                                                   |
| `nestjs-modular-monolith`              | Cuando un use case necesita datos de otro módulo o evaluar límites de dominio. |
| `nestjs-clean-typescript`              | Revisar SRP/DIP en entidades, puertos y use cases.                             |
| `nestjs-patterns`                      | Crear o revisar módulos, guards, pipes o interceptors.                         |
| `nestjs-best-practices`                | Revisión de seguridad, DI y performance de un módulo terminado.                |
| `turborepo-monorepo`                   | Cambios de pipelines o dependencias entre workspaces.                          |
| `typescript-clean-code` / `clean-code` | Nombres, funciones chicas y eliminación de duplicación.                        |

---

## 9. Skills a consultar

El repo incluye skills en `.claude/skills/` para mantener el mismo nivel de calidad al construir módulos:

| Skill                                  | Cuándo                                                                         |
| :------------------------------------- | :----------------------------------------------------------------------------- |
| `forja-nueva-feature`                  | Receta completa de punta a punta para cualquier feature nueva en Forja.        |
| `forja-pr-checklist`                   | Auditoría antes de abrir PR.                                                   |
| `nestjs-modular-monolith`              | Cuando un use case necesita datos de otro módulo o evaluar límites de dominio. |
| `nestjs-clean-typescript`              | Revisar SRP/DIP en entidades, puertos y use cases.                             |
| `nestjs-patterns`                      | Crear o revisar módulos, guards, pipes o interceptors.                         |
| `nestjs-best-practices`                | Revisión de seguridad, DI y performance de un módulo terminado.                |
| `turborepo-monorepo`                   | Cambios de pipelines o dependencias entre workspaces.                          |
| `typescript-clean-code` / `clean-code` | Nombres, funciones chicas y eliminación de duplicación.                        |
