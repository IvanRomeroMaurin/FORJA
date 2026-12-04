import {
  type BodyWeightLogResponse,
  BodyWeightLogResponseSchema,
  type BodyWeightLogsListResponse,
  BodyWeightLogsListResponseSchema,
  type CompleteOnboardingRequest,
  type CreateBodyWeightLogRequest,
  type ProfileOverviewResponse,
  ProfileOverviewResponseSchema,
  type UpdatePreferencesRequest,
  type UpdateProfileRequest,
  type UserPreferencesResponse,
  UserPreferencesResponseSchema,
  type UserProfileResponse,
  UserProfileResponseSchema,
} from '@forja/domain';
import { apiClient } from '@/shared/api/authenticated-client';

export const profileRemote = {
  getOverview(): Promise<ProfileOverviewResponse> {
    return apiClient.request('/profile', ProfileOverviewResponseSchema, { method: 'GET' });
  },

  completeOnboarding(input: CompleteOnboardingRequest): Promise<UserProfileResponse> {
    return apiClient.request('/profile/onboarding', UserProfileResponseSchema, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateProfile(input: UpdateProfileRequest): Promise<UserProfileResponse> {
    return apiClient.request('/profile', UserProfileResponseSchema, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  listBodyWeights(): Promise<BodyWeightLogsListResponse> {
    return apiClient.request('/profile/weights', BodyWeightLogsListResponseSchema, {
      method: 'GET',
    });
  },

  logBodyWeight(input: CreateBodyWeightLogRequest): Promise<BodyWeightLogResponse> {
    return apiClient.request('/profile/weights', BodyWeightLogResponseSchema, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  deleteBodyWeight(logId: string): Promise<void> {
    return apiClient.requestVoid(`/profile/weights/${logId}`, { method: 'DELETE' });
  },

  updatePreferences(input: UpdatePreferencesRequest): Promise<UserPreferencesResponse> {
    return apiClient.request('/profile/preferences', UserPreferencesResponseSchema, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
};
