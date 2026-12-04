import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import type { DistanceUnit, WeightUnit } from '@forja/domain';
import { type ChipOption, OptionChipGroup } from '@/shared/ui/OptionChipGroup';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { TextField } from '@/shared/ui/TextField';
import { useProfileController } from '../hooks/useProfileController';

const WEIGHT_UNIT_OPTIONS: readonly ChipOption<WeightUnit>[] = [
  { value: 'kg', label: 'Kilogramos (kg)' },
  { value: 'lb', label: 'Libras (lb)' },
];

const DISTANCE_UNIT_OPTIONS: readonly ChipOption<DistanceUnit>[] = [
  { value: 'km', label: 'Kilómetros (km)' },
  { value: 'mi', label: 'Millas (mi)' },
];

export function ProfileScreen() {
  const {
    loading,
    loadError,
    profile,
    preferences,
    weights,
    metabolicSummary,
    newWeightText,
    feedbackError,
    savingWeight,
    setNewWeightText,
    displayWeight,
    submitNewWeight,
    setWeightUnit,
    setDistanceUnit,
    reload,
    logout,
  } = useProfileController();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator color="#34d399" size="large" />
      </View>
    );
  }

  if (loadError || !preferences) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-slate-950 px-6">
        <Text className="text-center text-base text-slate-300">
          No pudimos cargar tu perfil en este momento.
        </Text>
        <PrimaryButton label="Reintentar" onPress={reload} />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-slate-950 px-6 py-12" contentContainerStyle={{ gap: 24 }}>
      <View>
        <Text className="text-3xl font-bold text-white">Perfil y preferencias</Text>
        {profile && metabolicSummary ? (
          <Text className="mt-2 text-sm text-emerald-400">
            {metabolicSummary.ageYears} años · {profile.heightCm} cm · TMB{' '}
            {metabolicSummary.bmrKcal} kcal · Gasto diario ~{metabolicSummary.tdeeKcal} kcal
          </Text>
        ) : null}
      </View>

      <View className="gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <Text className="text-base font-semibold text-white">Registrar peso corporal</Text>
        <TextField
          label={`Nuevo peso (${preferences.weightUnit})`}
          value={newWeightText}
          onChangeText={setNewWeightText}
          placeholder={preferences.weightUnit === 'lb' ? '173.0' : '78.5'}
          keyboardType="decimal-pad"
        />
        <PrimaryButton label="Guardar peso" onPress={submitNewWeight} loading={savingWeight} />

        {weights.length > 0 ? (
          <View className="mt-2 gap-1">
            <Text className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Últimos registros
            </Text>
            {weights.slice(0, 5).map((entry) => (
              <View key={entry.id} className="flex-row justify-between py-1">
                <Text className="text-sm text-slate-300">{entry.recordedAt.slice(0, 10)}</Text>
                <Text className="text-sm font-semibold text-white">
                  {displayWeight(entry.weightKg)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <View className="gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <Text className="text-base font-semibold text-white">Unidades</Text>
        <OptionChipGroup
          label="Peso en musculación"
          options={WEIGHT_UNIT_OPTIONS}
          selectedValue={preferences.weightUnit}
          onSelect={setWeightUnit}
        />
        <OptionChipGroup
          label="Distancia en cardio"
          options={DISTANCE_UNIT_OPTIONS}
          selectedValue={preferences.distanceUnit}
          onSelect={setDistanceUnit}
        />
        <Text className="text-xs text-slate-400">
          Meta diaria: {preferences.dailyStepGoal} pasos · Meta semanal:{' '}
          {preferences.weeklyWorkoutDaysGoal} días
        </Text>
      </View>

      {feedbackError ? (
        <View className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-3">
          <Text className="text-sm text-rose-200">{feedbackError}</Text>
        </View>
      ) : null}

      <PrimaryButton label="Cerrar sesión" onPress={logout} variant="danger" />
    </ScrollView>
  );
}
