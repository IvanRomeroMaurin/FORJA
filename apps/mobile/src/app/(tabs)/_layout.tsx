import { useState } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { Activity, CalendarDays, Dumbbell, Layers, PencilLine, User } from 'lucide-react-native';
import { ActionSheet } from '@/shared/ui/ActionSheet';
import { TabBar, type TabBarItem } from '@/shared/ui/TabBar';
import { UI_COLORS } from '@/shared/ui/tokens';

const TAB_META: Record<string, { label: string; icon: typeof Activity }> = {
  index: { label: 'Hoy', icon: Activity },
  history: { label: 'Historial', icon: CalendarDays },
  routines: { label: 'Rutinas', icon: Layers },
  profile: { label: 'Perfil', icon: User },
};

export default function MainTabsLayout() {
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <>
      <Tabs
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: UI_COLORS.bg } }}
        tabBar={({ state }) => {
          const items: TabBarItem[] = state.routes
            .filter((route) => TAB_META[route.name])
            .map((route) => {
              const meta = TAB_META[route.name]!;
              const Icon = meta.icon;
              const focused = state.routes[state.index]?.key === route.key;
              return {
                key: route.key,
                label: meta.label,
                focused,
                icon: (color) => <Icon size={22} color={color} strokeWidth={2} />,
                onPress: () => {
                  if (!focused) {
                    router.navigate(
                      route.name === 'index' ? '/(tabs)' : (`/(tabs)/${route.name}` as never),
                    );
                  }
                },
              };
            });
          return (
            <TabBar
              left={items.slice(0, 2)}
              right={items.slice(2)}
              onCenterPress={() => setSheetOpen(true)}
            />
          );
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="history" />
        <Tabs.Screen name="routines" />
        <Tabs.Screen name="profile" />
      </Tabs>

      <ActionSheet
        visible={sheetOpen}
        title="Empezar"
        onClose={() => setSheetOpen(false)}
        items={[
          {
            key: 'gym',
            title: 'Entrenar',
            subtitle: 'Sesión de gimnasio en vivo',
            icon: <Dumbbell size={22} color={UI_COLORS.accent} strokeWidth={2} />,
            onPress: () => router.push('/workout/live'),
          },
          {
            key: 'gym-manual',
            title: 'Cargar entrenamiento',
            subtitle: 'Registrar una sesión de gym que ya hiciste',
            icon: <PencilLine size={22} color={UI_COLORS.accent} strokeWidth={2} />,
            onPress: () => router.push({ pathname: '/workout/live', params: { mode: 'manual' } }),
          },
          {
            key: 'cardio',
            title: 'Cardio en vivo',
            subtitle: 'Cronómetro, GPS e intervalos',
            icon: <Activity size={22} color={UI_COLORS.cardio} strokeWidth={2} />,
            onPress: () => router.push('/cardio/live'),
          },
          {
            key: 'manual',
            title: 'Cargar cardio',
            subtitle: 'Registrar una sesión que ya hiciste',
            icon: <PencilLine size={22} color={UI_COLORS.cardio} strokeWidth={2} />,
            onPress: () => router.push('/cardio/new'),
          },
        ]}
      />
    </>
  );
}
