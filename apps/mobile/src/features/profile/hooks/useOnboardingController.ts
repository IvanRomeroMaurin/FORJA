import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  type ActivityLevel,
  type BiologicalSex,
  CompleteOnboardingRequestSchema,
  MIN_USER_AGE_YEARS,
  calculateAgeYears,
  generateUuidV7,
} from '@forja/domain';
import { useAuthStore } from '@/features/auth';
import { ApiRequestError } from '@/shared/api/client';
import { profileRemote } from '../data/profile.remote';

export function useOnboardingController() {
  const queryClient = useQueryClient();
  const [birthDate, setBirthDate] = useState('');
  const [biologicalSex, setBiologicalSex] = useState<BiologicalSex>('MASCULINO');
  const [heightCmText, setHeightCmText] = useState('');
  const [weightKgText, setWeightKgText] = useState('');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('MODERADO');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submit = async () => {
    setErrorMessage(null);

    const parsed = CompleteOnboardingRequestSchema.safeParse({
      birthDate: birthDate.trim(),
      biologicalSex,
      heightCm: Number(heightCmText),
      weightKg: Number(weightKgText.replace(',', '.')),
      activityLevel,
      weightLogId: generateUuidV7(),
    });

    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? 'Revisá tus datos biométricos.');
      return;
    }

    try {
      const age = calculateAgeYears(parsed.data.birthDate, new Date());
      if (age < MIN_USER_AGE_YEARS) {
        setErrorMessage(`Debés tener al menos ${MIN_USER_AGE_YEARS} años para usar Forja.`);
        return;
      }
    } catch {
      setErrorMessage('La fecha de nacimiento no puede estar en el futuro.');
      return;
    }

    setSubmitting(true);
    try {
      await profileRemote.completeOnboarding(parsed.data);
      await queryClient.invalidateQueries({ queryKey: ['profile'] });
      useAuthStore.getState().markOnboardingCompleted();
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('No pudimos guardar tu perfil. Verificá tu conexión e intentá de nuevo.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return {
    birthDate,
    biologicalSex,
    heightCmText,
    weightKgText,
    activityLevel,
    submitting,
    errorMessage,
    setBirthDate,
    setBiologicalSex,
    setHeightCmText,
    setWeightKgText,
    setActivityLevel,
    submit,
  };
}
