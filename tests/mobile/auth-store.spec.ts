import { describe, expect, it } from 'vitest';
import { useAuthStore } from '@mobile/features/auth/store/auth.store';

describe('useAuthStore', () => {
  it('gestiona transiciones de sesión y marcado de onboarding completado', () => {
    useAuthStore.getState().setUnauthenticated();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
    expect(useAuthStore.getState().user).toBeNull();

    useAuthStore.getState().setAuthenticated({
      id: '019ae8f9-5d80-7bcd-bf11-223344556677',
      email: 'ivan@forja.app',
      onboardingCompleted: false,
      createdAt: '2026-12-04T15:00:00.000Z',
    });
    expect(useAuthStore.getState().status).toBe('authenticated');
    expect(useAuthStore.getState().user?.onboardingCompleted).toBe(false);

    useAuthStore.getState().markOnboardingCompleted();
    expect(useAuthStore.getState().user?.onboardingCompleted).toBe(true);

    useAuthStore.getState().setUnauthenticated();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
    expect(useAuthStore.getState().user).toBeNull();
  });
});
