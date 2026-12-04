import { DomainError } from '../../../../common/filters/domain-exception.filter';

export class AuthDomainError extends DomainError {}

export class EmailAlreadyInUseError extends AuthDomainError {
  constructor() {
    super('Ya existe una cuenta registrada con ese correo electrónico.');
  }
}

export class InvalidCredentialsError extends AuthDomainError {
  constructor() {
    super('Correo electrónico o contraseña incorrectos.');
  }
}

export class InvalidRefreshTokenError extends AuthDomainError {
  constructor() {
    super('El refresh token es inválido o expiró. Iniciá sesión nuevamente.');
  }
}

export class RefreshTokenReuseDetectedError extends AuthDomainError {
  constructor() {
    super('Se detectó reutilización de sesión. Por seguridad la sesión fue revocada.');
  }
}

export class UserNotFoundError extends AuthDomainError {
  constructor(userId: string) {
    super(`Usuario ${userId} no encontrado.`);
  }
}
