# Documentación de Forja

Índice central y orden de lectura recomendado para cualquier desarrollador o agente de IA que se sume al repositorio.

## Orden de lectura recomendado

1. [AGENTS.md](../AGENTS.md) — Contrato de trabajo, comandos, reglas no negociables y convenciones.
2. [status.md](./status.md) — Qué está construido hoy, cómo se verificó y qué falta.
3. [alcance.md](./alcance.md) — Plan de alcance v1 (MVP): definición de terminado, prioridades P0/P1/P2, fases y decisiones pendientes.
4. [roadmap.md](./roadmap.md) — Plan de mejoras post-MVP / v2 (priorizadas por impacto y tipo de despliegue OTA vs `.apk`).
5. [architecture.md](./architecture.md) — Topología del sistema, Clean Architecture, dominio compartido y estrategia offline-first.
6. Guías por área (leer **antes** de modificar cada workspace):
   - [domain-architecture.md](./domain-architecture.md) — Reglas y receta de `packages/domain`.
   - [api-architecture.md](./api-architecture.md) — Reglas y receta de `apps/api`.
   - [mobile-architecture.md](./mobile-architecture.md) — Reglas y receta de `apps/mobile`.
7. [migraciones.md](./migraciones.md) — Cómo evolucionar el esquema de PostgreSQL y SQLite sin romper entornos.
8. [git-workflow.md](./git-workflow.md) — Flujo de ramas, Conventional Commits y Pull Requests.
9. [decisions/](./decisions/) — ADRs (_Architecture Decision Records_): por qué se tomaron las decisiones técnicas del proyecto.

## Material de referencia original

En [referencia/](./referencia/) se conservan los documentos de origen usados para estructurar el proyecto:

- [especificacion-forja-v1.md](./referencia/especificacion-forja-v1.md) — Especificación inicial de requerimientos y stack.
- [guia-documentacion-con-ia.md](./referencia/guia-documentacion-con-ia.md) — Metodología de documentación y trabajo con IA.
