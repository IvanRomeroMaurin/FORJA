import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

export type ThemePreference = 'system' | 'light' | 'dark';

// SecureStore y no AsyncStorage: ya es la única persistencia clave-valor del proyecto y evita
// sumar una dependencia nativa solo para una preferencia de un byte.
const THEME_KEY = 'forja.ui.theme';

interface ThemeState {
  preference: ThemePreference;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setPreference: (preference: ThemePreference) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  preference: 'system',
  hydrated: false,
  hydrate: async () => {
    try {
      const stored = await SecureStore.getItemAsync(THEME_KEY);
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        set({ preference: stored, hydrated: true });
        return;
      }
    } catch {
      // Sin preferencia guardada: se queda en "system".
    }
    set({ hydrated: true });
  },
  setPreference: (preference) => {
    set({ preference });
    void SecureStore.setItemAsync(THEME_KEY, preference).catch(() => undefined);
  },
}));
