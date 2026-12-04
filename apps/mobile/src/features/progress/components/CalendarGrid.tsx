import { Pressable, Text, View } from 'react-native';
import { UI_COLORS } from '@/shared/ui/tokens';
import type { DayMarkers } from '../hooks/useHistoryController';

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

interface CalendarGridProps {
  cells: ReadonlyArray<string | null>;
  markers: ReadonlyMap<string, DayMarkers>;
  selectedKey: string;
  todayKey: string;
  onSelect: (dateKey: string) => void;
}

export function CalendarGrid({
  cells,
  markers,
  selectedKey,
  todayKey,
  onSelect,
}: CalendarGridProps) {
  const rows: Array<Array<string | null>> = [];
  for (let i = 0; i < cells.length; i += 7) {
    rows.push(cells.slice(i, i + 7) as Array<string | null>);
  }

  return (
    <View className="mx-4 rounded-2xl bg-surface px-2 py-3">
      <View className="flex-row pb-1">
        {WEEKDAYS.map((label, index) => (
          <Text key={index} className="flex-1 text-center text-[12px] text-ink-muted">
            {label}
          </Text>
        ))}
      </View>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} className="flex-row">
          {row.map((dateKey, colIndex) => {
            if (!dateKey) {
              return <View key={colIndex} className="h-14 flex-1" />;
            }
            const marker = markers.get(dateKey);
            const selected = dateKey === selectedKey;
            const isToday = dateKey === todayKey;
            return (
              <Pressable
                key={dateKey}
                onPress={() => onSelect(dateKey)}
                className="h-14 flex-1 items-center justify-center"
                accessibilityRole="button"
                accessibilityLabel={dateKey}
              >
                <View
                  className={`h-9 w-9 items-center justify-center rounded-full ${
                    selected ? 'bg-accent' : isToday ? 'border border-accent' : ''
                  }`}
                >
                  <Text
                    style={{ fontVariant: ['tabular-nums'] }}
                    className={`text-[15px] ${
                      selected ? 'font-bold text-accent-ink' : 'font-medium text-ink'
                    }`}
                  >
                    {Number(dateKey.slice(8))}
                  </Text>
                </View>
                <View className="mt-0.5 h-1.5 flex-row gap-1">
                  {marker?.workout ? (
                    <View
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: UI_COLORS.accent }}
                    />
                  ) : null}
                  {marker?.cardio ? (
                    <View
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: UI_COLORS.cardio }}
                    />
                  ) : null}
                  {marker?.goalReached ? (
                    <View
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: UI_COLORS.steps }}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
