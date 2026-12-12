import { Pressable, ScrollView, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { ListRow } from '@/shared/ui/ListRow';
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

export function HistoryCalendarPanel() {
  const c = useHistoryController();
  const periodLabel =
    c.mode === 'month'
      ? `${MONTHS[c.month - 1]} ${c.year}`
      : `Semana del ${shortDate(c.cells[0] as string)}`;

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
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

      <Text className="px-5 pt-6 pb-2 text-[18px] font-bold text-ink">
        {shortDate(c.selectedKey)}
      </Text>
      {c.selectedDayReport.totalExpenditureKcal > 0 ? (
        <ListRow
          title="Gasto calórico del día"
          subtitle={
            c.selectedDayReport.totalBasalCaloriesKcal > 0
              ? `Basal ${c.selectedDayReport.totalBasalCaloriesKcal.toLocaleString('es-AR')} + Ejercicio ${c.selectedDayReport.totalCaloriesKcal.toLocaleString('es-AR')} kcal`
              : 'Solo ejercicio registrado'
          }
          rightText={`${c.selectedDayReport.totalExpenditureKcal.toLocaleString('es-AR')} kcal`}
        />
      ) : null}
      {c.stepsOfSelected !== null ? (
        <ListRow
          title="Pasos"
          rightText={`${c.stepsOfSelected.toLocaleString('es-AR')} / ${c.dailyStepGoal.toLocaleString('es-AR')}`}
        />
      ) : null}
      {c.entries.length === 0 && c.stepsOfSelected === null ? (
        <Text className="px-5 text-[14px] text-ink-muted">Sin actividad este día.</Text>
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
      <View className="flex-row gap-5 px-5 pt-4">
        {[
          ['Fuerza', UI_COLORS.accent],
          ['Cardio', UI_COLORS.cardio],
          ['Meta de pasos', UI_COLORS.steps],
        ].map(([label, color]) => (
          <View key={label} className="flex-row items-center gap-1.5">
            <View className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
            <Text className="text-[12px] text-ink-muted">{label}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
