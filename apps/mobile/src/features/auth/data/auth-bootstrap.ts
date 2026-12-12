import type { AuthUser } from '@forja/domain';
import { ApiRequestError } from '../../../shared/api/client';

export interface AuthBootstrapDeps {
  getAccessToken: () => Promise<string | null>;
  getRefreshToken: () => Promise<string | null>;
  clearTokens: () => Promise<void>;
  getCachedUser: () => Promise<AuthUser | null>;
  saveCachedUser: (user: AuthUser) => Promise<void>;
  clearCachedUser: () => Promise<void>;
  clearCachedProfile: () => Promise<void>;
  fetchMe: () => Promise<{ user: AuthUser }>;
  setAuthenticated: (user: AuthUser) => void;
  setUnauthenticated: () => void;
}

function isAuthRejectionError(error: unknown): boolean {
  return error instanceof ApiRequestError && (error.status === 401 || error.status === 403);
}

/**
 * Arranque offline-first: si hay tokens y un usuario cacheado, autentica al instante sin
 * esperar red y valida `/auth/me` en segundo plano. Solo cierra sesión ante `401`/`403` real
 * del servidor; los cortes de internet o `5xx` temporales preservan la sesión local.
 */
export async function runBootstrapAuthSession(deps: AuthBootstrapDeps): Promise<void> {
  const [accessToken, refreshToken, cachedUser] = await Promise.all([
    deps.getAccessToken(),
    deps.getRefreshToken(),
    deps.getCachedUser(),
  ]);

  if (!accessToken && !refreshToken) {
    deps.setUnauthenticated();
    return;
  }

  if (cachedUser) {
    deps.setAuthenticated(cachedUser);
  }

  try {
    // Si el accessToken venció, apiClient refresca automáticamente usando refreshToken.
    const { user } = await deps.fetchMe();
    await deps.saveCachedUser(user);
    deps.setAuthenticated(user);
  } catch (error) {
    if (isAuthRejectionError(error)) {
      await Promise.all([deps.clearTokens(), deps.clearCachedUser(), deps.clearCachedProfile()]);
      deps.setUnauthenticated();
      return;
    }

    // Sin conexión o error temporal del servidor: si ya teníamos usuario cacheado seguimos offline.
    // Si no había caché previa, no podemos identificar el userId para SQLite, pero conservamos
    // los tokens para que el próximo intento con red revalide sin pedir login.
    if (!cachedUser) {
      deps.setUnauthenticated();
    }
  }
}
