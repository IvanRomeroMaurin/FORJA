import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@forja/domain';
import { ApiRequestError } from '@mobile/shared/api/client';
import {
  type AuthBootstrapDeps,
  runBootstrapAuthSession,
} from '../../apps/mobile/src/features/auth/data/auth-bootstrap';

const SAMPLE_USER: AuthUser = {
  id: '0195f000-0000-7000-8000-000000000001',
  email: 'ivan@forja.app',
  onboardingCompleted: true,
  createdAt: '2026-12-01T12:00:00.000Z',
};

function createDeps(overrides: Partial<AuthBootstrapDeps> = {}): AuthBootstrapDeps {
  return {
    getAccessToken: vi.fn(async () => 'access-1'),
    getRefreshToken: vi.fn(async () => 'refresh-1'),
    clearTokens: vi.fn(async () => undefined),
    getCachedUser: vi.fn(async () => SAMPLE_USER),
    saveCachedUser: vi.fn(async () => undefined),
    clearCachedUser: vi.fn(async () => undefined),
    clearCachedProfile: vi.fn(async () => undefined),
    fetchMe: vi.fn(async () => ({ user: SAMPLE_USER })),
    setAuthenticated: vi.fn(),
    setUnauthenticated: vi.fn(),
    ...overrides,
  };
}

describe('runBootstrapAuthSession (offline-first)', () => {
  it('mantiene la sesión autenticada sin internet cuando hay usuario cacheado y no borra tokens', async () => {
    const deps = createDeps({
      fetchMe: vi.fn(async () => {
        throw new TypeError('Network request failed');
      }),
    });

    await runBootstrapAuthSession(deps);

    expect(deps.setAuthenticated).toHaveBeenCalledWith(SAMPLE_USER);
    expect(deps.setUnauthenticated).not.toHaveBeenCalled();
    expect(deps.clearTokens).not.toHaveBeenCalled();
    expect(deps.clearCachedUser).not.toHaveBeenCalled();
  });

  it('mantiene la sesión autenticada ante 503 temporal del servidor', async () => {
    const deps = createDeps({
      fetchMe: vi.fn(async () => {
        throw new ApiRequestError(503, 'Service unavailable');
      }),
    });

    await runBootstrapAuthSession(deps);

    expect(deps.setAuthenticated).toHaveBeenCalledWith(SAMPLE_USER);
    expect(deps.setUnauthenticated).not.toHaveBeenCalled();
    expect(deps.clearTokens).not.toHaveBeenCalled();
  });

  it('cierra sesión y limpia tokens y cachés solo cuando el servidor responde 401', async () => {
    const deps = createDeps({
      fetchMe: vi.fn(async () => {
        throw new ApiRequestError(401, 'Token revocado');
      }),
    });

    await runBootstrapAuthSession(deps);

    expect(deps.clearTokens).toHaveBeenCalledTimes(1);
    expect(deps.clearCachedUser).toHaveBeenCalledTimes(1);
    expect(deps.clearCachedProfile).toHaveBeenCalledTimes(1);
    expect(deps.setUnauthenticated).toHaveBeenCalledTimes(1);
  });

  it('sin caché previa y sin internet no borra tokens para revalidar al volver conexión', async () => {
    const deps = createDeps({
      getCachedUser: vi.fn(async () => null),
      fetchMe: vi.fn(async () => {
        throw new TypeError('Network request failed');
      }),
    });

    await runBootstrapAuthSession(deps);

    expect(deps.clearTokens).not.toHaveBeenCalled();
    expect(deps.setUnauthenticated).toHaveBeenCalledTimes(1);
  });

  it('actualiza la caché local cuando /auth/me responde correctamente', async () => {
    const updatedUser: AuthUser = { ...SAMPLE_USER, email: 'nuevo@forja.app' };
    const deps = createDeps({
      fetchMe: vi.fn(async () => ({ user: updatedUser })),
    });

    await runBootstrapAuthSession(deps);

    expect(deps.saveCachedUser).toHaveBeenCalledWith(updatedUser);
    expect(deps.setAuthenticated).toHaveBeenLastCalledWith(updatedUser);
  });
});
