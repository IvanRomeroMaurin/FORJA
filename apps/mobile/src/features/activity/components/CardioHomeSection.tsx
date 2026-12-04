import { Pressable, Text, View } from 'react-native';
import { Play } from 'lucide-react-native';
import { formatClock } from '@/shared/lib/format';
import { ListRow } from '@/shared/ui/ListRow';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { StatusText } from '@/shared/ui/StatusText';
import { UI_COLORS } from '@/shared/ui/tokens';
import { DISCIPLINE_LABEL, formatDistance } from '../hooks/activity-format';
import { useCardioHomeController } from '../hooks/useCardioHomeController';

export function CardioHomeSection() {
  const { active, recent, distanceUnit, startLive, startManual, openSession } =
    useCardioHomeController();

  return (
    <View className="border-b border-line pt-5 pb-3">
      <Text className="px-4 pb-2 text-[15px] font-semibold text-ink">Cardio</Text>

      {active ? (
        <Pressable
          onPress={startLive}
          className="mb-1 flex-row items-center justify-between border-y border-line border-l-2 border-l-accent bg-surface px-4 py-3"
          accessibilityRole="button"
        >
          <View>
            <StatusText label="Cardio en curso" tone="active" />
            <Text className="mt-1 text-[15px] font-semibold text-ink">
              {DISCIPLINE_LABEL[active.discipline]}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5 rounded-md bg-accent px-3 py-2">
            <Play size={14} color={UI_COLORS.accentInk} strokeWidth={2.25} />
            <Text className="text-[13px] font-semibold text-accent-ink">Retomar</Text>
          </View>
        </Pressable>
      ) : (
        <View className="flex-row gap-2 px-4 pb-2">
          <View className="flex-1">
            <PrimaryButton label="Cardio en vivo" onPress={startLive} size="sm" />
          </View>
          <View className="flex-1">
            <PrimaryButton
              label="Cargar manual"
              onPress={startManual}
              variant="secondary"
              size="sm"
            />
          </View>
        </View>
      )}

      {recent.map((session) => (
        <ListRow
          key={session.id}
          title={DISCIPLINE_LABEL[session.discipline]}
          subtitle={`${new Date(session.startedAt).toLocaleDateString('es-AR', {
            day: 'numeric',
            month: 'short',
          })} · ${formatClock(session.durationSeconds)} · ${formatDistance(session.distanceKm, distanceUnit)}`}
          rightSlot={
            session.syncStatus === 'PENDING' ? (
              <StatusText label="Local" tone="pending" />
            ) : undefined
          }
          showChevron
          onPress={() => openSession(session.id)}
        />
      ))}
    </View>
  );
}
