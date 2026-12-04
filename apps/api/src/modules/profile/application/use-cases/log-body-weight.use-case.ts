import { Inject, Injectable } from '@nestjs/common';
import {
  type BodyWeightLogResponse,
  type CreateBodyWeightLogRequest,
  generateUuidV7,
} from '@forja/domain';
import { BodyWeightLogForbiddenError } from '../../domain/exceptions/profile.errors';
import {
  BODY_WEIGHT_LOG_REPOSITORY,
  type IBodyWeightLogRepository,
} from '../../domain/ports/body-weight-log-repository.port';

@Injectable()
export class LogBodyWeightUseCase {
  constructor(
    @Inject(BODY_WEIGHT_LOG_REPOSITORY)
    private readonly bodyWeightLogRepository: IBodyWeightLogRepository,
  ) {}

  async execute(
    actorUserId: string,
    input: CreateBodyWeightLogRequest,
  ): Promise<BodyWeightLogResponse> {
    if (input.id) {
      const existing = await this.bodyWeightLogRepository.findById(input.id);
      if (existing) {
        if (!existing.belongsToUser(actorUserId)) {
          throw new BodyWeightLogForbiddenError();
        }
        // Idempotencia offline-first: si el cliente reintenta con el mismo UUID, devolvemos el registro existente.
        return {
          id: existing.id,
          userId: existing.userId,
          weightKg: existing.weightKg,
          recordedAt: existing.recordedAt.toISOString(),
          createdAt: existing.createdAt.toISOString(),
        };
      }
    }

    const created = await this.bodyWeightLogRepository.create({
      id: input.id ?? generateUuidV7(),
      userId: actorUserId,
      weightKg: input.weightKg,
      recordedAt: input.recordedAt ? new Date(input.recordedAt) : new Date(),
    });

    return {
      id: created.id,
      userId: created.userId,
      weightKg: created.weightKg,
      recordedAt: created.recordedAt.toISOString(),
      createdAt: created.createdAt.toISOString(),
    };
  }
}
