import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  type CardioSessionDto,
  type CreateCardioSessionInput,
  CreateCardioSessionSchema,
  type ListCardioQuery,
  ListCardioQuerySchema,
  type UpdateCardioSessionInput,
  UpdateCardioSessionSchema,
} from '@forja/domain';
import { CurrentUser } from '../../../../common/auth/current-user.decorator';
import { type AuthenticatedUser, JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { ZodValidationPipe } from '../../../../common/pipes/zod-validation.pipe';
import { DeleteCardioSessionUseCase } from '../../application/use-cases/delete-cardio-session.use-case';
import { GetCardioSessionUseCase } from '../../application/use-cases/get-cardio-session.use-case';
import { ListCardioSessionsUseCase } from '../../application/use-cases/list-cardio-sessions.use-case';
import { SaveCardioSessionUseCase } from '../../application/use-cases/save-cardio-session.use-case';
import { UpdateCardioSessionUseCase } from '../../application/use-cases/update-cardio-session.use-case';

@Controller('cardio')
@UseGuards(JwtAuthGuard)
export class CardioController {
  constructor(
    private readonly saveCardio: SaveCardioSessionUseCase,
    private readonly listCardio: ListCardioSessionsUseCase,
    private readonly getCardio: GetCardioSessionUseCase,
    private readonly updateCardio: UpdateCardioSessionUseCase,
    private readonly deleteCardio: DeleteCardioSessionUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateCardioSessionSchema)) body: CreateCardioSessionInput,
  ): Promise<CardioSessionDto> {
    return this.saveCardio.execute(user.userId, body);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(ListCardioQuerySchema)) query: ListCardioQuery,
  ): Promise<CardioSessionDto[]> {
    return this.listCardio.execute(user.userId, query);
  }

  @Get(':id')
  getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<CardioSessionDto> {
    return this.getCardio.execute(user.userId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(UpdateCardioSessionSchema)) body: UpdateCardioSessionInput,
  ): Promise<CardioSessionDto> {
    return this.updateCardio.execute(user.userId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<void> {
    return this.deleteCardio.execute(user.userId, id);
  }
}
