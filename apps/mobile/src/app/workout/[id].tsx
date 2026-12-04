import { useLocalSearchParams } from 'expo-router';
import { WorkoutDetailScreen } from '@/features/workouts';

export default function WorkoutDetailRoute() {
  const { id, newPrs } = useLocalSearchParams<{ id: string; newPrs?: string }>();
  const parsedPrs = newPrs ? Number(newPrs) : 0;

  return (
    <WorkoutDetailScreen
      sessionId={id ?? ''}
      newPrsCount={Number.isFinite(parsedPrs) ? parsedPrs : 0}
    />
  );
}
