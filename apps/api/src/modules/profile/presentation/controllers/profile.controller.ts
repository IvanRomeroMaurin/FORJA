import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  type BodyWeightLogResponse,
  BodyWeightLogResponseSchema,
  type BodyWeightLogsListResponse,
  type CompleteOnboardingRequest,
  CompleteOnboardingRequestSchema,
  type CreateBodyWeightLogRequest,
  CreateBodyWeightLogRequestSchema,
  type ProfileOverviewResponse,
  type UpdatePreferencesRequest,
  UpdatePreferencesRequestSchema,
  type UpdateProfileRequest,
  UpdateProfileRequestSchema,
  type UserPreferencesResponse,
  type UserProfileResponse,
} from '@forja/domain';
import { CurrentUser } from '../../../../common/auth/current-user.decorator';
import { type AuthenticatedUser, JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { ZodValidationPipe } from '../../../../common/pipes/zod-validation.pipe';
import { CompleteOnboardingUseCase } from '../../application/use-cases/complete-onboarding.use-case';
import { DeleteBodyWeightLogUseCase } from '../../application/use-cases/delete-body-weight-log.use-case';
import { GetProfileUseCase } from '../../application/use-cases/get-profile.use-case';
import { ListBodyWeightLogsUseCase } from '../../application/use-cases/list-body-weight-logs.use-case';
import { LogBodyWeightUseCase } from '../../application/use-cases/log-body-weight.use-case';
import { UpdatePreferencesUseCase } from '../../application/use-cases/update-preferences.use-case';
import { UpdateProfileUseCase } from '../../application/use-cases/update-profile.use-case';

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(
    private readonly getProfileUseCase: GetProfileUseCase,
    private readonly completeOnboardingUseCase: CompleteOnboardingUseCase,
    private readonly updateProfileUseCase: UpdateProfileUseCase,
    private readonly logBodyWeightUseCase: LogBodyWeightUseCase,
    private readonly listBodyWeightLogsUseCase: ListBodyWeightLogsUseCase,
    private readonly deleteBodyWeightLogUseCase: DeleteBodyWeightLogUseCase,
    private readonly updatePreferencesUseCase: UpdatePreferencesUseCase,
  ) {}

  @Get()
  getOverview(@CurrentUser() user: AuthenticatedUser): Promise<ProfileOverviewResponse> {
    return this.getProfileUseCase.execute(user.userId);
  }

  @Post('onboarding')
  @HttpCode(HttpStatus.CREATED)
  completeOnboarding(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CompleteOnboardingRequestSchema)) body: CompleteOnboardingRequest,
  ): Promise<UserProfileResponse> {
    return this.completeOnboardingUseCase.execute(user.userId, body);
  }

  @Patch()
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(UpdateProfileRequestSchema)) body: UpdateProfileRequest,
  ): Promise<UserProfileResponse> {
    return this.updateProfileUseCase.execute(user.userId, body);
  }

  @Get('weights')
  listBodyWeights(@CurrentUser() user: AuthenticatedUser): Promise<BodyWeightLogsListResponse> {
    return this.listBodyWeightLogsUseCase.execute(user.userId);
  }

  @Post('weights')
  @HttpCode(HttpStatus.CREATED)
  logBodyWeight(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateBodyWeightLogRequestSchema)) body: CreateBodyWeightLogRequest,
  ): Promise<BodyWeightLogResponse> {
    return this.logBodyWeightUseCase.execute(user.userId, body);
  }

  @Delete('weights/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteBodyWeight(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(BodyWeightLogResponseSchema.shape.id)) logId: string,
  ): Promise<void> {
    return this.deleteBodyWeightLogUseCase.execute(user.userId, logId);
  }

  @Patch('preferences')
  updatePreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(UpdatePreferencesRequestSchema)) body: UpdatePreferencesRequest,
  ): Promise<UserPreferencesResponse> {
    return this.updatePreferencesUseCase.execute(user.userId, body);
  }
}
