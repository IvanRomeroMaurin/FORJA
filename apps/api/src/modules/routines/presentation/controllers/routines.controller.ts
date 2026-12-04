import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  type CloneRoutineRequest,
  CloneRoutineRequestSchema,
  type CreateRoutineRequest,
  CreateRoutineRequestSchema,
  type RoutineDto,
  RoutineDtoSchema,
  type RoutinesListResponse,
  type UpdateRoutineRequest,
  UpdateRoutineRequestSchema,
} from '@forja/domain';
import { CurrentUser } from '../../../../common/auth/current-user.decorator';
import { type AuthenticatedUser, JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { ZodValidationPipe } from '../../../../common/pipes/zod-validation.pipe';
import { ActivateRoutineUseCase } from '../../application/use-cases/activate-routine.use-case';
import { ArchiveRoutineUseCase } from '../../application/use-cases/archive-routine.use-case';
import { CloneRoutineTemplateUseCase } from '../../application/use-cases/clone-routine-template.use-case';
import { CreateRoutineUseCase } from '../../application/use-cases/create-routine.use-case';
import { GetRoutineByIdUseCase } from '../../application/use-cases/get-routine-by-id.use-case';
import { ListRoutinesUseCase } from '../../application/use-cases/list-routines.use-case';
import { UpdateRoutineUseCase } from '../../application/use-cases/update-routine.use-case';

@Controller('routines')
@UseGuards(JwtAuthGuard)
export class RoutinesController {
  constructor(
    private readonly listRoutinesUseCase: ListRoutinesUseCase,
    private readonly getRoutineByIdUseCase: GetRoutineByIdUseCase,
    private readonly createRoutineUseCase: CreateRoutineUseCase,
    private readonly updateRoutineUseCase: UpdateRoutineUseCase,
    private readonly cloneRoutineTemplateUseCase: CloneRoutineTemplateUseCase,
    private readonly activateRoutineUseCase: ActivateRoutineUseCase,
    private readonly archiveRoutineUseCase: ArchiveRoutineUseCase,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser): Promise<RoutinesListResponse> {
    return this.listRoutinesUseCase.execute(user.userId);
  }

  @Get(':id')
  getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(RoutineDtoSchema.shape.id)) routineId: string,
  ): Promise<RoutineDto> {
    return this.getRoutineByIdUseCase.execute(user.userId, routineId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateRoutineRequestSchema)) body: CreateRoutineRequest,
  ): Promise<RoutineDto> {
    return this.createRoutineUseCase.execute(user.userId, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(RoutineDtoSchema.shape.id)) routineId: string,
    @Body(new ZodValidationPipe(UpdateRoutineRequestSchema)) body: UpdateRoutineRequest,
  ): Promise<RoutineDto> {
    return this.updateRoutineUseCase.execute(user.userId, routineId, body);
  }

  @Post(':id/clone')
  @HttpCode(HttpStatus.CREATED)
  clone(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(RoutineDtoSchema.shape.id)) routineId: string,
    @Body(new ZodValidationPipe(CloneRoutineRequestSchema)) body: CloneRoutineRequest,
  ): Promise<RoutineDto> {
    return this.cloneRoutineTemplateUseCase.execute(user.userId, routineId, body);
  }

  @Post(':id/activate')
  @HttpCode(HttpStatus.OK)
  activate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(RoutineDtoSchema.shape.id)) routineId: string,
  ): Promise<RoutineDto> {
    return this.activateRoutineUseCase.execute(user.userId, routineId);
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  archive(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(RoutineDtoSchema.shape.id)) routineId: string,
  ): Promise<RoutineDto> {
    return this.archiveRoutineUseCase.execute(user.userId, routineId);
  }
}
