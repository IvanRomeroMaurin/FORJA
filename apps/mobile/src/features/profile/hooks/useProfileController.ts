import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CreateBodyWeightLogRequestSchema,
  type DistanceUnit,
  type WeightUnit,
  calculateAgeYears,
  calculateBmrKcal,
  calculateDailyExpenditureKcal,
  generateUuidV7,
  kgToLb,
  lbToKg,
} from '@forja/domain';
import { logoutSession } from '@/features/auth';
import { ApiRequestError } from '@/shared/api/client';
import { profileRemote } from '../data/profile.remote';

export function useProfileController() {
  const queryClient = useQueryClient();
  const [newWeightText, setNewWeightText] = useState('');
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['profile', 'overview'],
    queryFn: () => profileRemote.getOverview(),
  });

  const weightsQuery = useQuery({
    queryKey: ['profile', 'weights'],
    queryFn: () => profileRemote.listBodyWeights(),
  });

  const logWeightMutation = useMutation({
    mutationFn: async (weightKg: number) =>
      profileRemote.logBodyWeight({
        id: generateUuidV7(),
        weightKg,
      }),
    onSuccess: async () => {
      setNewWeightText('');
      setFeedbackError(null);
      await queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (error) => {
      setFeedbackError(
        error instanceof ApiRequestError ? error.message : 'No pudimos registrar el peso corporal.',
      );
    },
  });

  const updatePreferencesMutation = useMutation({
    mutationFn: (input: { weightUnit?: WeightUnit; distanceUnit?: DistanceUnit }) =>
      profileRemote.updatePreferences(input),
    onSuccess: async () => {
      setFeedbackError(null);
      await queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (error) => {
      setFeedbackError(
        error instanceof ApiRequestError ? error.message : 'No pudimos guardar las preferencias.',
      );
    },
  });

  const overview = overviewQuery.data;
  const profile = overview?.profile ?? null;
  const preferences = overview?.preferences ?? null;

  const metabolicSummary =
    profile && profile.currentWeightKg !== null
      ? (() => {
          const ageYears = calculateAgeYears(profile.birthDate, new Date());
          const bmrKcal = calculateBmrKcal({
            weightKg: profile.currentWeightKg,
            heightCm: profile.heightCm,
            ageYears,
            biologicalSex: profile.biologicalSex,
          });
          const tdeeKcal = calculateDailyExpenditureKcal({
            weightKg: profile.currentWeightKg,
            heightCm: profile.heightCm,
            ageYears,
            biologicalSex: profile.biologicalSex,
            activityLevel: profile.activityLevel,
          });
          return { ageYears, bmrKcal, tdeeKcal };
        })()
      : null;

  const displayWeight = (weightKg: number): string => {
    if (preferences?.weightUnit === 'lb') {
      return `${kgToLb(weightKg)} lb`;
    }
    return `${weightKg} kg`;
  };

  const submitNewWeight = () => {
    setFeedbackError(null);
    const rawValue = Number(newWeightText.replace(',', '.'));
    const weightKg = preferences?.weightUnit === 'lb' ? lbToKg(rawValue) : rawValue;

    const parsed = CreateBodyWeightLogRequestSchema.safeParse({ weightKg });
    if (!parsed.success) {
      setFeedbackError(parsed.error.issues[0]?.message ?? 'Ingresá un peso válido.');
      return;
    }

    logWeightMutation.mutate(parsed.data.weightKg);
  };

  const setWeightUnit = (weightUnit: WeightUnit) => {
    updatePreferencesMutation.mutate({ weightUnit });
  };

  const setDistanceUnit = (distanceUnit: DistanceUnit) => {
    updatePreferencesMutation.mutate({ distanceUnit });
  };

  return {
    loading: overviewQuery.isLoading,
    loadError: overviewQuery.isError,
    profile,
    preferences,
    weights: weightsQuery.data?.items ?? [],
    metabolicSummary,
    newWeightText,
    feedbackError,
    savingWeight: logWeightMutation.isPending,
    setNewWeightText,
    displayWeight,
    submitNewWeight,
    setWeightUnit,
    setDistanceUnit,
    reload: () => void overviewQuery.refetch(),
    logout: () => void logoutSession(),
  };
}
