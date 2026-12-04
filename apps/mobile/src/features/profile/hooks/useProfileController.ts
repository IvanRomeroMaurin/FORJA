import { useState } from 'react';
import { Alert } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CreateBodyWeightLogRequestSchema,
  DAILY_STEP_GOAL_MAX,
  DAILY_STEP_GOAL_MIN,
  type DistanceUnit,
  WEEKLY_WORKOUT_DAYS_GOAL_MAX,
  WEEKLY_WORKOUT_DAYS_GOAL_MIN,
  type WeightUnit,
  calculateAgeYears,
  calculateBmrKcal,
  calculateDailyExpenditureKcal,
  generateUuidV7,
  kgToLb,
  lbToKg,
} from '@forja/domain';
import { logoutSession, useAuthStore } from '@/features/auth';
import { ApiRequestError } from '@/shared/api/client';
import { profileRemote } from '../data/profile.remote';

export function useProfileController() {
  const queryClient = useQueryClient();
  const userEmail = useAuthStore((state) => state.user?.email ?? '');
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
        error instanceof ApiRequestError ? error.message : 'No se pudo registrar el peso corporal.',
      );
    },
  });

  const deleteWeightMutation = useMutation({
    mutationFn: (logId: string) => profileRemote.deleteBodyWeight(logId),
    onSuccess: async () => {
      setFeedbackError(null);
      await queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (error) => {
      setFeedbackError(
        error instanceof ApiRequestError ? error.message : 'No se pudo eliminar el registro.',
      );
    },
  });

  const updatePreferencesMutation = useMutation({
    mutationFn: (input: {
      weightUnit?: WeightUnit;
      distanceUnit?: DistanceUnit;
      dailyStepGoal?: number;
      weeklyWorkoutDaysGoal?: number;
    }) => profileRemote.updatePreferences(input),
    onSuccess: async () => {
      setFeedbackError(null);
      await queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (error) => {
      setFeedbackError(
        error instanceof ApiRequestError
          ? error.message
          : 'No se pudieron guardar las preferencias.',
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

  const formatWeightValue = (weightKg: number): string =>
    preferences?.weightUnit === 'lb' ? `${kgToLb(weightKg)}` : `${weightKg}`;

  const weightUnitLabel = preferences?.weightUnit ?? 'kg';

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

  const confirmDeleteWeight = (logId: string, label: string) => {
    Alert.alert('Eliminar registro', `¿Eliminar el pesaje de ${label}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => deleteWeightMutation.mutate(logId),
      },
    ]);
  };

  const adjustStepGoal = (delta: number) => {
    if (!preferences) {
      return;
    }
    const next = Math.min(
      DAILY_STEP_GOAL_MAX,
      Math.max(DAILY_STEP_GOAL_MIN, preferences.dailyStepGoal + delta),
    );
    if (next !== preferences.dailyStepGoal) {
      updatePreferencesMutation.mutate({ dailyStepGoal: next });
    }
  };

  const adjustWeeklyDaysGoal = (delta: number) => {
    if (!preferences) {
      return;
    }
    const next = Math.min(
      WEEKLY_WORKOUT_DAYS_GOAL_MAX,
      Math.max(WEEKLY_WORKOUT_DAYS_GOAL_MIN, preferences.weeklyWorkoutDaysGoal + delta),
    );
    if (next !== preferences.weeklyWorkoutDaysGoal) {
      updatePreferencesMutation.mutate({ weeklyWorkoutDaysGoal: next });
    }
  };

  const confirmLogout = () => {
    Alert.alert('Cerrar sesión', 'Se cerrará la sesión en este dispositivo.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: () => void logoutSession() },
    ]);
  };

  return {
    userEmail,
    loading: overviewQuery.isLoading,
    loadError: overviewQuery.isError,
    profile,
    preferences,
    weights: weightsQuery.data?.items ?? [],
    metabolicSummary,
    newWeightText,
    feedbackError,
    savingWeight: logWeightMutation.isPending,
    weightUnitLabel,
    setNewWeightText,
    formatWeightValue,
    submitNewWeight,
    confirmDeleteWeight,
    setWeightUnit: (weightUnit: WeightUnit) => updatePreferencesMutation.mutate({ weightUnit }),
    setDistanceUnit: (distanceUnit: DistanceUnit) =>
      updatePreferencesMutation.mutate({ distanceUnit }),
    adjustStepGoal,
    adjustWeeklyDaysGoal,
    reload: () => void overviewQuery.refetch(),
    confirmLogout,
  };
}
