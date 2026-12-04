import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  type CreateCustomExerciseRequest,
  CreateCustomExerciseRequestSchema,
  type ExerciseDto,
  ExerciseSchema,
  type ExercisesListResponse,
  type ListExercisesQuery,
  ListExercisesQuerySchema,
  type UpdateCustomExerciseRequest,
  UpdateCustomExerciseRequestSchema,
} from '@forja/domain';
import { CurrentUser } from '../../../../common/auth/current-user.decorator';
import { type AuthenticatedUser, JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { ZodValidationPipe } from '../../../../common/pipes/zod-validation.pipe';
import { ArchiveCustomExerciseUseCase } from '../../application/use-cases/archive-custom-exercise.use-case';
import { CreateCustomExerciseUseCase } from '../../application/use-cases/create-custom-exercise.use-case';
import { GetExerciseByIdUseCase } from '../../application/use-cases/get-exercise-by-id.use-case';
import { ListExercisesUseCase } from '../../application/use-cases/list-exercises.use-case';
import { UpdateCustomExerciseUseCase } from '../../application/use-cases/update-custom-exercise.use-case';

@Controller('exercises')
@UseGuards(JwtAuthGuard)
export class ExercisesController {
  constructor(
    private readonly listExercisesUseCase: ListExercisesUseCase,
    private readonly getExerciseByIdUseCase: GetExerciseByIdUseCase,
    private readonly createCustomExerciseUseCase: CreateCustomExerciseUseCase,
    private readonly updateCustomExerciseUseCase: UpdateCustomExerciseUseCase,
    private readonly archiveCustomExerciseUseCase: ArchiveCustomExerciseUseCase,
  ) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(ListExercisesQuerySchema)) query: ListExercisesQuery,
  ): Promise<ExercisesListResponse> {
    return this.listExercisesUseCase.execute(user.userId, query);
  }

  @Get(':id')
  getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(ExerciseSchema.shape.id)) exerciseId: string,
  ): Promise<ExerciseDto> {
    return this.getExerciseByIdUseCase.execute(user.userId, exerciseId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  createCustom(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateCustomExerciseRequestSchema))
    body: CreateCustomExerciseRequest,
  ): Promise<ExerciseDto> {
    return this.createCustomExerciseUseCase.execute(user.userId, body);
  }

  @Patch(':id')
  updateCustom(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(ExerciseSchema.shape.id)) exerciseId: string,
    @Body(new ZodValidationPipe(UpdateCustomExerciseRequestSchema))
    body: UpdateCustomExerciseRequest,
  ): Promise<ExerciseDto> {
    return this.updateCustomExerciseUseCase.execute(user.userId, exerciseId, body);
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  archiveCustom(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(ExerciseSchema.shape.id)) exerciseId: string,
  ): Promise<ExerciseDto> {
    return this.archiveCustomExerciseUseCase.execute(user.userId, exerciseId);
  }
}
