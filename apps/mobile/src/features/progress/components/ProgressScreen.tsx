import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { ProgressPanel } from './ProgressPanel';

export function ProgressScreen() {
  const router = useRouter();
  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader title="Progreso" onBack={() => router.back()} />
      <ProgressPanel />
    </View>
  );
}
