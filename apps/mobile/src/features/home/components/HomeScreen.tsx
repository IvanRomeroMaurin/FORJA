import { Text, View } from 'react-native';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { useHomeController } from '../hooks/useHomeController';

export function HomeScreen() {
  const {
    userEmail,
    cardioDisciplinesCount,
    sampleOneRepMaxKg,
    openRoutines,
    openExercises,
    openProfile,
  } = useHomeController();

  return (
    <View className="flex-1 items-center justify-center bg-slate-950 px-6">
      <Text className="text-3xl font-bold text-white">Forja</Text>
      {userEmail ? <Text className="mt-2 text-sm text-slate-400">{userEmail}</Text> : null}
      <Text className="mt-2 text-center text-base text-slate-300">
        Entorno móvil conectado a @forja/domain, SQLite offline y sesión autenticada.
      </Text>
      <Text className="mt-4 text-sm text-emerald-400">
        Disciplinas cardio: {cardioDisciplinesCount} · 1RM ejemplo (100kg × 5): {sampleOneRepMaxKg}{' '}
        kg
      </Text>
      <View className="mt-8 w-full max-w-xs gap-3">
        <PrimaryButton label="Mis rutinas" onPress={openRoutines} />
        <PrimaryButton
          label="Biblioteca de ejercicios"
          onPress={openExercises}
          variant="secondary"
        />
        <PrimaryButton label="Perfil y preferencias" onPress={openProfile} variant="secondary" />
      </View>
    </View>
  );
}
