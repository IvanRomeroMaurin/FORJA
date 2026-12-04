import { ScrollView, View } from 'react-native';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { useCardioFormController } from '../hooks/useCardioFormController';
import { CardioFields } from './CardioFields';

export function CardioFormScreen() {
  const { values, error, setField, distanceUnit, saving, save, goBack } = useCardioFormController();

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader title="Registrar cardio" subtitle="Carga manual" onBack={goBack} />
      <ScrollView keyboardShouldPersistTaps="handled">
        <CardioFields
          values={values}
          error={error}
          distanceUnit={distanceUnit}
          saving={saving}
          saveLabel="Guardar sesión"
          onChange={setField}
          onSave={() => void save()}
        />
      </ScrollView>
    </View>
  );
}
