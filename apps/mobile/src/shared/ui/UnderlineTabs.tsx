import { Pressable, ScrollView, Text, View } from 'react-native';

export interface UnderlineTabItem<T extends string> {
  key: T;
  label: string;
  count?: number;
}

interface UnderlineTabsProps<T extends string> {
  items: readonly UnderlineTabItem<T>[];
  activeKey: T;
  onChange: (key: T) => void;
  /** Scrollable = filtros en píldoras con contorno; si no, pestañas con subrayado. */
  scrollable?: boolean;
}

export function UnderlineTabs<T extends string>({
  items,
  activeKey,
  onChange,
  scrollable = false,
}: UnderlineTabsProps<T>) {
  if (scrollable) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 10 }}
        className="grow-0"
      >
        {items.map((item) => {
          const isActive = item.key === activeKey;
          return (
            <Pressable
              key={item.key}
              onPress={() => onChange(item.key)}
              className={`min-h-[40px] items-center justify-center rounded-full border px-4 ${
                isActive ? 'border-accent bg-surface' : 'border-line bg-surface'
              }`}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
            >
              <Text
                className={`text-[14px] font-semibold ${isActive ? 'text-accent' : 'text-ink'}`}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <View className="flex-row border-b border-line bg-surface">
      {items.map((item) => {
        const isActive = item.key === activeKey;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            className="min-h-[48px] flex-1 flex-row items-center justify-center gap-1.5"
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Text
              className={`text-[15px] font-semibold ${isActive ? 'text-ink' : 'text-ink-muted'}`}
            >
              {item.label}
            </Text>
            {item.count !== undefined ? (
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="text-[12px] font-semibold text-ink-subtle"
              >
                {item.count}
              </Text>
            ) : null}
            <View
              className={`absolute bottom-0 left-4 right-4 h-[3px] rounded-full ${
                isActive ? 'bg-accent' : 'bg-transparent'
              }`}
            />
          </Pressable>
        );
      })}
    </View>
  );
}
