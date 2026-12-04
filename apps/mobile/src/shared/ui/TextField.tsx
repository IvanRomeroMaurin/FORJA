import { Text, TextInput, type TextInputProps, View } from 'react-native';
import { UI_COLORS } from './tokens';

interface TextFieldProps extends Omit<TextInputProps, 'className'> {
  label: string;
  helperText?: string;
  error?: string | null;
}

export function TextField({ label, helperText, error, ...inputProps }: TextFieldProps) {
  return (
    <View className="w-full gap-1.5">
      <Text className="text-[13px] font-medium text-ink-muted">{label}</Text>
      <TextInput
        placeholderTextColor={UI_COLORS.inkSubtle}
        selectionColor={UI_COLORS.accent}
        className={`min-h-[52px] w-full rounded-2xl border bg-surface-pressed px-4 py-3 text-[16px] text-ink ${
          error ? 'border-[#EF4444]' : 'border-transparent'
        }`}
        {...inputProps}
      />
      {error ? (
        <Text className="text-[12px] text-[#F87171]">{error}</Text>
      ) : helperText ? (
        <Text className="text-[12px] text-ink-subtle">{helperText}</Text>
      ) : null}
    </View>
  );
}
