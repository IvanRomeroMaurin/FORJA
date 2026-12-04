import '../config/load-env';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { DEFAULT_ROUTINE_TEMPLATES } from '@forja/domain';
import { buildPgPoolConfig } from './pg-pool.config';
import { routineDayExercises, routineDays, routines } from './schema';

async function seedRoutineTemplates(): Promise<void> {
  const connectionString = process.env.DATABASE_URL ?? process.env.DATABASE_MIGRATION_URL;
  if (!connectionString) {
    throw new Error('Definí DATABASE_URL para ejecutar el seed de plantillas de rutinas.');
  }

  const pool = new Pool(buildPgPoolConfig(connectionString));
  const db = drizzle(pool);

  try {
    await db.transaction(async (tx) => {
      const now = new Date();
      for (const template of DEFAULT_ROUTINE_TEMPLATES) {
        await tx
          .insert(routines)
          .values({
            id: template.id,
            userId: null,
            slug: template.slug,
            name: template.name,
            description: template.description,
            isTemplate: true,
            isActive: false,
            archivedAt: null,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: routines.id,
            set: {
              slug: template.slug,
              name: template.name,
              description: template.description,
              updatedAt: now,
            },
          });

        // Reemplazamos días y ejercicios de la plantilla atómicamente para mantener idempotencia.
        await tx.delete(routineDays).where(eq(routineDays.routineId, template.id));

        for (const day of template.days) {
          await tx.insert(routineDays).values({
            id: day.id,
            routineId: template.id,
            name: day.name,
            orderIndex: day.orderIndex,
            updatedAt: now,
          });

          if (day.exercises.length > 0) {
            await tx.insert(routineDayExercises).values(
              day.exercises.map((exercise) => ({
                id: exercise.id,
                routineDayId: day.id,
                exerciseId: exercise.exerciseId,
                orderIndex: exercise.orderIndex,
                targetSets: exercise.targetSets,
                targetRepsMin: exercise.targetRepsMin,
                targetRepsMax: exercise.targetRepsMax,
                restSeconds: exercise.restSeconds,
                notes: exercise.notes,
              })),
            );
          }
        }
      }
    });

    console.log(
      `Seed completado: ${DEFAULT_ROUTINE_TEMPLATES.length} plantillas de rutinas sincronizadas.`,
    );
  } finally {
    await pool.end();
  }
}

seedRoutineTemplates().catch((error: unknown) => {
  console.error('Error ejecutando seed de plantillas de rutinas:', error);
  process.exit(1);
});
