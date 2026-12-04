import { Pressable, Text, View } from 'react-native';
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
    <View className="border-b border-line pb-2">
      <View className="flex-row px-2 pb-1">
        {WEEKDAYS.map((label, index) => (
          <Text key={index} className="flex-1 text-center text-[12px] text-ink-subtle">
            {label}
          </Text>
        ))}
      </View>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} className="flex-row px-2">
          {row.map((dateKey, colIndex) => {
            if (!dateKey) {
              return <View key={colIndex} className="h-12 flex-1" />;
            }
            const marker = markers.get(dateKey);
            const selected = dateKey === selectedKey;
            return (
              <Pressable
                key={dateKey}
                onPress={() => onSelect(dateKey)}
                className={`h-12 flex-1 items-center justify-center border ${
                  selected ? 'border-accent' : 'border-transparent'
                }`}
                accessibilityRole="button"
                accessibilityLabel={dateKey}
              >
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className={`text-[14px] ${
                    dateKey === todayKey ? 'font-bold text-accent' : 'text-ink'
                  }`}
                >
                  {Number(dateKey.slice(8))}
                </Text>
                <View className="mt-1 h-1.5 flex-row gap-0.5">
                  {marker?.workout ? <View className="h-1.5 w-1.5 bg-accent" /> : null}
                  {marker?.cardio ? <View className="h-1.5 w-1.5 bg-ink" /> : null}
                  {marker?.goalReached ? <View className="h-1.5 w-1.5 bg-ink-subtle" /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
