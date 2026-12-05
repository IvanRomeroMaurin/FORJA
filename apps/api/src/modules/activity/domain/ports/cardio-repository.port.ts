import type {
  CardioDiscipline,
  CardioIntervalKind,
  CardioMode,
  CardioRoutePoint,
} from '@forja/domain';
import type { CardioSessionEntity } from '../entities/cardio-session.entity';

export const CARDIO_REPOSITORY = Symbol('CARDIO_REPOSITORY');

export interface SaveCardioSessionRecord {
  id: string;
  userId: string;
  discipline: CardioDiscipline;
  mode: CardioMode;
  startedAt: Date;
  durationSeconds: number;
  distanceKm: number | null;
  rpe: number | null;
  bodyWeightKgSnapshot: number | null;
  estimatedCaloriesKcal: number;
  notes: string | null;
  intervals: Array<{
    id: string;
    orderIndex: number;
    kind: CardioIntervalKind;
    durationSeconds: number;
    distanceMeters: number | null;
  }>;
  routePoints: readonly CardioRoutePoint[];
}

export interface ICardioRepository {
  findById(sessionId: string): Promise<CardioSessionEntity | null>;
  listByUser(userId: string, limit: number, offset: number): Promise<CardioSessionEntity[]>;
  create(record: SaveCardioSessionRecord): Promise<CardioSessionEntity>;
  update(record: SaveCardioSessionRecord): Promise<CardioSessionEntity>;
  deleteById(sessionId: string): Promise<void>;
}
