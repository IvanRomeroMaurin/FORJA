export interface PersistRoutineDayExerciseInput {
  id: string;
  exerciseId: string;
  orderIndex: number;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSeconds: number;
  notes: string | null;
}

export interface PersistRoutineDayInput {
  id: string;
  name: string;
  orderIndex: number;
  scheduledWeekday: number | null;
  exercises: readonly PersistRoutineDayExerciseInput[];
}

export interface CreateRoutineRecordInput {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  isActive: boolean;
  days: readonly PersistRoutineDayInput[];
}

export interface UpdateRoutineRecordInput {
  name?: string;
  description?: string | null;
  days?: readonly PersistRoutineDayInput[];
}
