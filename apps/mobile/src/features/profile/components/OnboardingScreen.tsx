import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ActivityLevel, BiologicalSex } from '@forja/domain';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/SegmentedControl';
import { TextField } from '@/shared/ui/TextField';
import { useOnboardingController } from '../hooks/useOnboardingController';

const SEX_OPTIONS: readonly SegmentedOption<BiologicalSex>[] = [
  { value: 'MASCULINO', label: 'Masculino' },
  { value: 'FEMENINO', label: 'Femenino' },
];

const ACTIVITY_OPTIONS: readonly SegmentedOption<ActivityLevel>[] = [
  { value: 'SEDENTARIO', label: 'Sedentario' },
  { value: 'MODERADO', label: 'Moderado' },
  { value: 'ACTIVO', label: 'Activo' },
];

export function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const {
    birthDay,
    birthMonth,
    birthYear,
    biologicalSex,
    heightCmText,
    weightKgText,
    activityLevel,
    submitting,
    errorMessage,
    setBirthDay,
    setBirthMonth,
    setBirthYear,
    setBiologicalSex,
    setHeightCmText,
    setWeightKgText,
    setActivityLevel,
    submit,
  } = useOnboardingController();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-canvas"
    >
      <ScreenHeader
        title="Tus datos"
        subtitle="Se usan para calcular tu gasto calórico en cada sesión."
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 32 }}
      >
        <View className="gap-1.5">
          <Text className="text-[13px] font-medium text-ink-muted">Fecha de nacimiento</Text>
          <View className="flex-row gap-2.5">
            <View className="flex-1">
              <TextField
                label="Día"
                value={birthDay}
                onChangeText={setBirthDay}
                placeholder="15"
                maxLength={2}
                keyboardType="number-pad"
              />
            </View>
            <View className="flex-1">
              <TextField
                label="Mes"
                value={birthMonth}
                onChangeText={setBirthMonth}
                placeholder="06"
                maxLength={2}
                keyboardType="number-pad"
              />
            </View>
            <View className="flex-[1.4]">
              <TextField
                label="Año"
                value={birthYear}
                onChangeText={setBirthYear}
                placeholder="1995"
                maxLength={4}
                keyboardType="number-pad"
              />
            </View>
          </View>
        </View>

        <SegmentedControl
          label="Sexo biológico"
          options={SEX_OPTIONS}
          selectedValue={biologicalSex}
          onSelect={setBiologicalSex}
        />

        <View className="flex-row gap-3">
          <View className="flex-1">
            <TextField
              label="Altura (cm)"
              value={heightCmText}
              onChangeText={setHeightCmText}
              placeholder="178"
              maxLength={3}
              keyboardType="number-pad"
            />
          </View>
          <View className="flex-1">
            <TextField
              label="Peso actual (kg)"
              value={weightKgText}
              onChangeText={setWeightKgText}
              placeholder="78.5"
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        <SegmentedControl
          label="Actividad diaria base"
          options={ACTIVITY_OPTIONS}
          selectedValue={activityLevel}
          onSelect={setActivityLevel}
        />

        {errorMessage ? <Text className="text-[13px] text-[#F87171]">{errorMessage}</Text> : null}
      </ScrollView>

      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="border-t border-line bg-canvas px-4 pt-3"
      >
        <PrimaryButton
          label="Guardar y continuar"
          onPress={() => void submit()}
          loading={submitting}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
