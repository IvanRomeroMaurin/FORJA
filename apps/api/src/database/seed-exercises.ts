import '../config/load-env';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { DEFAULT_EXERCISES_CATALOG } from '@forja/domain';
import { buildPgPoolConfig } from './pg-pool.config';
import { exerciseSecondaryMuscles, exercises } from './schema';

async function seedExercises(): Promise<void> {
  const connectionString = process.env.DATABASE_URL ?? process.env.DATABASE_MIGRATION_URL;
  if (!connectionString) {
    throw new Error('Definí DATABASE_URL para ejecutar el seed de ejercicios.');
  }

  const pool = new Pool(buildPgPoolConfig(connectionString));
  const db = drizzle(pool);

  try {
    await db.transaction(async (tx) => {
      const now = new Date();
      for (const item of DEFAULT_EXERCISES_CATALOG) {
        await tx
          .insert(exercises)
          .values({
            id: item.id,
            userId: null,
            slug: item.slug,
            name: item.name,
            primaryMuscleGroup: item.primaryMuscleGroup,
            exerciseType: item.exerciseType,
            equipment: item.equipment,
            description: item.description,
            archivedAt: null,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: exercises.id,
            set: {
              slug: item.slug,
              name: item.name,
              primaryMuscleGroup: item.primaryMuscleGroup,
              exerciseType: item.exerciseType,
              equipment: item.equipment,
              description: item.description,
              updatedAt: now,
            },
          });

        await tx
          .delete(exerciseSecondaryMuscles)
          .where(eq(exerciseSecondaryMuscles.exerciseId, item.id));

        if (item.secondaryMuscleGroups.length > 0) {
          await tx.insert(exerciseSecondaryMuscles).values(
            item.secondaryMuscleGroups.map((muscleGroup) => ({
              exerciseId: item.id,
              muscleGroup,
            })),
          );
        }
      }
    });

    console.log(
      `Seed completado: ${DEFAULT_EXERCISES_CATALOG.length} ejercicios globales sincronizados.`,
    );
  } finally {
    await pool.end();
  }
}

seedExercises().catch((error: unknown) => {
  console.error('Error ejecutando seed de ejercicios:', error);
  process.exit(1);
});
