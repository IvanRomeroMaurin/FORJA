import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Share2 } from 'lucide-react-native';
import { projectRouteToViewport } from '@forja/domain';
import { formatClock, formatPace } from '@/shared/lib/format';
import { ListRow } from '@/shared/ui/ListRow';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { type ShareSummaryStat } from '@/shared/ui/ShareSummaryCard';
import { ShareSummaryModal } from '@/shared/ui/ShareSummaryModal';
import { StatStrip } from '@/shared/ui/StatStrip';
import { StatusText } from '@/shared/ui/StatusText';
import { UI_COLORS } from '@/shared/ui/tokens';
import {
  DISCIPLINE_LABEL,
  distanceToDisplay,
  paceForUnit,
  speedForUnit,
} from '../hooks/activity-format';
import { useCardioDetailController } from '../hooks/useCardioDetailController';
import { CardioFields } from './CardioFields';
import { CardioRouteMap } from './CardioRouteMap';
import { CardioSplitsCard } from './CardioSplitsCard';

export function CardioDetailScreen({ sessionId }: { sessionId: string }) {
  const c = useCardioDetailController(sessionId);
  const [shareOpen, setShareOpen] = useState(false);

  const shareRouteVisual = useMemo(() => {
    const projected = projectRouteToViewport(c.routePoints, [], 220, 150, 14);
    return projected ? { ...projected, width: 220, height: 150 } : null;
  }, [c.routePoints]);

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
        <ScreenHeader title="Cardio" onBack={c.goBack} />
        <Text className="px-4 pt-6 text-[14px] text-ink-muted">No encontramos esta sesión.</Text>
      </View>
    );
  }

  const { session } = c;
  const pace = formatPace(paceForUnit(c.metrics?.paceMinPerKm ?? null, c.distanceUnit));
  const speed = speedForUnit(c.metrics?.speedKmh ?? null, c.distanceUnit);
  const distance = distanceToDisplay(session.distanceKm, c.distanceUnit);
  const dateLabel = new Date(session.startedAt).toLocaleString('es-AR', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
  const shareStats: ShareSummaryStat[] =
    distance !== null
      ? [
          { label: 'Distancia', value: String(distance), unit: c.distanceUnit },
          { label: 'Tiempo', value: formatClock(session.durationSeconds) },
          {
            label: 'Ritmo',
            value: pace,
            unit: c.distanceUnit === 'mi' ? 'min/mi' : 'min/km',
          },
          { label: 'Calorías', value: String(session.estimatedCaloriesKcal), unit: 'kcal' },
        ]
      : [
          { label: 'Tiempo', value: formatClock(session.durationSeconds) },
          { label: 'Calorías', value: String(session.estimatedCaloriesKcal), unit: 'kcal' },
          { label: 'RPE', value: session.rpe === null ? '—' : `${session.rpe}/10` },
        ];
  const shareHighlights: string[] = [];
  if (session.intervals.length > 0) {
    shareHighlights.push(`${session.intervals.length} intervalos`);
  }
  if (speed !== null) {
    shareHighlights.push(`${speed.toFixed(1)} ${c.distanceUnit === 'mi' ? 'mi/h' : 'km/h'}`);
  }

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader
        title={DISCIPLINE_LABEL[session.discipline]}
        subtitle={dateLabel}
        onBack={c.goBack}
        rightAction={
          !c.editing ? (
            <Pressable
              accessibilityLabel="Compartir resumen"
              onPress={() => setShareOpen(true)}
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-xl active:opacity-70"
            >
              <Share2 size={20} color={UI_COLORS.ink} strokeWidth={1.85} />
            </Pressable>
          ) : undefined
        }
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 32 }}>
        {c.editing ? (
          <CardioFields
            values={c.values}
            error={c.error}
            distanceUnit={c.distanceUnit}
            saving={c.saving}
            saveLabel="Guardar cambios"
            onChange={c.setField}
            onSave={() => void c.saveEdit()}
            onCancel={c.cancelEditing}
          />
        ) : (
          <>
            <CardioRouteMap points={c.routePoints} splits={c.splits} />
            <StatStrip
              items={[
                { label: 'Duración', value: formatClock(session.durationSeconds) },
                {
                  label: 'Distancia',
                  value: distance === null ? '—' : String(distance),
                  unit: c.distanceUnit,
                },
                { label: 'Calorías', value: String(session.estimatedCaloriesKcal), unit: 'kcal' },
              ]}
            />
            <StatStrip
              items={[
                {
                  label: 'Ritmo',
                  value: pace,
                  unit: c.distanceUnit === 'mi' ? 'min/mi' : 'min/km',
                },
                {
                  label: 'Velocidad',
                  value: speed === null ? '—' : speed.toFixed(1),
                  unit: c.distanceUnit === 'mi' ? 'mi/h' : 'km/h',
                },
                { label: 'RPE', value: session.rpe === null ? '—' : String(session.rpe) },
              ]}
            />
            <CardioSplitsCard splits={c.splits} distanceUnit={c.distanceUnit} />
            {session.syncStatus === 'PENDING' ? (
              <View className="mx-4 mb-3 rounded-2xl bg-surface px-4 py-3">
                <StatusText label="Pendiente de sincronizar" tone="pending" />
              </View>
            ) : null}
            {session.notes ? (
              <Text className="mx-4 mb-3 rounded-2xl bg-surface px-4 py-3 text-[14px] text-ink-muted">
                {session.notes}
              </Text>
            ) : null}
            {session.intervals.length > 0 ? (
              <View className="border-b border-line pt-4 pb-2">
                <Text className="px-4 pb-1 text-[15px] font-semibold text-ink">Intervalos</Text>
                {session.intervals.map((interval, index) => (
                  <ListRow
                    key={interval.id}
                    title={`${index + 1}. ${interval.kind === 'EFFORT' ? 'Esfuerzo' : 'Pausa'}`}
                    subtitle={interval.distanceMeters ? `${interval.distanceMeters} m` : undefined}
                    rightText={formatClock(interval.durationSeconds)}
                  />
                ))}
              </View>
            ) : null}
            <View className="gap-2 px-4 pt-4">
              <PrimaryButton label="Compartir resumen" onPress={() => setShareOpen(true)} />
              <PrimaryButton label="Editar" onPress={c.startEditing} variant="secondary" />
              <PrimaryButton
                label="Eliminar sesión"
                onPress={c.confirmDelete}
                variant="dangerSoft"
              />
            </View>
          </>
        )}
      </ScrollView>

      <ShareSummaryModal
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        kind="cardio"
        badgeLabel="CARDIO"
        title={DISCIPLINE_LABEL[session.discipline]}
        dateLabel={dateLabel}
        stats={shareStats}
        highlights={shareHighlights}
        routeVisual={shareRouteVisual}
      />
    </View>
  );
}
