import { View } from 'react-native';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { TextField } from '@/shared/ui/TextField';
import { RpePicker } from './RpePicker';

interface CardioFinishSheetProps {
  visible: boolean;
  distanceUnit: string;
  distance: string;
  rpe: number | null;
  notes: string;
  finishing: boolean;
  onClose: () => void;
  onDistanceChange: (value: string) => void;
  onRpeChange: (value: number | null) => void;
  onNotesChange: (value: string) => void;
  onConfirm: () => void;
}

export function CardioFinishSheet(props: CardioFinishSheetProps) {
  return (
    <BottomSheet visible={props.visible} title="Finalizar cardio" onClose={props.onClose}>
      <View className="gap-4">
        <TextField
          label={`Distancia en ${props.distanceUnit} (opcional)`}
          value={props.distance}
          onChangeText={props.onDistanceChange}
          keyboardType="decimal-pad"
        />
        <RpePicker value={props.rpe} onChange={props.onRpeChange} />
        <TextField
          label="Notas (opcional)"
          value={props.notes}
          onChangeText={props.onNotesChange}
          multiline
        />
        <PrimaryButton label="Guardar sesión" onPress={props.onConfirm} loading={props.finishing} />
      </View>
    </BottomSheet>
  );
}
