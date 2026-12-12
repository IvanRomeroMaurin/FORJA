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
import { persistOnboardingCompletedLocally } from '@/features/auth';
import { ApiRequestError } from '@/shared/api/client';
import { profileRemote } from '../data/profile.remote';

function composeIsoBirthDate(dayText: string, monthText: string, yearText: string): string {
  const day = dayText.trim().padStart(2, '0');
  const month = monthText.trim().padStart(2, '0');
  const year = yearText.trim();
  return `${year}-${month}-${day}`;
}

export function useOnboardingController() {
  const queryClient = useQueryClient();
  const [birthDay, setBirthDay] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [biologicalSex, setBiologicalSex] = useState<BiologicalSex>('MASCULINO');
  const [heightCmText, setHeightCmText] = useState('');
  const [weightKgText, setWeightKgText] = useState('');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('MODERADO');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submit = async () => {
    setErrorMessage(null);
    const birthDate = composeIsoBirthDate(birthDay, birthMonth, birthYear);

    const parsed = CompleteOnboardingRequestSchema.safeParse({
      birthDate,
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
      await persistOnboardingCompletedLocally();
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('No se pudo guardar el perfil. Verificá tu conexión.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return {
    birthDay,
    birthMonth,
    birthYear,
    biologicalSex,
    heightCmText,
    weightKgText,
    activityLevel,
    submitting,
    errorMessage,
    setBirthDay,
    setBirthMonth,
    setBirthYear,
    setBiologicalSex,
    setHeightCmText,
    setWeightKgText,
    setActivityLevel,
    submit,
  };
}
