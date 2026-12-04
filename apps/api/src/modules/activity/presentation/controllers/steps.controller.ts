import { Body, Controller, Get, Param, Put, Query, UseGuards } from '@nestjs/common';
import {
  CalendarDateSchema,
  type DailyStepLogDto,
  type ListStepsQuery,
  ListStepsQuerySchema,
  type UpsertDailyStepsInput,
  UpsertDailyStepsSchema,
} from '@forja/domain';
import { CurrentUser } from '../../../../common/auth/current-user.decorator';
import { type AuthenticatedUser, JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { ZodValidationPipe } from '../../../../common/pipes/zod-validation.pipe';
import { ListDailyStepsUseCase } from '../../application/use-cases/list-daily-steps.use-case';
import { UpsertDailyStepsUseCase } from '../../application/use-cases/upsert-daily-steps.use-case';

@Controller('steps')
@UseGuards(JwtAuthGuard)
export class StepsController {
  constructor(
    private readonly upsertSteps: UpsertDailyStepsUseCase,
    private readonly listSteps: ListDailyStepsUseCase,
  ) {}

  @Put(':date')
  upsert(
    @CurrentUser() user: AuthenticatedUser,
    @Param('date', new ZodValidationPipe(CalendarDateSchema)) date: string,
    @Body(new ZodValidationPipe(UpsertDailyStepsSchema)) body: UpsertDailyStepsInput,
  ): Promise<DailyStepLogDto> {
    return this.upsertSteps.execute(user.userId, date, body);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(ListStepsQuerySchema)) query: ListStepsQuery,
  ): Promise<DailyStepLogDto[]> {
    return this.listSteps.execute(user.userId, query);
  }
}
