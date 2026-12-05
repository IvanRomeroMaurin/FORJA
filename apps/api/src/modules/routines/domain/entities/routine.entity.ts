export class RoutineDayExercise {
  constructor(
    public readonly id: string,
    public readonly routineDayId: string,
    public readonly exerciseId: string,
    public readonly orderIndex: number,
    public readonly targetSets: number,
    public readonly targetRepsMin: number,
    public readonly targetRepsMax: number,
    public readonly restSeconds: number,
    public readonly notes: string | null,
  ) {}
}

export class RoutineDay {
  constructor(
    public readonly id: string,
    public readonly routineId: string,
    public readonly name: string,
    public readonly orderIndex: number,
    public readonly scheduledWeekday: number | null,
    public readonly exercises: readonly RoutineDayExercise[],
  ) {}
}

export class Routine {
  constructor(
    public readonly id: string,
    public readonly userId: string | null,
    public readonly slug: string | null,
    public readonly name: string,
    public readonly description: string | null,
    public readonly isTemplate: boolean,
    public readonly isActive: boolean,
    public readonly archivedAt: Date | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly days: readonly RoutineDay[],
  ) {}

  isArchived(): boolean {
    return this.archivedAt !== null;
  }

  isVisibleTo(actorUserId: string): boolean {
    return this.isTemplate || this.userId === actorUserId;
  }

  canBeEditedBy(actorUserId: string): boolean {
    return !this.isTemplate && this.userId === actorUserId;
  }

  canBeActivatedBy(actorUserId: string): boolean {
    return this.canBeEditedBy(actorUserId) && !this.isArchived();
  }
}
