import type { AuthUser, LoginRequest, RegisterRequest } from '@forja/domain';
import { queryClient } from '@/shared/api/query-client';
import {
  authTokenStorage,
  authUserCache,
  profileOverviewCache,
} from '@/shared/storage/secure-storage';
import { useAuthStore } from '../store/auth.store';
import { runBootstrapAuthSession } from './auth-bootstrap';
import { authRemote } from './auth.remote';

export async function loginWithCredentials(input: LoginRequest): Promise<AuthUser> {
  const response = await authRemote.login(input);
  await Promise.all([
    authTokenStorage.saveTokens(response.tokens.accessToken, response.tokens.refreshToken),
    authUserCache.save(response.user),
  ]);
  useAuthStore.getState().setAuthenticated(response.user);
  return response.user;
}

export async function registerWithCredentials(input: RegisterRequest): Promise<AuthUser> {
  const response = await authRemote.register(input);
  await Promise.all([
    authTokenStorage.saveTokens(response.tokens.accessToken, response.tokens.refreshToken),
    authUserCache.save(response.user),
  ]);
  useAuthStore.getState().setAuthenticated(response.user);
  return response.user;
}

export async function persistOnboardingCompletedLocally(): Promise<void> {
  useAuthStore.getState().markOnboardingCompleted();
  const currentUser = useAuthStore.getState().user;
  if (currentUser) {
    await authUserCache.save(currentUser);
  }
}

export async function bootstrapAuthSession(): Promise<void> {
  return runBootstrapAuthSession({
    getAccessToken: () => authTokenStorage.getAccessToken(),
    getRefreshToken: () => authTokenStorage.getRefreshToken(),
    clearTokens: () => authTokenStorage.clearTokens(),
    getCachedUser: () => authUserCache.get(),
    saveCachedUser: (user) => authUserCache.save(user),
    clearCachedUser: () => authUserCache.clear(),
    clearCachedProfile: () => profileOverviewCache.clear(),
    fetchMe: () => authRemote.me(),
    setAuthenticated: (user) => useAuthStore.getState().setAuthenticated(user),
    setUnauthenticated: () => useAuthStore.getState().setUnauthenticated(),
  });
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

  await Promise.all([
    authTokenStorage.clearTokens(),
    authUserCache.clear(),
    profileOverviewCache.clear(),
  ]);
  queryClient.clear();
  useAuthStore.getState().setUnauthenticated();
}
