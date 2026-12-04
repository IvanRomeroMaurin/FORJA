import { DomainError } from '../../../../common/filters/domain-exception.filter';

export class CardioSessionNotFoundError extends DomainError {
  constructor(sessionId: string) {
    super(`No se encontró la sesión de cardio "${sessionId}".`);
  }
}

export class CardioSessionForbiddenError extends DomainError {
  constructor() {
    super('No tenés permiso para acceder o modificar esta sesión de cardio.');
  }
}

export class ActivityProfileIncompleteError extends DomainError {
  constructor() {
    super('Completá tu perfil biométrico para estimar distancia y calorías de tus pasos.');
  }
}
