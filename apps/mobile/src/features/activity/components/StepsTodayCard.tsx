import { Pressable, Text, View } from 'react-native';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { StatusText } from '@/shared/ui/StatusText';
import { TextField } from '@/shared/ui/TextField';
import { useStepsTodayController } from '../hooks/useStepsTodayController';

export function StepsTodayCard() {
  const steps = useStepsTodayController();

  return (
    <View className="border-b border-line px-4 py-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-[15px] font-semibold text-ink">Pasos de hoy</Text>
        {steps.pendingSync ? <StatusText label="Local" tone="pending" /> : null}
      </View>

      <View className="mt-2 flex-row items-baseline gap-1.5">
        <Text
          style={{ fontVariant: ['tabular-nums'] }}
          className="text-[32px] font-bold text-ink"
          accessibilityLabel={`${steps.steps} pasos`}
        >
          {steps.steps.toLocaleString('es-AR')}
        </Text>
        <Text style={{ fontVariant: ['tabular-nums'] }} className="text-[14px] text-ink-muted">
          / {steps.goal.toLocaleString('es-AR')}
        </Text>
      </View>

      <View className="mt-3 h-1 w-full bg-line">
        <View className="h-1 bg-accent" style={{ width: `${Math.round(steps.progress * 100)}%` }} />
      </View>

      <View className="mt-3 flex-row items-center justify-between">
        <Text style={{ fontVariant: ['tabular-nums'] }} className="text-[13px] text-ink-muted">
          {steps.distanceDisplay.toLocaleString('es-AR', { maximumFractionDigits: 2 })}{' '}
          {steps.distanceUnit} · {steps.caloriesKcal} kcal
        </Text>
        <Pressable
          onPress={steps.openSheet}
          className="min-h-[40px] justify-center rounded-md border border-line-strong px-3.5"
          accessibilityRole="button"
        >
          <Text className="text-[14px] font-semibold text-ink">
            {steps.hasLog ? 'Editar' : 'Cargar pasos'}
          </Text>
        </Pressable>
      </View>

      <BottomSheet visible={steps.sheetOpen} title="Pasos de hoy" onClose={steps.closeSheet}>
        <View className="gap-4">
          <TextField
            label="Total de pasos"
            value={steps.input}
            onChangeText={steps.setInput}
            keyboardType="number-pad"
            error={steps.error}
            helperText="Se estiman distancia y calorías con tu altura y peso."
            autoFocus
          />
          <PrimaryButton label="Guardar" onPress={() => void steps.save()} loading={steps.saving} />
        </View>
      </BottomSheet>
    </View>
  );
}
