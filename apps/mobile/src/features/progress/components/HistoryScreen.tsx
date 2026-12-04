import { Pressable, ScrollView, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { ListRow } from '@/shared/ui/ListRow';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { StatusText } from '@/shared/ui/StatusText';
import { UI_COLORS } from '@/shared/ui/tokens';
import { useHistoryController } from '../hooks/useHistoryController';
import { CalendarGrid } from './CalendarGrid';
import { CARDIO_LABEL, distanceDisplay, durationLabel, shortDate, weightDisplay } from './display';

const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export function HistoryScreen() {
  const c = useHistoryController();
  const periodLabel =
    c.mode === 'month'
      ? `${MONTHS[c.month - 1]} ${c.year}`
      : `Semana del ${shortDate(c.cells[0] as string)}`;

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader
        title="Historial"
        rightAction={
          <Pressable
            onPress={c.openProgress}
            className="min-h-[40px] justify-center rounded-md border border-line-strong px-3.5"
            accessibilityRole="button"
          >
            <Text className="text-[14px] font-semibold text-ink">Progreso</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="px-4 py-3">
          <SegmentedControl
            options={[
              { value: 'week', label: 'Semana' },
              { value: 'month', label: 'Mes' },
            ]}
            selectedValue={c.mode}
            onSelect={c.setMode}
          />
        </View>
        <View className="flex-row items-center justify-between px-2 pb-1">
          <Pressable
            onPress={c.previous}
            className="h-11 w-11 items-center justify-center"
            accessibilityLabel="Anterior"
          >
            <ChevronLeft size={20} color={UI_COLORS.ink} strokeWidth={1.75} />
          </Pressable>
          <Text className="text-[15px] font-semibold text-ink">{periodLabel}</Text>
          <Pressable
            onPress={c.next}
            className="h-11 w-11 items-center justify-center"
            accessibilityLabel="Siguiente"
          >
            <ChevronRight size={20} color={UI_COLORS.ink} strokeWidth={1.75} />
          </Pressable>
        </View>
        <CalendarGrid
          cells={c.cells}
          markers={c.markers}
          selectedKey={c.selectedKey}
          todayKey={c.todayKey}
          onSelect={c.select}
        />

        <Text className="px-4 pt-4 pb-1 text-[15px] font-semibold text-ink">
          {shortDate(c.selectedKey)}
        </Text>
        {c.stepsOfSelected !== null ? (
          <ListRow
            title="Pasos"
            rightText={`${c.stepsOfSelected.toLocaleString('es-AR')} / ${c.dailyStepGoal.toLocaleString('es-AR')}`}
          />
        ) : null}
        {c.entries.length === 0 && c.stepsOfSelected === null ? (
          <Text className="px-4 pt-2 text-[14px] text-ink-muted">Sin actividad este día.</Text>
        ) : null}
        {c.entries.map((entry) => (
          <ListRow
            key={entry.id}
            title={
              entry.kind === 'WORKOUT'
                ? entry.title
                : CARDIO_LABEL[entry.title as keyof typeof CARDIO_LABEL]
            }
            subtitle={
              entry.kind === 'WORKOUT'
                ? `${durationLabel(entry.durationSeconds)} · ${weightDisplay(entry.volumeKg ?? 0, c.weightUnit)} ${c.weightUnit}`
                : `${durationLabel(entry.durationSeconds)}${
                    entry.distanceKm
                      ? ` · ${distanceDisplay(entry.distanceKm, c.distanceUnit)} ${c.distanceUnit}`
                      : ''
                  }`
            }
            rightSlot={entry.pending ? <StatusText label="Local" tone="pending" /> : undefined}
            showChevron
            onPress={() => c.openEntry(entry)}
          />
        ))}
        <View className="flex-row gap-4 px-4 pt-4">
          <StatusText label="Fuerza" tone="active" />
          <StatusText label="Cardio" tone="neutral" />
          <Text className="text-[12px] text-ink-subtle">Gris: meta de pasos</Text>
        </View>
      </ScrollView>
    </View>
  );
}
