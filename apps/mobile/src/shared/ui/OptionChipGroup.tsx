import { Pressable, Text, View } from 'react-native';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

interface OptionChipGroupProps<T extends string> {
  label: string;
  options: readonly ChipOption<T>[];
  selectedValue: T;
  onSelect: (value: T) => void;
}

export function OptionChipGroup<T extends string>({
  label,
  options,
  selectedValue,
  onSelect,
}: OptionChipGroupProps<T>) {
  return (
    <View className="w-full gap-2">
      <Text className="text-sm font-medium text-slate-300">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const isSelected = option.value === selectedValue;
          return (
            <Pressable
              key={option.value}
              onPress={() => onSelect(option.value)}
              className={`min-h-[48px] flex-1 items-center justify-center rounded-xl border px-3 py-2 ${
                isSelected
                  ? 'border-emerald-400 bg-emerald-500/20'
                  : 'border-slate-700 bg-slate-900'
              }`}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
            >
              <Text
                className={`text-sm font-semibold ${
                  isSelected ? 'text-emerald-300' : 'text-slate-300'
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
