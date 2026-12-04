import { Pressable, Text, View } from 'react-native';
import { Footprints } from 'lucide-react-native';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { Card } from '@/shared/ui/Card';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ProgressRing } from '@/shared/ui/ProgressRing';
import { StatusText } from '@/shared/ui/StatusText';
import { TextField } from '@/shared/ui/TextField';
import { UI_COLORS } from '@/shared/ui/tokens';
import { useStepsTodayController } from '../hooks/useStepsTodayController';

export function StepsTodayCard() {
  const steps = useStepsTodayController();

  return (
    <View className="pt-2">
      <Card>
        <Pressable
          onPress={steps.openSheet}
          className="flex-row items-center gap-5 active:opacity-80"
          accessibilityRole="button"
          accessibilityLabel="Pasos de hoy, tocá para editar"
        >
          <ProgressRing progress={steps.progress} size={124} strokeWidth={12}>
            <Footprints size={22} color={UI_COLORS.accent} strokeWidth={2} />
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-[13px] font-semibold text-ink-muted"
            >
              {Math.round(steps.progress * 100)}%
            </Text>
          </ProgressRing>
          <View className="flex-1">
            <View className="flex-row items-center justify-between">
              <Text className="text-[13px] text-ink-muted">Pasos de hoy</Text>
              {steps.pendingSync ? <StatusText label="Local" tone="pending" /> : null}
            </View>
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-[34px] font-bold text-ink"
              accessibilityLabel={`${steps.steps} pasos`}
            >
              {steps.steps.toLocaleString('es-AR')}
            </Text>
            <Text style={{ fontVariant: ['tabular-nums'] }} className="text-[13px] text-ink-muted">
              de {steps.goal.toLocaleString('es-AR')} ·{' '}
              {steps.distanceDisplay.toLocaleString('es-AR', { maximumFractionDigits: 1 })}{' '}
              {steps.distanceUnit} · {steps.caloriesKcal} kcal
            </Text>
            {!steps.hasLog && steps.sensorStatus !== 'NEEDS_PERMISSION' ? (
              <Text className="mt-1 text-[13px] font-semibold text-accent">
                {steps.sensorStatus === 'READY' ? 'Contador automático activo' : 'Tocá para cargar'}
              </Text>
            ) : null}
          </View>
        </Pressable>

        {steps.sensorStatus === 'NEEDS_PERMISSION' ? (
          <View className="mt-4 gap-2 border-t border-line pt-3">
            <PrimaryButton
              label="Activar contador automático"
              onPress={() => void steps.enableStepCounter()}
              loading={steps.enabling}
              variant="secondary"
              size="sm"
            />
            {steps.sensorError ? (
              <Text className="text-[12px] text-ink-muted">{steps.sensorError}</Text>
            ) : null}
          </View>
        ) : null}
      </Card>

      <BottomSheet visible={steps.sheetOpen} title="Pasos de hoy" onClose={steps.closeSheet}>
        <View className="gap-4">
          <TextField
            label="Total de pasos"
            value={steps.input}
            onChangeText={steps.setInput}
            keyboardType="number-pad"
            error={steps.error}
            helperText={
              steps.sensorStatus === 'READY'
                ? 'Contador automático activo (sincroniza últimos 7 días). Podés ajustar el total manualmente.'
                : 'Se estiman distancia y calorías con tu altura y peso.'
            }
            autoFocus
          />
          <PrimaryButton label="Guardar" onPress={() => void steps.save()} loading={steps.saving} />
        </View>
      </BottomSheet>
    </View>
  );
}
