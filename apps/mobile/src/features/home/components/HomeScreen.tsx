import { Text, View } from 'react-native';
import { useHomeController } from '../hooks/useHomeController';

export function HomeScreen() {
  const { cardioDisciplinesCount, sampleOneRepMaxKg } = useHomeController();

  return (
    <View className="flex-1 items-center justify-center bg-slate-950 px-6">
      <Text className="text-3xl font-bold text-white">Forja</Text>
      <Text className="mt-2 text-center text-base text-slate-300">
        Entorno móvil inicializado y conectado a @forja/domain.
      </Text>
      <Text className="mt-4 text-sm text-emerald-400">
        Disciplinas cardio: {cardioDisciplinesCount} · 1RM ejemplo (100kg × 5): {sampleOneRepMaxKg}{' '}
        kg
      </Text>
    </View>
  );
}
