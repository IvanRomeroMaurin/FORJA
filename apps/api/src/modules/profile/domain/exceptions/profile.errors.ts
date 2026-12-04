import { MIN_USER_AGE_YEARS } from '@forja/domain';
import { DomainError } from '../../../../common/filters/domain-exception.filter';

export class ProfileDomainError extends DomainError {}

export class ProfileAlreadyExistsError extends ProfileDomainError {
  constructor() {
    super('El onboarding biométrico de este usuario ya fue completado.');
  }
}

export class ProfileNotFoundError extends ProfileDomainError {
  constructor() {
    super('El perfil biométrico aún no fue completado.');
  }
}

export class UnderageUserError extends ProfileDomainError {
  constructor() {
    super(`Debés tener al menos ${MIN_USER_AGE_YEARS} años para usar Forja.`);
  }
}

export class BodyWeightLogNotFoundError extends ProfileDomainError {
  constructor(logId: string) {
    super(`Registro de peso corporal ${logId} no encontrado.`);
  }
}

export class BodyWeightLogForbiddenError extends ProfileDomainError {
  constructor() {
    super('No tenés permisos sobre este registro de peso corporal.');
  }
}

export class CannotDeleteLastBodyWeightLogError extends ProfileDomainError {
  constructor() {
    super(
      'No podés eliminar tu único registro de peso corporal mientras tu perfil biométrico esté activo.',
    );
  }
}

export class UserPreferencesNotFoundError extends ProfileDomainError {
  constructor() {
    super('No se encontraron las preferencias del usuario.');
  }
}
