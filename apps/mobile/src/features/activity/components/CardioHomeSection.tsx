import { Pressable, Text, View } from 'react-native';
import { Play } from 'lucide-react-native';
import { StatusText } from '@/shared/ui/StatusText';
import { UI_COLORS } from '@/shared/ui/tokens';
import { DISCIPLINE_LABEL } from '../hooks/activity-format';
import { useCardioHomeController } from '../hooks/useCardioHomeController';

/** En Hoy solo aparece si hay un cardio en curso; para empezar uno se usa el botón (+). */
export function CardioHomeSection() {
  const { active, startLive } = useCardioHomeController();

  if (!active) {
    return null;
  }

  return (
    <Pressable
      onPress={startLive}
      className="mx-4 mt-2 flex-row items-center justify-between rounded-2xl bg-surface px-4 py-4 active:opacity-70"
      accessibilityRole="button"
    >
      <View>
        <StatusText label="Cardio en curso" tone="active" />
        <Text className="mt-1 text-[17px] font-bold text-ink">
          {DISCIPLINE_LABEL[active.discipline]}
        </Text>
      </View>
      <View className="flex-row items-center gap-1.5 rounded-full bg-accent px-4 py-2.5">
        <Play size={14} color={UI_COLORS.accentInk} strokeWidth={2.5} />
        <Text className="text-[14px] font-bold text-accent-ink">Retomar</Text>
      </View>
    </Pressable>
  );
}
