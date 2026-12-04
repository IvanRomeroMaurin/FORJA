import { DomainError } from '../../../../common/filters/domain-exception.filter';

export class ExerciseDomainError extends DomainError {}

export class ExerciseNotFoundError extends ExerciseDomainError {
  constructor(exerciseId: string) {
    super(`Ejercicio ${exerciseId} no encontrado.`);
  }
}

export class ExerciseForbiddenError extends ExerciseDomainError {
  constructor() {
    super('No tenés permisos para modificar este ejercicio.');
  }
}

export class ExerciseAlreadyArchivedError extends ExerciseDomainError {
  constructor() {
    super('El ejercicio ya se encuentra archivado.');
  }
}

export class InvalidSecondaryMusclesError extends ExerciseDomainError {
  constructor() {
    super('El grupo muscular principal no puede repetirse en los músculos secundarios.');
  }
}
