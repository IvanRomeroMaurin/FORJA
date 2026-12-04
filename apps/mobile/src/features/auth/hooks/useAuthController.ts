import { useState } from 'react';
import { LoginRequestSchema, RegisterRequestSchema } from '@forja/domain';
import { ApiRequestError } from '@/shared/api/client';
import { loginWithCredentials, registerWithCredentials } from '../data/auth.session';

export type AuthMode = 'login' | 'register';

export function useAuthController() {
  const [mode, setModeState] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const setMode = (nextMode: AuthMode) => {
    setModeState(nextMode);
    setErrorMessage(null);
  };

  const submit = async () => {
    setErrorMessage(null);
    const schema = mode === 'login' ? LoginRequestSchema : RegisterRequestSchema;
    const parsed = schema.safeParse({ email, password });

    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? 'Revisá los datos ingresados.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithCredentials(parsed.data);
      } else {
        await registerWithCredentials(parsed.data);
      }
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('No se pudo conectar con el servidor. Verificá tu conexión.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return {
    mode,
    email,
    password,
    submitting,
    errorMessage,
    setMode,
    setEmail,
    setPassword,
    submit,
  };
}
