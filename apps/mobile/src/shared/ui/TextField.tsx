import { Text, TextInput, type TextInputProps, View } from 'react-native';

interface TextFieldProps extends Omit<TextInputProps, 'className'> {
  label: string;
  error?: string | null;
}

export function TextField({ label, error, ...inputProps }: TextFieldProps) {
  return (
    <View className="w-full gap-1.5">
      <Text className="text-sm font-medium text-slate-300">{label}</Text>
      <TextInput
        placeholderTextColor="#64748b"
        className={`min-h-[48px] w-full rounded-xl border bg-slate-900 px-4 py-3 text-base text-white ${
          error ? 'border-rose-500' : 'border-slate-700'
        }`}
        {...inputProps}
      />
      {error ? <Text className="text-xs text-rose-400">{error}</Text> : null}
    </View>
  );
}
