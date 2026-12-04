import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { TextField } from '@/shared/ui/TextField';
import { type UnderlineTabItem, UnderlineTabs } from '@/shared/ui/UnderlineTabs';
import { type AuthMode, useAuthController } from '../hooks/useAuthController';

const AUTH_TABS: readonly UnderlineTabItem<AuthMode>[] = [
  { key: 'login', label: 'Iniciar sesión' },
  { key: 'register', label: 'Crear cuenta' },
];

export function AuthScreen() {
  const insets = useSafeAreaInsets();
  const {
    mode,
    email,
    password,
    submitting,
    errorMessage,
    setMode,
    setEmail,
    setPassword,
    submit,
  } = useAuthController();

  const isLogin = mode === 'login';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-canvas"
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: Math.max(insets.top, 24) + 32,
          paddingBottom: Math.max(insets.bottom, 24),
        }}
      >
        <View className="px-5 pb-6">
          <View className="mb-3 h-[3px] w-7 bg-accent" />
          <Text className="text-[32px] font-bold tracking-tight text-ink">Forja</Text>
          <Text className="mt-1.5 text-[15px] text-ink-muted">
            Seguimiento diario de musculación, cardio y pasos, incluso sin conexión.
          </Text>
        </View>

        <UnderlineTabs items={AUTH_TABS} activeKey={mode} onChange={setMode} />

        <View className="gap-5 px-5 pt-6">
          <TextField
            label="Correo electrónico"
            value={email}
            onChangeText={setEmail}
            placeholder="nombre@correo.com"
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
            helperText={isLogin ? undefined : 'Entre 8 y 128 caracteres.'}
            secureTextEntry
            autoCapitalize="none"
            textContentType={isLogin ? 'password' : 'newPassword'}
          />

          {errorMessage ? <Text className="text-[13px] text-[#F87171]">{errorMessage}</Text> : null}

          <View className="pt-2">
            <PrimaryButton
              label={isLogin ? 'Entrar' : 'Crear cuenta'}
              onPress={() => void submit()}
              loading={submitting}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
