import { ActivityIndicator, Pressable, Text } from 'react-native';
import { UI_COLORS } from './tokens';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost' | 'dangerSoft';
  size?: 'md' | 'sm';
}

export function PrimaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  size = 'md',
}: PrimaryButtonProps) {
  const isDisabled = disabled || loading;

  const heightClass = size === 'sm' ? 'min-h-[44px] px-4 py-2' : 'min-h-[54px] px-5 py-3.5';

  const variantClasses =
    variant === 'dangerSoft'
      ? 'border border-red-500/40 bg-transparent active:bg-red-500/10'
      : variant === 'secondary'
        ? 'bg-surface-pressed active:bg-line-strong'
        : variant === 'ghost'
          ? 'bg-transparent active:bg-surface'
          : 'bg-accent active:opacity-85';

  const textClasses =
    variant === 'primary'
      ? 'text-accent-ink'
      : variant === 'dangerSoft'
        ? 'text-red-500'
        : 'text-ink';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`w-full items-center justify-center rounded-2xl ${heightClass} ${variantClasses} ${
        isDisabled ? 'opacity-45' : ''
      }`}
      accessibilityRole="button"
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' ? UI_COLORS.accentInk : UI_COLORS.ink}
          size="small"
        />
      ) : (
        <Text className={`text-[16px] font-bold ${textClasses}`}>{label}</Text>
      )}
    </Pressable>
  );
}
