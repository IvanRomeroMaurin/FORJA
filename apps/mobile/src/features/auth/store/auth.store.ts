import { create } from 'zustand';
import type { AuthUser } from '@forja/domain';

export type AuthStatus = 'loading' | 'unauthenticated' | 'authenticated';

export interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  setAuthenticated: (user: AuthUser) => void;
  setUnauthenticated: () => void;
  markOnboardingCompleted: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  user: null,
  setAuthenticated: (user) => set({ status: 'authenticated', user }),
  setUnauthenticated: () => set({ status: 'unauthenticated', user: null }),
  markOnboardingCompleted: () =>
    set((state) => (state.user ? { user: { ...state.user, onboardingCompleted: true } } : state)),
}));
