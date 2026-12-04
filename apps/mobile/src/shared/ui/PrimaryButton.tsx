import { ActivityIndicator, Pressable, Text } from 'react-native';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
}

export function PrimaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
}: PrimaryButtonProps) {
  const isDisabled = disabled || loading;

  const variantClasses =
    variant === 'danger'
      ? 'bg-rose-600 active:bg-rose-700'
      : variant === 'secondary'
        ? 'border border-slate-700 bg-slate-900 active:bg-slate-800'
        : 'bg-emerald-500 active:bg-emerald-600';

  const textClasses = variant === 'primary' ? 'text-slate-950' : 'text-white';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`min-h-[48px] w-full items-center justify-center rounded-xl px-4 py-3 ${variantClasses} ${isDisabled ? 'opacity-50' : ''}`}
      accessibilityRole="button"
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#020617' : '#ffffff'} />
      ) : (
        <Text className={`text-base font-semibold ${textClasses}`}>{label}</Text>
      )}
    </Pressable>
  );
}
