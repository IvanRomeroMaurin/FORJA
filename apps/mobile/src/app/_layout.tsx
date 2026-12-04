import '../../global.css';
import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { registerActivityBackgroundTasks } from '@/features/activity';
import { useAuthBootstrap } from '@/features/auth';
import { queryClient } from '@/shared/api/query-client';
import { useLocalMigrations } from '@/shared/hooks/useLocalMigrations';
import { UI_COLORS } from '@/shared/ui/tokens';

// A nivel de módulo: con la app cerrada, el sistema reinicia el JS solo para entregar ubicaciones
// y la tarea tiene que estar definida antes de montar cualquier pantalla.
registerActivityBackgroundTasks();

function AuthNavigationGate() {
  const { success: migrationsReady, error: migrationError } = useLocalMigrations();
  const { status, user } = useAuthBootstrap();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!migrationsReady || status === 'loading') {
      return;
    }

    const firstSegment = segments[0];
    if (status === 'unauthenticated') {
      if (firstSegment !== 'auth') {
        router.replace('/auth');
      }
      return;
    }

    if (user && !user.onboardingCompleted) {
      if (firstSegment !== 'onboarding') {
        router.replace('/onboarding');
      }
      return;
    }

    if (firstSegment === 'auth' || firstSegment === 'onboarding') {
      router.replace('/(tabs)');
    }
  }, [migrationsReady, router, segments, status, user]);

  if (migrationError) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas px-6">
        <Text className="text-center text-[15px] text-[#F87171]">
          Error al iniciar la base local: {migrationError.message}
        </Text>
      </View>
    );
  }

  if (!migrationsReady || status === 'loading') {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={UI_COLORS.accent} size="large" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: UI_COLORS.bg },
      }}
    />
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <AuthNavigationGate />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
