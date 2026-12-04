import type { AuthUser, LoginRequest, RegisterRequest } from '@forja/domain';
import { queryClient } from '@/shared/api/query-client';
import { authTokenStorage } from '@/shared/storage/secure-storage';
import { useAuthStore } from '../store/auth.store';
import { authRemote } from './auth.remote';

export async function loginWithCredentials(input: LoginRequest): Promise<AuthUser> {
  const response = await authRemote.login(input);
  await authTokenStorage.saveTokens(response.tokens.accessToken, response.tokens.refreshToken);
  useAuthStore.getState().setAuthenticated(response.user);
  return response.user;
}

export async function registerWithCredentials(input: RegisterRequest): Promise<AuthUser> {
  const response = await authRemote.register(input);
  await authTokenStorage.saveTokens(response.tokens.accessToken, response.tokens.refreshToken);
  useAuthStore.getState().setAuthenticated(response.user);
  return response.user;
}

export async function bootstrapAuthSession(): Promise<void> {
  const [accessToken, refreshToken] = await Promise.all([
    authTokenStorage.getAccessToken(),
    authTokenStorage.getRefreshToken(),
  ]);

  if (!accessToken && !refreshToken) {
    useAuthStore.getState().setUnauthenticated();
    return;
  }

  try {
    // Si el accessToken venció, apiClient refresca automáticamente usando refreshToken.
    const { user } = await authRemote.me();
    useAuthStore.getState().setAuthenticated(user);
  } catch {
    await authTokenStorage.clearTokens();
    useAuthStore.getState().setUnauthenticated();
  }
}

export async function logoutSession(): Promise<void> {
  const refreshToken = await authTokenStorage.getRefreshToken();
  if (refreshToken) {
    try {
      await authRemote.logout({ refreshToken });
    } catch {
      // Incluso sin conexión limpiamos las credenciales locales de forma segura.
    }
  }

  await authTokenStorage.clearTokens();
  queryClient.clear();
  useAuthStore.getState().setUnauthenticated();
}
