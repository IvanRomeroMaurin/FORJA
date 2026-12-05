import { Inject, Injectable } from '@nestjs/common';
import {
  type CardioSessionDto,
  type UpdateCardioSessionInput,
  computeCardioMetrics,
  downsampleRoutePoints,
} from '@forja/domain';
import { UNIT_OF_WORK, type IUnitOfWork } from '../../../../common/contracts/unit-of-work.contract';
import {
  USER_PROFILE_READER_CONTRACT,
  type IUserProfileReaderContract,
} from '../../../../common/contracts/user-profile-reader.contract';
import {
  CardioSessionForbiddenError,
  CardioSessionNotFoundError,
} from '../../domain/exceptions/activity.errors';
import {
  CARDIO_REPOSITORY,
  type ICardioRepository,
} from '../../domain/ports/cardio-repository.port';
import { toCardioSessionDto } from '../dto/activity.presenter';
import { toIntervalRecords } from '../dto/interval-records';

@Injectable()
export class UpdateCardioSessionUseCase {
  constructor(
    @Inject(CARDIO_REPOSITORY) private readonly cardioRepo: ICardioRepository,
    @Inject(USER_PROFILE_READER_CONTRACT)
    private readonly profileReader: IUserProfileReaderContract,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(
    userId: string,
    sessionId: string,
    input: UpdateCardioSessionInput,
  ): Promise<CardioSessionDto> {
    const existing = await this.cardioRepo.findById(sessionId);
    if (!existing) {
      throw new CardioSessionNotFoundError(sessionId);
    }
    if (!existing.isOwnedBy(userId)) {
      throw new CardioSessionForbiddenError();
    }

    // Conserva el peso histórico de la sesión; solo cae al peso actual si nunca se registró uno.
    const bodyWeightKgSnapshot =
      existing.bodyWeightKgSnapshot ??
      (await this.profileReader.getBiometricSnapshot(userId))?.currentWeightKg ??
      null;
    const { estimatedCaloriesKcal } = computeCardioMetrics({
      discipline: input.discipline,
      durationSeconds: input.durationSeconds,
      rpe: input.rpe ?? null,
      weightKg: bodyWeightKgSnapshot,
    });

    const updated = await this.unitOfWork.execute(() =>
      this.cardioRepo.update({
        id: sessionId,
        userId,
        discipline: input.discipline,
        mode: input.mode,
        startedAt: new Date(input.startedAt),
        durationSeconds: input.durationSeconds,
        distanceKm: input.distanceKm ?? null,
        rpe: input.rpe ?? null,
        bodyWeightKgSnapshot,
        estimatedCaloriesKcal,
        notes: input.notes ?? null,
        intervals: toIntervalRecords(input.intervals),
        routePoints:
          input.routePoints !== undefined
            ? downsampleRoutePoints(input.routePoints)
            : existing.routePoints,
      }),
    );

    return toCardioSessionDto(updated);
  }
}
