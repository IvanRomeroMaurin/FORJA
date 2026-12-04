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

  const heightClass = size === 'sm' ? 'min-h-[44px] px-3.5 py-2' : 'min-h-[48px] px-4 py-3';

  const variantClasses =
    variant === 'dangerSoft'
      ? 'border border-[#7F1D1D] bg-transparent active:bg-[#2A1215]'
      : variant === 'secondary'
        ? 'border border-line-strong bg-surface active:bg-surface-pressed'
        : variant === 'ghost'
          ? 'bg-transparent active:bg-surface'
          : 'bg-accent active:bg-[#059669]';

  const textClasses =
    variant === 'primary'
      ? 'text-accent-ink'
      : variant === 'dangerSoft'
        ? 'text-[#F87171]'
        : 'text-ink';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`w-full items-center justify-center rounded-md ${heightClass} ${variantClasses} ${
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
        <Text className={`text-[15px] font-semibold ${textClasses}`}>{label}</Text>
      )}
    </Pressable>
  );
}
