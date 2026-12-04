import { View } from 'react-native';
import { Activity, Dumbbell } from 'lucide-react-native';
import { ListRow } from '@/shared/ui/ListRow';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { StatusText } from '@/shared/ui/StatusText';
import { UI_COLORS } from '@/shared/ui/tokens';
import { useRecentActivityController } from '../hooks/useRecentActivityController';
import { CARDIO_LABEL, distanceDisplay, durationLabel, shortDate, weightDisplay } from './display';

export function RecentActivity() {
  const { items, weightUnit, distanceUnit, openEntry, openHistory } =
    useRecentActivityController(4);

  if (items.length === 0) {
    return null;
  }

  return (
    <View>
      <SectionHeader title="Recientes" actionLabel="Ver historial" onAction={openHistory} />
      {items.map((item) => (
        <ListRow
          key={item.id}
          leftSlot={
            <View
              className="h-11 w-11 items-center justify-center rounded-full"
              style={{
                backgroundColor: item.kind === 'WORKOUT' ? '#FF6B2C26' : '#3DA9FC26',
              }}
            >
              {item.kind === 'WORKOUT' ? (
                <Dumbbell size={20} color={UI_COLORS.accent} strokeWidth={2} />
              ) : (
                <Activity size={20} color={UI_COLORS.cardio} strokeWidth={2} />
              )}
            </View>
          }
          title={
            item.kind === 'WORKOUT'
              ? item.title
              : CARDIO_LABEL[item.title as keyof typeof CARDIO_LABEL]
          }
          subtitle={`${shortDate(item.dateKey)} · ${durationLabel(item.durationSeconds)}${
            item.kind === 'WORKOUT'
              ? ` · ${weightDisplay(item.volumeKg ?? 0, weightUnit)} ${weightUnit}`
              : item.distanceKm
                ? ` · ${distanceDisplay(item.distanceKm, distanceUnit)} ${distanceUnit}`
                : ''
          }`}
          rightSlot={item.pending ? <StatusText label="Local" tone="pending" /> : undefined}
          showChevron
          onPress={() => openEntry(item)}
        />
      ))}
    </View>
  );
}
