import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import type { DistanceUnit, WeightUnit } from '@forja/domain';
import { ListRow } from '@/shared/ui/ListRow';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/SegmentedControl';
import { StatStrip } from '@/shared/ui/StatStrip';
import { TextField } from '@/shared/ui/TextField';
import { useThemeStore, type ThemePreference } from '@/shared/theme/theme.store';
import { UI_COLORS } from '@/shared/ui/tokens';
import { useProfileController } from '../hooks/useProfileController';

const WEIGHT_UNIT_OPTIONS: readonly SegmentedOption<WeightUnit>[] = [
  { value: 'kg', label: 'Kilogramos (kg)' },
  { value: 'lb', label: 'Libras (lb)' },
];

const DISTANCE_UNIT_OPTIONS: readonly SegmentedOption<DistanceUnit>[] = [
  { value: 'km', label: 'Kilómetros (km)' },
  { value: 'mi', label: 'Millas (mi)' },
];

const THEME_OPTIONS: readonly SegmentedOption<ThemePreference>[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
];

export function ProfileScreen() {
  const themePreference = useThemeStore((state) => state.preference);
  const setThemePreference = useThemeStore((state) => state.setPreference);
  const {
    userEmail,
    loading,
    loadError,
    profile,
    preferences,
    weights,
    metabolicSummary,
    newWeightText,
    feedbackError,
    savingWeight,
    weightUnitLabel,
    setNewWeightText,
    formatWeightValue,
    submitNewWeight,
    confirmDeleteWeight,
    setWeightUnit,
    setDistanceUnit,
    adjustStepGoal,
    adjustWeeklyDaysGoal,
    reload,
    confirmLogout,
  } = useProfileController();

  if (loading) {
    return (
      <View className="flex-1 bg-canvas">
        <ScreenHeader title="Perfil" />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={UI_COLORS.accent} size="large" />
        </View>
      </View>
    );
  }

  if (loadError || !preferences) {
    return (
      <View className="flex-1 bg-canvas">
        <ScreenHeader title="Perfil" />
        <View className="flex-1 items-center justify-center gap-4 px-5">
          <Text className="text-center text-[15px] text-ink-muted">
            No se pudo cargar tu perfil. Verificá la conexión.
          </Text>
          <View className="w-48">
            <PrimaryButton label="Reintentar" onPress={reload} variant="secondary" />
          </View>
        </View>
      </View>
    );
  }

  const currentWeightDisplay =
    profile && profile.currentWeightKg !== null ? formatWeightValue(profile.currentWeightKg) : '—';

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader title="Perfil" subtitle={userEmail || undefined} />

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        {profile && metabolicSummary ? (
          <StatStrip
            items={[
              { label: 'Peso actual', value: currentWeightDisplay, unit: weightUnitLabel },
              { label: 'TMB basal', value: String(metabolicSummary.bmrKcal), unit: 'kcal' },
              { label: 'Gasto diario', value: String(metabolicSummary.tdeeKcal), unit: 'kcal' },
            ]}
          />
        ) : null}

        {feedbackError ? (
          <View className="mx-4 mb-3 rounded-2xl bg-surface px-4 py-3">
            <Text className="text-[13px] text-[#F87171]">{feedbackError}</Text>
          </View>
        ) : null}

        <View className="gap-3 mx-4 mb-3 rounded-2xl bg-surface px-4 py-5">
          <Text className="text-[15px] font-semibold text-ink">Peso corporal</Text>
          <View className="flex-row items-end gap-2.5">
            <View className="flex-1">
              <TextField
                label={`Nuevo registro (${weightUnitLabel})`}
                value={newWeightText}
                onChangeText={setNewWeightText}
                placeholder={weightUnitLabel === 'lb' ? '173.0' : '78.5'}
                keyboardType="decimal-pad"
              />
            </View>
            <View className="w-28">
              <PrimaryButton label="Guardar" onPress={submitNewWeight} loading={savingWeight} />
            </View>
          </View>
        </View>

        {weights.length > 0 ? (
          <View className="border-b border-line pt-4">
            <Text className="px-4 pb-2 text-[13px] font-medium text-ink-muted">
              Últimos registros
            </Text>
            {weights.slice(0, 6).map((entry) => {
              const formatted = `${formatWeightValue(entry.weightKg)} ${weightUnitLabel}`;
              return (
                <ListRow
                  key={entry.id}
                  title={formatted}
                  subtitle={entry.recordedAt.slice(0, 10)}
                  rightSlot={
                    weights.length > 1 ? (
                      <Pressable
                        onPress={() => confirmDeleteWeight(entry.id, formatted)}
                        className="min-h-[44px] min-w-[44px] items-center justify-center"
                        accessibilityRole="button"
                        accessibilityLabel="Eliminar pesaje"
                      >
                        <Trash2 size={16} color={UI_COLORS.inkSubtle} strokeWidth={1.75} />
                      </Pressable>
                    ) : undefined
                  }
                />
              );
            })}
          </View>
        ) : null}

        <View className="gap-4 mx-4 mb-3 rounded-2xl bg-surface px-4 py-5">
          <Text className="text-[15px] font-semibold text-ink">Apariencia</Text>
          <SegmentedControl
            options={THEME_OPTIONS}
            selectedValue={themePreference}
            onSelect={setThemePreference}
          />
        </View>

        <View className="gap-4 mx-4 mb-3 rounded-2xl bg-surface px-4 py-5">
          <Text className="text-[15px] font-semibold text-ink">Unidades</Text>
          <SegmentedControl
            label="Musculación"
            options={WEIGHT_UNIT_OPTIONS}
            selectedValue={preferences.weightUnit}
            onSelect={setWeightUnit}
          />
          <SegmentedControl
            label="Cardio y distancia"
            options={DISTANCE_UNIT_OPTIONS}
            selectedValue={preferences.distanceUnit}
            onSelect={setDistanceUnit}
          />
        </View>

        <View className="gap-4 mx-4 mb-3 rounded-2xl bg-surface px-4 py-5">
          <Text className="text-[15px] font-semibold text-ink">Objetivos</Text>

          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-[14px] font-medium text-ink">Meta diaria de pasos</Text>
              <Text className="text-[12px] text-ink-muted">Cuenta para tu racha activa</Text>
            </View>
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => adjustStepGoal(-500)}
                className="h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface active:bg-surface-pressed"
                accessibilityRole="button"
                accessibilityLabel="Reducir meta de pasos"
              >
                <Minus size={16} color={UI_COLORS.ink} strokeWidth={1.75} />
              </Pressable>
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="w-16 text-center text-[15px] font-semibold text-ink"
              >
                {preferences.dailyStepGoal.toLocaleString('es-AR')}
              </Text>
              <Pressable
                onPress={() => adjustStepGoal(500)}
                className="h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface active:bg-surface-pressed"
                accessibilityRole="button"
                accessibilityLabel="Aumentar meta de pasos"
              >
                <Plus size={16} color={UI_COLORS.ink} strokeWidth={1.75} />
              </Pressable>
            </View>
          </View>

          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-[14px] font-medium text-ink">Días por semana</Text>
              <Text className="text-[12px] text-ink-muted">Objetivo de entrenamiento</Text>
            </View>
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => adjustWeeklyDaysGoal(-1)}
                className="h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface active:bg-surface-pressed"
                accessibilityRole="button"
                accessibilityLabel="Reducir días semanales"
              >
                <Minus size={16} color={UI_COLORS.ink} strokeWidth={1.75} />
              </Pressable>
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="w-16 text-center text-[15px] font-semibold text-ink"
              >
                {preferences.weeklyWorkoutDaysGoal} días
              </Text>
              <Pressable
                onPress={() => adjustWeeklyDaysGoal(1)}
                className="h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface active:bg-surface-pressed"
                accessibilityRole="button"
                accessibilityLabel="Aumentar días semanales"
              >
                <Plus size={16} color={UI_COLORS.ink} strokeWidth={1.75} />
              </Pressable>
            </View>
          </View>
        </View>

        <View className="px-4 pt-5">
          <PrimaryButton label="Cerrar sesión" onPress={confirmLogout} variant="dangerSoft" />
        </View>
      </ScrollView>
    </View>
  );
}
