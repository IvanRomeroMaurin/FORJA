import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Footprints } from 'lucide-react-native';
import { formatClock, formatPace } from '@/shared/lib/format';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { StatStrip } from '@/shared/ui/StatStrip';
import { StatusText } from '@/shared/ui/StatusText';
import { TextField } from '@/shared/ui/TextField';
import { UI_COLORS } from '@/shared/ui/tokens';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { UnderlineTabs } from '@/shared/ui/UnderlineTabs';
import { DISCIPLINE_LABEL, DISCIPLINE_ORDER, distanceToDisplay } from '../hooks/activity-format';
import { useCardioLiveController } from '../hooks/useCardioLiveController';
import { CardioFinishSheet } from './CardioFinishSheet';

export function CardioLiveScreen() {
  const c = useCardioLiveController();

  if (c.loading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={UI_COLORS.accent} size="large" />
      </View>
    );
  }

  if (!c.session) {
    return (
      <View className="flex-1 bg-canvas">
        <ScreenHeader title="Cardio en vivo" onBack={c.goBack} />
        <UnderlineTabs
          scrollable
          items={DISCIPLINE_ORDER.map((key) => ({ key, label: DISCIPLINE_LABEL[key] }))}
          activeKey={c.discipline}
          onChange={c.setDiscipline}
        />
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 16 }}
          keyboardShouldPersistTaps="handled"
        >
          {c.discipline === 'SPRINT' ? (
            <TextField
              label="Metros por esfuerzo (opcional)"
              value={c.effortMetersInput}
              onChangeText={c.setEffortMetersInput}
              keyboardType="number-pad"
              helperText="Cada bloque de esfuerzo que marques usará esta distancia."
            />
          ) : null}
          <SegmentedControl
            label="Distancia"
            options={[
              { value: 'gps', label: 'GPS' },
              { value: 'manual', label: 'Manual' },
            ]}
            selectedValue={c.useGps ? 'gps' : 'manual'}
            onSelect={(value) => c.setUseGps(value === 'gps')}
          />
          <Text className="text-[13px] text-ink-muted">
            {c.useGps
              ? 'Mide el recorrido con el GPS, también con la pantalla apagada. Vas a ver una notificación fija mientras dure la sesión.'
              : 'Cargás la distancia a mano al finalizar.'}
          </Text>
          <PrimaryButton label="Iniciar" onPress={() => void c.start()} />
        </ScrollView>
      </View>
    );
  }

  const paceUnit = c.distanceUnit === 'mi' ? 'min/mi' : 'min/km';
  const openKind = c.session.openIntervalKind;

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader
        title={DISCIPLINE_LABEL[c.session.discipline]}
        subtitle={c.running ? 'En curso' : 'En pausa'}
        onBack={c.goBack}
        rightAction={
          <Pressable
            onPress={c.openFinish}
            className="min-h-[40px] items-center justify-center rounded-xl bg-accent px-3.5"
            accessibilityRole="button"
          >
            <Text className="text-[14px] font-semibold text-accent-ink">Finalizar</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="items-center py-8">
          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className="text-[56px] font-bold text-ink"
            accessibilityLabel="Tiempo transcurrido"
          >
            {formatClock(c.elapsedSeconds)}
          </Text>
          {!c.running ? <StatusText label="Pausado" tone="pending" /> : null}
          {c.gpsSignal !== null ? (
            <StatusText
              label={c.gpsSignal ? 'GPS activo' : 'GPS sin señal'}
              tone={c.gpsSignal ? 'active' : 'pending'}
            />
          ) : null}
          {c.gpsResult === 'PERMISSION_DENIED' || c.gpsResult === 'UNAVAILABLE' ? (
            <Text className="px-6 pt-2 text-center text-[13px] text-ink-muted">
              {c.gpsResult === 'PERMISSION_DENIED'
                ? 'Sin permiso de ubicación: cargás la distancia a mano al finalizar.'
                : 'GPS no disponible en este dispositivo: cargás la distancia a mano al finalizar.'}
            </Text>
          ) : null}
        </View>

        <StatStrip
          items={[
            {
              label: 'Distancia',
              value:
                c.liveDistanceKm === null
                  ? '—'
                  : String(distanceToDisplay(c.liveDistanceKm, c.distanceUnit)),
              unit: c.distanceUnit,
            },
            { label: 'Ritmo', value: formatPace(c.paceDisplayValue), unit: paceUnit },
            { label: 'Calorías', value: String(c.caloriesKcal), unit: 'kcal' },
          ]}
        />

        {c.showSessionSteps ? (
          <View className="mx-4 mb-3 flex-row items-center justify-between rounded-2xl bg-surface px-4 py-3.5">
            <View className="flex-row items-center gap-2.5">
              <Footprints size={18} color={UI_COLORS.steps} strokeWidth={2} />
              <Text className="text-[14px] font-medium text-ink-muted">Pasos en esta sesión</Text>
            </View>
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-[20px] font-bold text-ink"
            >
              {c.sessionSteps.toLocaleString('es-AR')}
            </Text>
          </View>
        ) : null}

        {openKind ? (
          <View className="flex-row items-center justify-between mx-4 mb-3 rounded-2xl bg-surface px-4 py-3">
            <StatusText
              label={openKind === 'EFFORT' ? 'Esfuerzo' : 'Pausa'}
              tone={openKind === 'EFFORT' ? 'active' : 'neutral'}
            />
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-[17px] font-semibold text-ink"
            >
              {formatClock(c.blockSeconds)}
            </Text>
          </View>
        ) : null}

        <View className="gap-2 px-4 pt-4">
          <PrimaryButton
            label={c.running ? 'Pausar' : 'Reanudar'}
            onPress={c.togglePause}
            variant={c.running ? 'secondary' : 'primary'}
          />
          <PrimaryButton
            label={openKind === 'EFFORT' ? 'Pasar a pausa' : 'Iniciar esfuerzo'}
            onPress={c.toggleInterval}
            variant="secondary"
            disabled={!c.running}
          />
          <PrimaryButton label="Descartar sesión" onPress={c.confirmDiscard} variant="dangerSoft" />
        </View>
      </ScrollView>

      <CardioFinishSheet
        visible={c.finishOpen}
        distanceUnit={c.distanceUnit}
        distance={c.distanceInput}
        rpe={c.rpe}
        notes={c.notes}
        finishing={c.finishing}
        onClose={() => c.setFinishOpen(false)}
        onDistanceChange={c.setDistanceInput}
        onRpeChange={c.setRpe}
        onNotesChange={c.setNotes}
        onConfirm={() => void c.confirmFinish()}
      />
    </View>
  );
}
