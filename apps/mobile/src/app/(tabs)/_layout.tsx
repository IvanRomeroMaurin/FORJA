import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Activity, CalendarDays, Dumbbell, Layers, User } from 'lucide-react-native';
import { UI_COLORS } from '@/shared/ui/tokens';

export default function MainTabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: UI_COLORS.bg },
        tabBarActiveTintColor: UI_COLORS.accent,
        tabBarInactiveTintColor: UI_COLORS.inkMuted,
        tabBarStyle: {
          backgroundColor: UI_COLORS.surface,
          borderTopColor: UI_COLORS.border,
          borderTopWidth: 1,
          height: 58 + bottomPadding,
          paddingTop: 6,
          paddingBottom: bottomPadding,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Hoy',
          tabBarIcon: ({ color }) => <Activity size={21} color={color} strokeWidth={1.75} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Historial',
          tabBarIcon: ({ color }) => <CalendarDays size={21} color={color} strokeWidth={1.75} />,
        }}
      />
      <Tabs.Screen
        name="routines"
        options={{
          title: 'Rutinas',
          tabBarIcon: ({ color }) => <Layers size={21} color={color} strokeWidth={1.75} />,
        }}
      />
      <Tabs.Screen
        name="exercises"
        options={{
          title: 'Ejercicios',
          tabBarIcon: ({ color }) => <Dumbbell size={21} color={color} strokeWidth={1.75} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color }) => <User size={21} color={color} strokeWidth={1.75} />,
        }}
      />
    </Tabs>
  );
}
