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
  scrollable?: boolean;
}

/** Selector de secciones en píldoras (el nombre quedó por compatibilidad con los usos existentes). */
export function UnderlineTabs<T extends string>({
  items,
  activeKey,
  onChange,
  scrollable = false,
}: UnderlineTabsProps<T>) {
  const chips = items.map((item) => {
    const isActive = item.key === activeKey;
    return (
      <Pressable
        key={item.key}
        onPress={() => onChange(item.key)}
        className={`min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-full px-4 ${
          scrollable ? '' : 'flex-1'
        } ${isActive ? 'bg-accent' : 'bg-surface'}`}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
      >
        <Text
          className={`text-[14px] font-semibold ${isActive ? 'text-accent-ink' : 'text-ink-muted'}`}
        >
          {item.label}
        </Text>
        {item.count !== undefined ? (
          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className={`text-[12px] font-semibold ${isActive ? 'text-accent-ink' : 'text-ink-subtle'}`}
          >
            {item.count}
          </Text>
        ) : null}
      </Pressable>
    );
  });

  if (scrollable) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 6 }}
        className="grow-0"
      >
        {chips}
      </ScrollView>
    );
  }

  return <View className="flex-row gap-2 px-4 py-1.5">{chips}</View>;
}
