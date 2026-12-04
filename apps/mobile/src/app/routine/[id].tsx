import { useLocalSearchParams } from 'expo-router';
import { RoutineDetailScreen } from '@/features/routines';

export default function RoutineDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RoutineDetailScreen routineId={id ?? ''} />;
}
