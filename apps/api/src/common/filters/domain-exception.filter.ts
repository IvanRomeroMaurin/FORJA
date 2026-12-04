import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

/**
 * Error base que todas las excepciones de dominio deben extender.
 * DomainExceptionFilter lo usa como discriminador — cualquier subclase es atrapada
 * y traducida a un status HTTP sin acoplar `domain` ni `application` a NestJS HTTP.
 */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

/**
 * Mapeo explícito de nombre de clase de excepción de dominio a código HTTP.
 * Toda excepción nueva debe agregarse aquí; si falta, cae al default 422.
 */
export const DOMAIN_ERROR_HTTP_MAP: Record<string, HttpStatus> = {
  // Módulo auth
  EmailAlreadyInUseError: HttpStatus.CONFLICT,
  InvalidCredentialsError: HttpStatus.UNAUTHORIZED,
  InvalidRefreshTokenError: HttpStatus.UNAUTHORIZED,
  RefreshTokenReuseDetectedError: HttpStatus.UNAUTHORIZED,
  UserNotFoundError: HttpStatus.NOT_FOUND,

  // Módulo profile
  ProfileAlreadyExistsError: HttpStatus.CONFLICT,
  ProfileNotFoundError: HttpStatus.NOT_FOUND,
  UnderageUserError: HttpStatus.UNPROCESSABLE_ENTITY,
  BodyWeightLogNotFoundError: HttpStatus.NOT_FOUND,
  BodyWeightLogForbiddenError: HttpStatus.FORBIDDEN,
  CannotDeleteLastBodyWeightLogError: HttpStatus.CONFLICT,
  UserPreferencesNotFoundError: HttpStatus.NOT_FOUND,

  // Módulo exercises
  ExerciseNotFoundError: HttpStatus.NOT_FOUND,
  ExerciseForbiddenError: HttpStatus.FORBIDDEN,
  ExerciseAlreadyArchivedError: HttpStatus.CONFLICT,
  InvalidSecondaryMusclesError: HttpStatus.UNPROCESSABLE_ENTITY,

  // Módulo routines
  RoutineNotFoundError: HttpStatus.NOT_FOUND,
  RoutineForbiddenError: HttpStatus.FORBIDDEN,
  RoutineAlreadyArchivedError: HttpStatus.CONFLICT,
  RoutineExerciseNotFoundError: HttpStatus.UNPROCESSABLE_ENTITY,

  // Módulo workouts
  WorkoutSessionNotFoundError: HttpStatus.NOT_FOUND,
  WorkoutSessionForbiddenError: HttpStatus.FORBIDDEN,
  WorkoutExerciseNotFoundError: HttpStatus.UNPROCESSABLE_ENTITY,

  // Módulo activity
  CardioSessionNotFoundError: HttpStatus.NOT_FOUND,
  CardioSessionForbiddenError: HttpStatus.FORBIDDEN,
  ActivityProfileIncompleteError: HttpStatus.CONFLICT,
};

const DEFAULT_STATUS = HttpStatus.UNPROCESSABLE_ENTITY;

/**
 * Traduce excepciones de dominio a respuestas HTTP consistentes.
 * Registrado globalmente en `main.ts`.
 */
@Catch(DomainError)
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(exception: DomainError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = DOMAIN_ERROR_HTTP_MAP[exception.name] ?? DEFAULT_STATUS;

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(`Domain error [${exception.name}]: ${exception.message}`, exception.stack);
    }

    response.status(status).json({
      statusCode: status,
      error: exception.name,
      message: exception.message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
