import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { TextField } from '@/shared/ui/TextField';
import { useAuthController } from '../hooks/useAuthController';

export function AuthScreen() {
  const {
    mode,
    email,
    password,
    submitting,
    errorMessage,
    setEmail,
    setPassword,
    toggleMode,
    submit,
  } = useAuthController();

  const isLogin = mode === 'login';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-slate-950"
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        keyboardShouldPersistTaps="handled"
        className="px-6 py-10"
      >
        <View className="mb-8">
          <Text className="text-4xl font-bold tracking-tight text-white">Forja</Text>
          <Text className="mt-2 text-base text-slate-400">
            {isLogin
              ? 'Iniciá sesión para continuar tu entrenamiento.'
              : 'Creá tu cuenta para registrar entrenamientos y progreso.'}
          </Text>
        </View>

        <View className="gap-4">
          <TextField
            label="Correo electrónico"
            value={email}
            onChangeText={setEmail}
            placeholder="tu@correo.com"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
          />

          <TextField
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            placeholder="Mínimo 8 caracteres"
            secureTextEntry
            autoCapitalize="none"
            textContentType={isLogin ? 'password' : 'newPassword'}
          />

          {errorMessage ? (
            <View className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-3">
              <Text className="text-sm text-rose-200">{errorMessage}</Text>
            </View>
          ) : null}

          <View className="mt-2">
            <PrimaryButton
              label={isLogin ? 'Iniciar sesión' : 'Crear cuenta'}
              onPress={() => void submit()}
              loading={submitting}
            />
          </View>
        </View>

        <Pressable
          onPress={toggleMode}
          className="mt-6 min-h-[48px] items-center justify-center"
          accessibilityRole="button"
        >
          <Text className="text-sm font-medium text-emerald-400">
            {isLogin ? '¿No tenés cuenta? Registrate' : '¿Ya tenés cuenta? Iniciá sesión'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
