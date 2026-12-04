import { ScrollView, Text, View } from 'react-native';
import { ListRow } from '@/shared/ui/ListRow';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { StatStrip } from '@/shared/ui/StatStrip';
import { StatusText } from '@/shared/ui/StatusText';
import { useHomeController } from '../hooks/useHomeController';

export function HomeScreen() {
  const {
    todayLabel,
    currentWeightDisplay,
    weightUnit,
    dailyStepGoal,
    weeklyWorkoutDaysGoal,
    activeRoutine,
    openRoutineDetail,
    openRoutinesTab,
    openExercisesTab,
    openProfileTab,
  } = useHomeController();

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader title="Hoy" subtitle={todayLabel} />

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <StatStrip
          items={[
            { label: 'Peso actual', value: currentWeightDisplay, unit: weightUnit },
            { label: 'Meta pasos', value: dailyStepGoal.toLocaleString('es-AR') },
            { label: 'Objetivo', value: String(weeklyWorkoutDaysGoal), unit: 'días/sem' },
          ]}
        />

        <View className="border-b border-line pt-5 pb-2">
          <View className="flex-row items-center justify-between px-4 pb-2">
            <Text className="text-[15px] font-semibold text-ink">Rutina activa</Text>
            {activeRoutine ? <StatusText label="Activa" tone="active" /> : null}
          </View>

          {activeRoutine ? (
            <>
              <ListRow
                title={activeRoutine.name}
                subtitle={`${activeRoutine.days.length} días configurados`}
                showChevron
                onPress={() => openRoutineDetail(activeRoutine.id)}
              />
              {activeRoutine.days.map((day) => (
                <ListRow
                  key={day.id}
                  title={day.name}
                  subtitle={`${day.exercises.length} ejercicios`}
                  showChevron
                  onPress={() => openRoutineDetail(activeRoutine.id)}
                />
              ))}
            </>
          ) : (
            <View className="gap-3 px-4 pt-1 pb-4">
              <Text className="text-[14px] text-ink-muted">
                Elegí una plantilla o creá tu rutina para tener los días listos acá.
              </Text>
              <PrimaryButton label="Elegir rutina" onPress={openRoutinesTab} />
            </View>
          )}
        </View>

        <View className="pt-4">
          <Text className="px-4 pb-1 text-[13px] font-medium text-ink-muted">Accesos rápidos</Text>
          <ListRow
            title="Biblioteca de ejercicios"
            subtitle="Catálogo offline y ejercicios propios"
            showChevron
            onPress={openExercisesTab}
          />
          <ListRow
            title="Registrar peso corporal"
            subtitle="Actualizar historial y preferencias"
            showChevron
            onPress={openProfileTab}
          />
        </View>
      </ScrollView>
    </View>
  );
}
