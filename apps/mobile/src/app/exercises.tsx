import { useRouter } from 'expo-router';
import { ExercisesScreen } from '@/features/exercises';

export default function ExercisesRoute() {
  const router = useRouter();
  return <ExercisesScreen onBack={() => router.back()} />;
}
