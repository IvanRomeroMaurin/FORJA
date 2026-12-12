import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StatusText } from '@/shared/ui/StatusText';
import { TextField } from '@/shared/ui/TextField';
import { WORKOUT_DURATION_PRESETS, getQuickWorkoutDateOptions } from '../hooks/workout-timing';

interface WorkoutTimingFieldsProps {
  dateKey: string;
  durationMinutesText: string;
  error?: string | null;
  onChangeDate: (dateKey: string) => void;
  onChangeDuration: (minutesText: string) => void;
}

/**
 * Controles reutilizables de fecha y duración real de una sesión de musculación
 * (carga retroactiva, cierre de sesión en vivo y edición posterior).
 */
export function WorkoutTimingFields({
  dateKey,
  durationMinutesText,
  error,
  onChangeDate,
  onChangeDuration,
}: WorkoutTimingFieldsProps) {
  const dateOptions = useMemo(() => getQuickWorkoutDateOptions(), []);

  return (
    <View className="gap-3">
      <View className="gap-2">
        <View className="flex-row items-center justify-between">
          <Text className="text-[13px] font-medium text-ink-muted">Fecha</Text>
          <View className="flex-row gap-1.5">
            {dateOptions.map((option) => {
              const selected = dateKey.trim() === option.dateKey;
              return (
                <Pressable
                  key={option.label}
                  onPress={() => onChangeDate(option.dateKey)}
                  className={`rounded-lg border px-2.5 py-1 ${
                    selected ? 'border-accent bg-accent' : 'border-line bg-canvas'
                  }`}
                  accessibilityRole="button"
                >
                  <Text
                    className={`text-[12px] font-semibold ${
                      selected ? 'text-accent-ink' : 'text-ink'
                    }`}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <TextField
          label=""
          value={dateKey}
          onChangeText={onChangeDate}
          placeholder="AAAA-MM-DD"
          keyboardType="numbers-and-punctuation"
        />
      </View>

      <View className="gap-2">
        <Text className="text-[13px] font-medium text-ink-muted">Duración real (min)</Text>
        <View className="flex-row flex-wrap gap-1.5">
          {WORKOUT_DURATION_PRESETS.map((minutes) => {
            const selected = durationMinutesText.trim() === String(minutes);
            return (
              <Pressable
                key={minutes}
                onPress={() => onChangeDuration(String(minutes))}
                className={`min-h-[36px] items-center justify-center rounded-xl border px-3 ${
                  selected ? 'border-accent bg-accent' : 'border-line bg-canvas'
                }`}
                accessibilityRole="button"
              >
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className={`text-[13px] font-semibold ${
                    selected ? 'text-accent-ink' : 'text-ink'
                  }`}
                >
                  {minutes} min
                </Text>
              </Pressable>
            );
          })}
        </View>
        <TextField
          label=""
          value={durationMinutesText}
          onChangeText={onChangeDuration}
          placeholder="60"
          keyboardType="number-pad"
          helperText="Se usa para calcular tus calorías reales de musculación."
        />
      </View>

      {error ? <StatusText label={error} tone="danger" /> : null}
    </View>
  );
}
