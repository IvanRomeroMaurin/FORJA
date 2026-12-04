import { Inject, Injectable } from '@nestjs/common';
import type { MeResponse } from '@forja/domain';
import {
  type IUserProfileReaderContract,
  USER_PROFILE_READER_CONTRACT,
} from '../../../../common/contracts/user-profile-reader.contract';
import { UserNotFoundError } from '../../domain/exceptions/auth.errors';
import { type IUserRepository, USER_REPOSITORY } from '../../domain/ports/user-repository.port';

@Injectable()
export class GetCurrentUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(USER_PROFILE_READER_CONTRACT)
    private readonly profileReader: IUserProfileReaderContract,
  ) {}

  async execute(actorUserId: string): Promise<MeResponse> {
    const user = await this.userRepository.findById(actorUserId);
    if (!user) {
      throw new UserNotFoundError(actorUserId);
    }

    const onboardingCompleted = await this.profileReader.hasCompletedOnboarding(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        onboardingCompleted,
        createdAt: user.createdAt.toISOString(),
      },
    };
  }
}
