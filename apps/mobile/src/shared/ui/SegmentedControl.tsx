import { Pressable, Text, View } from 'react-native';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  label?: string;
  options: readonly SegmentedOption<T>[];
  selectedValue: T;
  onSelect: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  label,
  options,
  selectedValue,
  onSelect,
}: SegmentedControlProps<T>) {
  return (
    <View className="w-full gap-1.5">
      {label ? <Text className="text-[13px] font-medium text-ink-muted">{label}</Text> : null}
      <View className="flex-row rounded-md border border-line bg-surface p-1">
        {options.map((option) => {
          const isSelected = option.value === selectedValue;
          return (
            <Pressable
              key={option.value}
              onPress={() => onSelect(option.value)}
              className={`min-h-[40px] flex-1 items-center justify-center rounded px-2.5 ${
                isSelected ? 'bg-surface-pressed' : 'bg-transparent'
              }`}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
            >
              <Text
                className={`text-[14px] ${
                  isSelected ? 'font-semibold text-accent' : 'font-medium text-ink-muted'
                }`}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
