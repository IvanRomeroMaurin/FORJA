import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import jwt from 'jsonwebtoken';
import { loadApiEnv } from '../../config/env.schema';

export interface AuthenticatedUser {
  userId: string;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

interface AccessTokenJwtPayload {
  sub?: unknown;
  email?: unknown;
  typ?: unknown;
}

/**
 * Guard compartido para proteger endpoints autenticados mediante JWT de acceso.
 * Valida la firma HS256 y la expiración de forma stateless para evitar
 * dependencias circulares entre módulos consumidores (profile, routines, etc.) y auth.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly accessSecret: string;

  constructor() {
    this.accessSecret = loadApiEnv().JWT_ACCESS_SECRET;
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request);

    if (!token) {
      throw new UnauthorizedException('Token de acceso ausente o inválido.');
    }

    try {
      const decoded = jwt.verify(token, this.accessSecret, {
        algorithms: ['HS256'],
      }) as AccessTokenJwtPayload;

      if (
        decoded.typ !== 'access' ||
        typeof decoded.sub !== 'string' ||
        typeof decoded.email !== 'string'
      ) {
        throw new UnauthorizedException('Token de acceso inválido.');
      }

      request.user = {
        userId: decoded.sub,
        email: decoded.email,
      };
      return true;
    } catch {
      throw new UnauthorizedException('Token de acceso inválido o expirado.');
    }
  }

  private extractBearerToken(request: Request): string | null {
    const header = request.headers.authorization;
    if (!header) {
      return null;
    }
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return null;
    }
    return token;
  }
}
