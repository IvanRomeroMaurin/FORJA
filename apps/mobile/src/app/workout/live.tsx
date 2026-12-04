import { useLocalSearchParams } from 'expo-router';
import { LiveWorkoutScreen } from '@/features/workouts';

export default function LiveWorkoutRoute() {
  const { routineId, routineDayId } = useLocalSearchParams<{
    routineId?: string;
    routineDayId?: string;
  }>();

  return <LiveWorkoutScreen routineId={routineId} routineDayId={routineDayId} />;
}
