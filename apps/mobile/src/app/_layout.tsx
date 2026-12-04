import '../../global.css';
import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuthBootstrap } from '@/features/auth';
import { queryClient } from '@/shared/api/query-client';
import { useLocalMigrations } from '@/shared/hooks/useLocalMigrations';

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
      router.replace('/');
    }
  }, [migrationsReady, router, segments, status, user]);

  if (migrationError) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950 px-6">
        <Text className="text-center text-base text-rose-300">
          Error inicializando la base local offline: {migrationError.message}
        </Text>
      </View>
    );
  }

  if (!migrationsReady || status === 'loading') {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator color="#34d399" size="large" />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <AuthNavigationGate />
    </QueryClientProvider>
  );
}
