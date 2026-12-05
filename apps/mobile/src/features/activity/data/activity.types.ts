import type {
  CardioDiscipline,
  CardioIntervalKind,
  CardioMode,
  CardioRoutePoint,
  StepSource,
} from '@forja/domain';

export interface LocalCardioIntervalRecord {
  id: string;
  orderIndex: number;
  kind: CardioIntervalKind;
  durationSeconds: number;
  distanceMeters: number | null;
}

export interface LocalCardioSessionRecord {
  id: string;
  userId: string;
  discipline: CardioDiscipline;
  mode: CardioMode;
  status: 'IN_PROGRESS' | 'COMPLETED';
  startedAt: string;
  durationSeconds: number;
  clockBaseSeconds: number;
  clockResumedAt: string | null;
  openIntervalKind: CardioIntervalKind | null;
  openIntervalStartSeconds: number | null;
  effortMeters: number | null;
  gpsEnabled: boolean;
  gpsDistanceMeters: number;
  gpsLastLat: number | null;
  gpsLastLon: number | null;
  gpsLastTimestampMs: number | null;
  gpsLastAccuracyMeters: number | null;
  routePoints: CardioRoutePoint[];
  distanceKm: number | null;
  rpe: number | null;
  bodyWeightKgSnapshot: number | null;
  estimatedCaloriesKcal: number;
  notes: string | null;
  syncStatus: 'SYNCED' | 'PENDING';
  createdAt: string;
  updatedAt: string;
  intervals: LocalCardioIntervalRecord[];
}

export interface LocalStepLogRecord {
  id: string;
  userId: string;
  date: string;
  steps: number;
  source: StepSource;
  distanceKm: number;
  estimatedCaloriesKcal: number;
  syncStatus: 'SYNCED' | 'PENDING';
  createdAt: string;
  updatedAt: string;
}

/** Biometría mínima para estimar distancia y calorías de pasos; viene del perfil ya cacheado. */
export interface StepsBiometrics {
  heightCm: number;
  biologicalSex: 'MASCULINO' | 'FEMENINO';
  weightKg: number | null;
}
