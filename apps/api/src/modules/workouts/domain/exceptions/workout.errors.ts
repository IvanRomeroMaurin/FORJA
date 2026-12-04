import { DomainError } from '../../../../common/filters/domain-exception.filter';

export class WorkoutSessionNotFoundError extends DomainError {
  constructor(sessionId: string) {
    super(`No se encontró la sesión de entrenamiento "${sessionId}".`);
  }
}

export class WorkoutSessionForbiddenError extends DomainError {
  constructor() {
    super('No tenés permiso para acceder o modificar esta sesión de entrenamiento.');
  }
}

export class WorkoutExerciseNotFoundError extends DomainError {
  constructor(missingIds: readonly string[]) {
    super(
      `Uno o más ejercicios de la sesión no existen o no son visibles: ${missingIds.join(', ')}.`,
    );
  }
}
