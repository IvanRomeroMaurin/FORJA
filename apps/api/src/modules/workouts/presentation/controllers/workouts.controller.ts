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
  type CreateWorkoutSessionInput,
  type CreateWorkoutSessionResponse,
  CreateWorkoutSessionSchema,
  type ExerciseLastPerformanceDto,
  type ListWorkoutsQuery,
  ListWorkoutsQuerySchema,
  type PersonalRecordDto,
  type UpdateWorkoutSessionInput,
  UpdateWorkoutSessionSchema,
  type WorkoutSessionDto,
} from '@forja/domain';
import { CurrentUser } from '../../../../common/auth/current-user.decorator';
import { type AuthenticatedUser, JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { ZodValidationPipe } from '../../../../common/pipes/zod-validation.pipe';
import { DeleteWorkoutSessionUseCase } from '../../application/use-cases/delete-workout-session.use-case';
import { GetExerciseLastPerformanceUseCase } from '../../application/use-cases/get-exercise-last-performance.use-case';
import { GetWorkoutSessionUseCase } from '../../application/use-cases/get-workout-session.use-case';
import { ListPersonalRecordsUseCase } from '../../application/use-cases/list-personal-records.use-case';
import { ListWorkoutSessionsUseCase } from '../../application/use-cases/list-workout-sessions.use-case';
import { SaveWorkoutSessionUseCase } from '../../application/use-cases/save-workout-session.use-case';
import { UpdateWorkoutSessionUseCase } from '../../application/use-cases/update-workout-session.use-case';

@Controller('workouts')
@UseGuards(JwtAuthGuard)
export class WorkoutsController {
  constructor(
    private readonly saveWorkout: SaveWorkoutSessionUseCase,
    private readonly listWorkouts: ListWorkoutSessionsUseCase,
    private readonly getWorkout: GetWorkoutSessionUseCase,
    private readonly updateWorkout: UpdateWorkoutSessionUseCase,
    private readonly deleteWorkout: DeleteWorkoutSessionUseCase,
    private readonly listPersonalRecords: ListPersonalRecordsUseCase,
    private readonly getExerciseLastPerformance: GetExerciseLastPerformanceUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateWorkoutSessionSchema)) body: CreateWorkoutSessionInput,
  ): Promise<CreateWorkoutSessionResponse> {
    return this.saveWorkout.execute(user.userId, body);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(ListWorkoutsQuerySchema)) query: ListWorkoutsQuery,
  ): Promise<WorkoutSessionDto[]> {
    return this.listWorkouts.execute(user.userId, query);
  }

  @Get('personal-records')
  personalRecords(@CurrentUser() user: AuthenticatedUser): Promise<PersonalRecordDto[]> {
    return this.listPersonalRecords.execute(user.userId);
  }

  @Get('exercises/:exerciseId/last-performance')
  lastPerformance(
    @CurrentUser() user: AuthenticatedUser,
    @Param('exerciseId', new ParseUUIDPipe()) exerciseId: string,
  ): Promise<ExerciseLastPerformanceDto | null> {
    return this.getExerciseLastPerformance.execute(user.userId, exerciseId);
  }

  @Get(':id')
  getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<WorkoutSessionDto> {
    return this.getWorkout.execute(user.userId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(UpdateWorkoutSessionSchema)) body: UpdateWorkoutSessionInput,
  ): Promise<WorkoutSessionDto> {
    return this.updateWorkout.execute(user.userId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<void> {
    return this.deleteWorkout.execute(user.userId, id);
  }
}
