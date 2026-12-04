export const ROUTINE_READER_CONTRACT = Symbol('ROUTINE_READER_CONTRACT');

export interface ActiveRoutineSummary {
  id: string;
  name: string;
  days: Array<{
    id: string;
    name: string;
    orderIndex: number;
    exercises: Array<{
      id: string;
      exerciseId: string;
      orderIndex: number;
      targetSets: number;
      targetRepsMin: number;
      targetRepsMax: number;
      restSeconds: number;
    }>;
  }>;
}

export interface IRoutineReaderContract {
  findActiveByUserId(userId: string): Promise<ActiveRoutineSummary | null>;
}
