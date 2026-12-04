import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import type { ActivityLevel, BiologicalSex } from '@forja/domain';
import { type ChipOption, OptionChipGroup } from '@/shared/ui/OptionChipGroup';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { TextField } from '@/shared/ui/TextField';
import { useOnboardingController } from '../hooks/useOnboardingController';

const SEX_OPTIONS: readonly ChipOption<BiologicalSex>[] = [
  { value: 'MASCULINO', label: 'Masculino' },
  { value: 'FEMENINO', label: 'Femenino' },
];

const ACTIVITY_OPTIONS: readonly ChipOption<ActivityLevel>[] = [
  { value: 'SEDENTARIO', label: 'Sedentario' },
  { value: 'MODERADO', label: 'Moderado' },
  { value: 'ACTIVO', label: 'Activo' },
];

export function OnboardingScreen() {
  const {
    birthDate,
    biologicalSex,
    heightCmText,
    weightKgText,
    activityLevel,
    submitting,
    errorMessage,
    setBirthDate,
    setBiologicalSex,
    setHeightCmText,
    setWeightKgText,
    setActivityLevel,
    submit,
  } = useOnboardingController();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-slate-950"
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        className="px-6 py-12"
      >
        <View className="mb-8">
          <Text className="text-3xl font-bold text-white">Perfil biométrico</Text>
          <Text className="mt-2 text-sm text-slate-400">
            Usamos estos datos para calcular tu gasto calórico en musculación, cardio y pasos.
          </Text>
        </View>

        <View className="gap-5">
          <TextField
            label="Fecha de nacimiento (AAAA-MM-DD)"
            value={birthDate}
            onChangeText={setBirthDate}
            placeholder="1995-06-15"
            keyboardType="numbers-and-punctuation"
          />

          <OptionChipGroup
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

          <OptionChipGroup
            label="Nivel de actividad base"
            options={ACTIVITY_OPTIONS}
            selectedValue={activityLevel}
            onSelect={setActivityLevel}
          />

          {errorMessage ? (
            <View className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-3">
              <Text className="text-sm text-rose-200">{errorMessage}</Text>
            </View>
          ) : null}

          <View className="mt-4">
            <PrimaryButton
              label="Guardar y empezar"
              onPress={() => void submit()}
              loading={submitting}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
