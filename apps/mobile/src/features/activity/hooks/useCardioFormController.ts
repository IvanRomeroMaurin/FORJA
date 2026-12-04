import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { saveManualCardioOffline } from '../data/activity.local';
import { syncPendingActivity } from '../data/activity.remote';
import { useActivityProfile } from './useActivityProfile';
import { initialEditorValues, useCardioEditorState, validateEditorValues } from './useCardioEditor';

export function useCardioFormController() {
  const router = useRouter();
  const { userId, bodyWeightKg, distanceUnit } = useActivityProfile();
  const editor = useCardioEditorState(initialEditorValues(null, distanceUnit));
  const [saving, setSaving] = useState(false);

  const save = useCallback(async () => {
    const validation = validateEditorValues(editor.values, distanceUnit);
    if ('error' in validation) {
      editor.setError(validation.error);
      return;
    }
    setSaving(true);
    try {
      const saved = await saveManualCardioOffline({
        userId,
        bodyWeightKg,
        ...validation.result,
      });
      void syncPendingActivity().catch(() => undefined);
      router.replace({ pathname: '/cardio/[id]', params: { id: saved.id } });
    } finally {
      setSaving(false);
    }
  }, [editor, distanceUnit, userId, bodyWeightKg, router]);

  return {
    values: editor.values,
    error: editor.error,
    setField: editor.setField,
    distanceUnit,
    saving,
    save,
    goBack: () => router.back(),
  };
}
