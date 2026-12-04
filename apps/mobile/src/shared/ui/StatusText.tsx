import { Text, View } from 'react-native';

type StatusTone = 'active' | 'pending' | 'danger' | 'neutral';

interface StatusTextProps {
  label: string;
  tone?: StatusTone;
}

const DOT_CLASSES: Record<StatusTone, string> = {
  active: 'bg-accent',
  pending: 'bg-[#F59E0B]',
  danger: 'bg-[#EF4444]',
  neutral: 'bg-ink-subtle',
};

const TEXT_CLASSES: Record<StatusTone, string> = {
  active: 'text-accent',
  pending: 'text-[#FBBF24]',
  danger: 'text-[#F87171]',
  neutral: 'text-ink-muted',
};

/**
 * Indicador de estado sobrio (punto de 6 px + texto sin pill ni borde).
 */
export function StatusText({ label, tone = 'neutral' }: StatusTextProps) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[tone]}`} />
      <Text className={`text-[12px] font-medium ${TEXT_CLASSES[tone]}`}>{label}</Text>
    </View>
  );
}
