import { Inject, Injectable } from '@nestjs/common';
import type { CardioSessionDto, ListCardioQuery } from '@forja/domain';
import {
  CARDIO_REPOSITORY,
  type ICardioRepository,
} from '../../domain/ports/cardio-repository.port';
import { toCardioSessionDto } from '../dto/activity.presenter';

@Injectable()
export class ListCardioSessionsUseCase {
  constructor(@Inject(CARDIO_REPOSITORY) private readonly cardioRepo: ICardioRepository) {}

  async execute(userId: string, query: ListCardioQuery): Promise<CardioSessionDto[]> {
    const sessions = await this.cardioRepo.listByUser(userId, query.limit, query.offset);
    return sessions.map(toCardioSessionDto);
  }
}
