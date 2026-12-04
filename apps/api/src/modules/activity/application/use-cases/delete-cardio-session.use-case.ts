import { Inject, Injectable } from '@nestjs/common';
import {
  CardioSessionForbiddenError,
  CardioSessionNotFoundError,
} from '../../domain/exceptions/activity.errors';
import {
  CARDIO_REPOSITORY,
  type ICardioRepository,
} from '../../domain/ports/cardio-repository.port';

@Injectable()
export class DeleteCardioSessionUseCase {
  constructor(@Inject(CARDIO_REPOSITORY) private readonly cardioRepo: ICardioRepository) {}

  async execute(userId: string, sessionId: string): Promise<void> {
    const existing = await this.cardioRepo.findById(sessionId);
    if (!existing) {
      throw new CardioSessionNotFoundError(sessionId);
    }
    if (!existing.isOwnedBy(userId)) {
      throw new CardioSessionForbiddenError();
    }
    await this.cardioRepo.deleteById(sessionId);
  }
}
