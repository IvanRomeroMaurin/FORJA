import { View } from 'react-native';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { StatusText } from '@/shared/ui/StatusText';
import { TextField } from '@/shared/ui/TextField';
import { UnderlineTabs } from '@/shared/ui/UnderlineTabs';
import { DISCIPLINE_LABEL, DISCIPLINE_ORDER, type DistanceUnit } from '../hooks/activity-format';
import type { CardioEditorValues } from '../hooks/useCardioEditor';
import { RpePicker } from './RpePicker';

interface CardioFieldsProps {
  values: CardioEditorValues;
  error: string | null;
  distanceUnit: DistanceUnit;
  saving: boolean;
  saveLabel: string;
  onChange: <K extends keyof CardioEditorValues>(key: K, value: CardioEditorValues[K]) => void;
  onSave: () => void;
  onCancel?: () => void;
}

/** Campos compartidos por la carga manual y la edición de una sesión de cardio. */
export function CardioFields({
  values,
  error,
  distanceUnit,
  saving,
  saveLabel,
  onChange,
  onSave,
  onCancel,
}: CardioFieldsProps) {
  return (
    <View className="gap-4 pb-6">
      <UnderlineTabs
        scrollable
        items={DISCIPLINE_ORDER.map((key) => ({ key, label: DISCIPLINE_LABEL[key] }))}
        activeKey={values.discipline}
        onChange={(key) => onChange('discipline', key)}
      />
      <View className="gap-4 px-4">
        <View className="flex-row gap-3">
          <View className="flex-1">
            <TextField
              label="Fecha"
              value={values.date}
              onChangeText={(text) => onChange('date', text)}
              placeholder="AAAA-MM-DD"
              keyboardType="numbers-and-punctuation"
            />
          </View>
          <View className="flex-1">
            <TextField
              label="Hora de inicio"
              value={values.time}
              onChangeText={(text) => onChange('time', text)}
              placeholder="HH:MM"
              keyboardType="numbers-and-punctuation"
            />
          </View>
        </View>
        <View className="flex-row gap-3">
          <View className="flex-1">
            <TextField
              label="Minutos"
              value={values.minutes}
              onChangeText={(text) => onChange('minutes', text)}
              keyboardType="number-pad"
            />
          </View>
          <View className="flex-1">
            <TextField
              label="Segundos"
              value={values.seconds}
              onChangeText={(text) => onChange('seconds', text)}
              keyboardType="number-pad"
            />
          </View>
        </View>
        <TextField
          label={`Distancia en ${distanceUnit} (opcional)`}
          value={values.distance}
          onChangeText={(text) => onChange('distance', text)}
          keyboardType="decimal-pad"
          helperText="Con distancia se calculan ritmo y velocidad."
        />
        <RpePicker value={values.rpe} onChange={(rpe) => onChange('rpe', rpe)} />
        <TextField
          label="Notas (opcional)"
          value={values.notes}
          onChangeText={(text) => onChange('notes', text)}
          multiline
        />
        {error ? <StatusText label={error} tone="danger" /> : null}
        <PrimaryButton label={saveLabel} onPress={onSave} loading={saving} />
        {onCancel ? <PrimaryButton label="Cancelar" variant="ghost" onPress={onCancel} /> : null}
      </View>
    </View>
  );
}
