import { DomainError } from '../../../../common/filters/domain-exception.filter';

export class RoutineDomainError extends DomainError {}

export class RoutineNotFoundError extends RoutineDomainError {
  constructor(routineId: string) {
    super(`Rutina ${routineId} no encontrada.`);
  }
}

export class RoutineForbiddenError extends RoutineDomainError {
  constructor() {
    super('No tenés permisos para modificar o activar esta rutina.');
  }
}

export class RoutineAlreadyArchivedError extends RoutineDomainError {
  constructor() {
    super('La rutina ya se encuentra archivada.');
  }
}

export class RoutineExerciseNotFoundError extends RoutineDomainError {
  constructor(missingIds: readonly string[]) {
    super(`Ejercicios no encontrados o sin acceso: ${missingIds.join(', ')}.`);
  }
}
