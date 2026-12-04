import type { Routine } from '../entities/routine.entity';
import type { CreateRoutineRecordInput, UpdateRoutineRecordInput } from '../entities/routine.types';

export const ROUTINE_REPOSITORY = Symbol('ROUTINE_REPOSITORY');

export interface IRoutineRepository {
  findById(id: string): Promise<Routine | null>;
  findVisibleForUser(actorUserId: string): Promise<Routine[]>;
  findActiveByUserId(userId: string): Promise<Routine | null>;
  create(input: CreateRoutineRecordInput): Promise<Routine>;
  update(id: string, input: UpdateRoutineRecordInput, updatedAt: Date): Promise<Routine>;
  deactivateAllForUser(userId: string, updatedAt: Date): Promise<void>;
  setActive(id: string, updatedAt: Date): Promise<Routine>;
  archive(id: string, archivedAt: Date): Promise<Routine>;
}
