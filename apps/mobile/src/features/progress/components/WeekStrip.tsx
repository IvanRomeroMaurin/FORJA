import { Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { UI_COLORS } from '@/shared/ui/tokens';

export interface WeekStripDay {
  dateKey: string;
  label: string;
  active: boolean;
  isToday: boolean;
  isFuture: boolean;
}

/** Los siete días de la semana: lleno si fue activo, aro si es hoy, atenuado si todavía no llegó. */
export function WeekStrip({ days }: { days: readonly WeekStripDay[] }) {
  return (
    <View className="flex-row justify-between">
      {days.map((day) => (
        <View key={day.dateKey} className="items-center gap-1.5">
          <Text className={`text-[12px] ${day.isToday ? 'font-bold text-ink' : 'text-ink-muted'}`}>
            {day.label}
          </Text>
          <View
            className={`h-9 w-9 items-center justify-center rounded-full ${
              day.active ? 'bg-accent' : 'bg-surface-pressed'
            } ${day.isToday && !day.active ? 'border-2 border-accent' : ''} ${
              day.isFuture ? 'opacity-40' : ''
            }`}
          >
            {day.active ? <Check size={18} color={UI_COLORS.accentInk} strokeWidth={3} /> : null}
          </View>
        </View>
      ))}
    </View>
  );
}
