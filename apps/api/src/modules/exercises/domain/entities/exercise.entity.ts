import type { EquipmentType, ExerciseType, MuscleGroup } from '@forja/domain';

export class Exercise {
  constructor(
    public readonly id: string,
    public readonly userId: string | null,
    public readonly slug: string | null,
    public readonly name: string,
    public readonly primaryMuscleGroup: MuscleGroup,
    public readonly secondaryMuscleGroups: readonly MuscleGroup[],
    public readonly exerciseType: ExerciseType,
    public readonly equipment: EquipmentType,
    public readonly description: string | null,
    public readonly archivedAt: Date | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  isGlobal(): boolean {
    return this.userId === null;
  }

  isArchived(): boolean {
    return this.archivedAt !== null;
  }

  isVisibleTo(actorUserId: string): boolean {
    return this.isGlobal() || this.userId === actorUserId;
  }

  canBeEditedBy(actorUserId: string): boolean {
    return !this.isGlobal() && this.userId === actorUserId;
  }
}
