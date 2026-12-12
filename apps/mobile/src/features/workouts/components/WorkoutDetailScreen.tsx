import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Award, Pencil, Share2 } from 'lucide-react-native';
import { type SetType, kgToLb } from '@forja/domain';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { type ShareSummaryStat } from '@/shared/ui/ShareSummaryCard';
import { ShareSummaryModal } from '@/shared/ui/ShareSummaryModal';
import { StatStrip } from '@/shared/ui/StatStrip';
import { StatusText } from '@/shared/ui/StatusText';
import { TextField } from '@/shared/ui/TextField';
import { UI_COLORS } from '@/shared/ui/tokens';
import { useWorkoutDetailController } from '../hooks/useWorkoutDetailController';
import { WorkoutTimingFields } from './WorkoutTimingFields';

const SET_TYPE_LABEL: Record<SetType, string> = {
  EFECTIVA: 'Efectiva',
  CALENTAMIENTO: 'Calentamiento',
  FALLO: 'Fallo',
  DROPSET: 'Drop set',
};

const RPE_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

interface WorkoutDetailScreenProps {
  sessionId: string;
  newPrsCount?: number;
}

export function WorkoutDetailScreen({ sessionId, newPrsCount = 0 }: WorkoutDetailScreenProps) {
  const [shareOpen, setShareOpen] = useState(false);
  const {
    loading,
    session,
    draft,
    draftDateKey,
    draftDurationText,
    timingError,
    previewCaloriesKcal,
    editing,
    saving,
    weightUnit,
    exerciseById,
    sessionPrs,
    goBack,
    startEditing,
    cancelEditing,
    updateDraftTitle,
    updateDraftDate,
    updateDraftDuration,
    updateDraftNotes,
    updateDraftRpe,
    updateDraftSetField,
    cycleDraftSetType,
    saveEdits,
    confirmDelete,
    formatWeight,
  } = useWorkoutDetailController(sessionId);

  if (loading) {
    return (
      <View className="flex-1 bg-canvas">
        <ScreenHeader title="Sesión" onBack={goBack} />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={UI_COLORS.accent} size="large" />
        </View>
      </View>
    );
  }

  if (!session) {
    return (
      <View className="flex-1 bg-canvas">
        <ScreenHeader title="Sesión" onBack={goBack} />
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-[15px] text-ink-muted">No se encontró la sesión.</Text>
        </View>
      </View>
    );
  }

  const activeData = editing && draft ? draft : session;
  const dateLabel = activeData.finishedAt
    ? new Date(activeData.finishedAt).toLocaleDateString('es-AR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'En curso';

  const volumeDisplay =
    weightUnit === 'lb'
      ? Math.round(kgToLb(session.totalEffectiveVolumeKg)).toLocaleString('es-AR')
      : Math.round(session.totalEffectiveVolumeKg).toLocaleString('es-AR');

  const completedSetsCount = session.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((set) => set.completed).length,
    0,
  );
  const shareStats: ShareSummaryStat[] = [
    { label: 'Volumen', value: volumeDisplay, unit: weightUnit },
    { label: 'Duración', value: String(session.durationMinutes), unit: 'min' },
    { label: 'Series', value: String(completedSetsCount) },
    { label: 'Calorías', value: String(session.estimatedCaloriesKcal), unit: 'kcal' },
  ];
  const shareHighlights = session.exercises
    .map((ex) => exerciseById.get(ex.exerciseId)?.name)
    .filter((name): name is string => Boolean(name));
  const sharePrBanner =
    sessionPrs.length > 0
      ? sessionPrs.length === 1
        ? '1 récord personal'
        : `${sessionPrs.length} récords personales`
      : null;

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader
        title={editing ? 'Editar sesión' : session.title}
        subtitle={dateLabel}
        onBack={editing ? cancelEditing : goBack}
        rightAction={
          editing ? (
            <Pressable
              onPress={() => void saveEdits()}
              disabled={saving}
              className="min-h-[40px] items-center justify-center rounded-xl bg-accent px-3.5"
            >
              <Text className="text-[14px] font-semibold text-accent-ink">
                {saving ? 'Guardando...' : 'Guardar'}
              </Text>
            </Pressable>
          ) : (
            <View className="flex-row items-center gap-1">
              <Pressable
                accessibilityLabel="Compartir resumen"
                onPress={() => setShareOpen(true)}
                className="min-h-[44px] min-w-[40px] items-center justify-center rounded-xl active:opacity-70"
              >
                <Share2 size={19} color={UI_COLORS.ink} strokeWidth={1.85} />
              </Pressable>
              <Pressable
                onPress={startEditing}
                className="min-h-[44px] flex-row items-center gap-1.5 px-2"
              >
                <Pencil size={16} color={UI_COLORS.ink} strokeWidth={1.75} />
                <Text className="text-[14px] font-medium text-ink">Editar</Text>
              </Pressable>
            </View>
          )
        }
      />

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {!editing ? (
          <>
            <StatStrip
              items={[
                { label: 'Duración', value: String(session.durationMinutes), unit: 'min' },
                { label: 'Volumen', value: volumeDisplay, unit: weightUnit },
                { label: 'Calorías', value: String(session.estimatedCaloriesKcal), unit: 'kcal' },
              ]}
            />

            <View className="flex-row items-center justify-between mx-4 mb-3 rounded-2xl bg-surface px-4 py-3">
              <Text className="text-[13px] text-ink-muted">
                {session.rpe ? `RPE ${session.rpe}/10` : 'Sin RPE registrado'}
              </Text>
              <StatusText
                label={session.syncStatus === 'SYNCED' ? 'Sincronizado' : 'Pendiente de sync'}
                tone={session.syncStatus === 'SYNCED' ? 'active' : 'pending'}
              />
            </View>

            {sessionPrs.length > 0 || newPrsCount > 0 ? (
              <View className="gap-2 mx-4 mb-3 rounded-2xl bg-surface px-4 py-3.5">
                <View className="flex-row items-center gap-2">
                  <Award size={16} color={UI_COLORS.accent} strokeWidth={1.75} />
                  <Text className="text-[14px] font-semibold text-accent">
                    {sessionPrs.length === 1
                      ? '1 récord personal vigente en esta sesión'
                      : `${sessionPrs.length} récords personales vigentes en esta sesión`}
                  </Text>
                </View>
                {sessionPrs.map((pr) => {
                  const exName = exerciseById.get(pr.exerciseId)?.name ?? 'Ejercicio';
                  const displayVal =
                    weightUnit === 'lb' ? kgToLb(pr.value) : Math.round(pr.value * 100) / 100;
                  const label = pr.recordType === 'MAX_WEIGHT' ? 'Peso máximo' : '1RM estimado';
                  return (
                    <Text
                      key={pr.id}
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="text-[13px] text-ink"
                    >
                      {exName} · {label}: {displayVal} {weightUnit}
                    </Text>
                  );
                })}
              </View>
            ) : null}

            {session.notes ? (
              <View className="mx-4 mb-3 rounded-2xl bg-surface px-4 py-3">
                <Text className="text-[13px] font-medium text-ink-muted">Notas</Text>
                <Text className="mt-1 text-[14px] text-ink">{session.notes}</Text>
              </View>
            ) : null}
          </>
        ) : (
          <View className="gap-4 mx-4 mb-3 rounded-2xl bg-surface px-4 py-4">
            <TextField label="Título" value={activeData.title} onChangeText={updateDraftTitle} />
            <WorkoutTimingFields
              dateKey={draftDateKey}
              durationMinutesText={draftDurationText}
              error={timingError}
              onChangeDate={updateDraftDate}
              onChangeDuration={updateDraftDuration}
            />
            {previewCaloriesKcal !== null ? (
              <View className="flex-row items-center justify-between rounded-xl bg-canvas px-3.5 py-2.5">
                <Text className="text-[13px] text-ink-muted">Calorías estimadas</Text>
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="text-[14px] font-bold text-accent"
                >
                  {previewCaloriesKcal.toLocaleString('es-AR')} kcal
                </Text>
              </View>
            ) : null}
            <View className="gap-2">
              <Text className="text-[13px] font-medium text-ink-muted">RPE</Text>
              <View className="flex-row flex-wrap gap-1.5">
                {RPE_VALUES.map((val) => {
                  const selected = activeData.rpe === val;
                  return (
                    <Pressable
                      key={val}
                      onPress={() => updateDraftRpe(selected ? null : val)}
                      className={`h-9 w-9 items-center justify-center rounded-lg border ${
                        selected ? 'border-accent bg-accent' : 'border-line bg-surface'
                      }`}
                    >
                      <Text
                        style={{ fontVariant: ['tabular-nums'] }}
                        className={`text-[13px] font-semibold ${
                          selected ? 'text-accent-ink' : 'text-ink'
                        }`}
                      >
                        {val}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <TextField
              label="Notas"
              value={activeData.notes ?? ''}
              onChangeText={updateDraftNotes}
              multiline
            />
          </View>
        )}

        {activeData.exercises.map((ex, exIdx) => {
          const exInfo = exerciseById.get(ex.exerciseId);
          return (
            <View key={ex.id} className="mx-4 mb-3 rounded-2xl bg-surface px-4 py-4">
              <Text className="text-[15px] font-semibold text-ink">
                {exInfo?.name ?? 'Ejercicio'}
              </Text>
              <View className="mt-2.5 gap-2">
                {ex.sets.map((set, setIdx) => {
                  if (!editing) {
                    return (
                      <View key={set.id} className="flex-row items-center justify-between py-1">
                        <View className="flex-row items-center gap-2">
                          <Text
                            style={{ fontVariant: ['tabular-nums'] }}
                            className="w-6 text-[13px] text-ink-muted"
                          >
                            #{set.setNumber}
                          </Text>
                          <Text className="text-[13px] text-ink-muted">
                            {SET_TYPE_LABEL[set.setType]}
                          </Text>
                        </View>
                        <Text
                          style={{ fontVariant: ['tabular-nums'] }}
                          className={`text-[14px] font-medium ${
                            set.completed ? 'text-ink' : 'text-ink-subtle'
                          }`}
                        >
                          {formatWeight(set.weightKg)} {weightUnit} × {set.reps}
                          {set.completed ? '' : ' (sin completar)'}
                        </Text>
                      </View>
                    );
                  }

                  return (
                    <View key={set.id} className="flex-row items-center gap-2">
                      <Pressable
                        onPress={() => cycleDraftSetType(exIdx, setIdx)}
                        className="min-h-[40px] w-24 justify-center rounded-lg border border-line bg-surface px-2"
                      >
                        <Text className="text-[12px] text-ink" numberOfLines={1}>
                          #{set.setNumber} {SET_TYPE_LABEL[set.setType]}
                        </Text>
                      </Pressable>
                      <TextInput
                        value={formatWeight(set.weightKg)}
                        onChangeText={(val) => updateDraftSetField(exIdx, setIdx, 'weight', val)}
                        keyboardType="decimal-pad"
                        style={{ fontVariant: ['tabular-nums'] }}
                        className="min-h-[40px] flex-1 rounded-lg border border-line bg-surface px-2 text-center text-[14px] text-ink"
                      />
                      <TextInput
                        value={String(set.reps)}
                        onChangeText={(val) => updateDraftSetField(exIdx, setIdx, 'reps', val)}
                        keyboardType="number-pad"
                        style={{ fontVariant: ['tabular-nums'] }}
                        className="min-h-[40px] w-16 rounded-lg border border-line bg-surface px-2 text-center text-[14px] text-ink"
                      />
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}

        {!editing ? (
          <View className="gap-2 px-4 pt-5">
            <PrimaryButton label="Compartir resumen" onPress={() => setShareOpen(true)} />
            <PrimaryButton label="Eliminar sesión" onPress={confirmDelete} variant="dangerSoft" />
          </View>
        ) : null}
      </ScrollView>

      <ShareSummaryModal
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        kind="gym"
        badgeLabel="GYM"
        title={session.title}
        dateLabel={dateLabel}
        stats={shareStats}
        highlights={shareHighlights}
        prBanner={sharePrBanner}
      />
    </View>
  );
}
