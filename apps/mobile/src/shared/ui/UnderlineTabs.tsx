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

export function UnderlineTabs<T extends string>({
  items,
  activeKey,
  onChange,
  scrollable = false,
}: UnderlineTabsProps<T>) {
  const renderTab = (item: UnderlineTabItem<T>) => {
    const isActive = item.key === activeKey;
    return (
      <Pressable
        key={item.key}
        onPress={() => onChange(item.key)}
        className={`min-h-[44px] flex-row items-center justify-center gap-1.5 border-b-2 px-4 ${
          scrollable ? '' : 'flex-1'
        } ${isActive ? 'border-accent' : 'border-transparent'}`}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
      >
        <Text
          className={`text-[14px] ${
            isActive ? 'font-semibold text-ink' : 'font-medium text-ink-muted'
          }`}
        >
          {item.label}
        </Text>
        {item.count !== undefined ? (
          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className={`text-[12px] ${isActive ? 'font-semibold text-accent' : 'text-ink-subtle'}`}
          >
            {item.count}
          </Text>
        ) : null}
      </Pressable>
    );
  };

  if (scrollable) {
    return (
      <View className="border-b border-line">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row px-2">{items.map(renderTab)}</View>
        </ScrollView>
      </View>
    );
  }

  return <View className="flex-row border-b border-line">{items.map(renderTab)}</View>;
}
