import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { ReportsPanel } from './ReportsPanel';

export function ReportsScreen() {
  const router = useRouter();
  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader title="Reportes" onBack={() => router.back()} />
      <ReportsPanel />
    </View>
  );
}
