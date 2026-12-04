import { Inject, Injectable } from '@nestjs/common';
import type { CardioSessionDto } from '@forja/domain';
import {
  CardioSessionForbiddenError,
  CardioSessionNotFoundError,
} from '../../domain/exceptions/activity.errors';
import {
  CARDIO_REPOSITORY,
  type ICardioRepository,
} from '../../domain/ports/cardio-repository.port';
import { toCardioSessionDto } from '../dto/activity.presenter';

@Injectable()
export class GetCardioSessionUseCase {
  constructor(@Inject(CARDIO_REPOSITORY) private readonly cardioRepo: ICardioRepository) {}

  async execute(userId: string, sessionId: string): Promise<CardioSessionDto> {
    const session = await this.cardioRepo.findById(sessionId);
    if (!session) {
      throw new CardioSessionNotFoundError(sessionId);
    }
    if (!session.isOwnedBy(userId)) {
      throw new CardioSessionForbiddenError();
    }
    return toCardioSessionDto(session);
  }
}
