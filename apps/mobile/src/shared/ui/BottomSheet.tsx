import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface BottomSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function BottomSheet({ visible, title, onClose, children }: BottomSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end bg-black/70"
      >
        <Pressable className="flex-1" onPress={onClose} accessibilityLabel="Cerrar panel" />
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          className="max-h-[85%] rounded-t-lg border-t border-line bg-surface"
        >
          <View className="items-center pt-2.5 pb-1">
            <View className="h-1 w-9 rounded-full bg-line-strong" />
          </View>
          <View className="flex-row items-center justify-between border-b border-line px-4 py-3">
            <Text className="text-[17px] font-semibold text-ink">{title}</Text>
            <Pressable
              onPress={onClose}
              className="min-h-[44px] min-w-[44px] items-end justify-center"
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
            >
              <Text className="text-[14px] font-medium text-ink-muted">Cerrar</Text>
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, gap: 16 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
