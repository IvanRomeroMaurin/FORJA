import { Pressable, Text, View } from 'react-native';

const RPE_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

interface RpePickerProps {
  value: number | null;
  onChange: (value: number | null) => void;
}

export function RpePicker({ value, onChange }: RpePickerProps) {
  return (
    <View className="gap-2">
      <Text className="text-[13px] font-medium text-ink-muted">
        Esfuerzo percibido (RPE, opcional)
      </Text>
      <View className="flex-row flex-wrap gap-1.5">
        {RPE_VALUES.map((option) => {
          const selected = value === option;
          return (
            <Pressable
              key={option}
              onPress={() => onChange(selected ? null : option)}
              className={`h-10 w-10 items-center justify-center rounded-md border ${
                selected ? 'border-accent bg-accent' : 'border-line bg-canvas'
              }`}
              accessibilityRole="button"
              accessibilityLabel={`RPE ${option}`}
            >
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className={`text-[14px] font-semibold ${selected ? 'text-accent-ink' : 'text-ink'}`}
              >
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
