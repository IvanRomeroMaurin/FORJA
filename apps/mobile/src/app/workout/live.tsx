import { useLocalSearchParams } from 'expo-router';
import { LiveWorkoutScreen } from '@/features/workouts';

export default function LiveWorkoutRoute() {
  const { routineId, routineDayId, mode } = useLocalSearchParams<{
    routineId?: string;
    routineDayId?: string;
    mode?: string;
  }>();

  return (
    <LiveWorkoutScreen
      routineId={routineId}
      routineDayId={routineDayId}
      mode={mode === 'manual' ? 'manual' : 'live'}
    />
  );
}
