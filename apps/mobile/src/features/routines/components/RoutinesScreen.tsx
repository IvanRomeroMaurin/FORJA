import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { TextField } from '@/shared/ui/TextField';
import { useRoutinesController } from '../hooks/useRoutinesController';

export function RoutinesScreen() {
  const {
    loading,
    syncing,
    activeRoutine,
    userRoutines,
    templates,
    showCreateForm,
    newName,
    newDayName,
    formError,
    setShowCreateForm,
    setNewName,
    setNewDayName,
    cloneTemplate,
    createQuickRoutine,
    activateRoutine,
    archiveRoutine,
    syncNow,
  } = useRoutinesController();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator color="#34d399" size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-slate-950 px-5 pt-12"
      contentContainerStyle={{ gap: 20, paddingBottom: 40 }}
    >
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-2xl font-bold text-white">Rutinas</Text>
          <Text className="text-xs text-slate-400">
            {activeRoutine
              ? `Activa: ${activeRoutine.name}`
              : 'Elegí o cloná una rutina para entrenar'}
          </Text>
        </View>
        <Pressable
          onPress={() => void syncNow()}
          className="min-h-[44px] items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-3"
        >
          <Text className="text-xs font-semibold text-emerald-400">
            {syncing ? 'Sincronizando...' : 'Sincronizar'}
          </Text>
        </Pressable>
      </View>

      {showCreateForm ? (
        <View className="gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <Text className="text-base font-semibold text-white">Nueva rutina propia</Text>
          <TextField
            label="Nombre de la rutina"
            value={newName}
            onChangeText={setNewName}
            placeholder="Ej. Fuerza 4 días"
          />
          <TextField
            label="Primer día"
            value={newDayName}
            onChangeText={setNewDayName}
            placeholder="Ej. Día 1: Empuje"
          />
          {formError ? <Text className="text-xs text-rose-400">{formError}</Text> : null}
          <View className="flex-row gap-2">
            <View className="flex-1">
              <PrimaryButton
                label="Cancelar"
                onPress={() => setShowCreateForm(false)}
                variant="secondary"
              />
            </View>
            <View className="flex-1">
              <PrimaryButton label="Crear" onPress={() => void createQuickRoutine()} />
            </View>
          </View>
        </View>
      ) : (
        <PrimaryButton
          label="+ Crear rutina desde cero"
          onPress={() => setShowCreateForm(true)}
          variant="secondary"
        />
      )}

      <View className="gap-3">
        <Text className="text-sm font-semibold uppercase tracking-wide text-slate-400">
          Mis rutinas ({userRoutines.length})
        </Text>
        {userRoutines.length === 0 ? (
          <Text className="text-sm text-slate-500">
            Todavía no tenés rutinas propias. Cloná una plantilla debajo o creá una desde cero.
          </Text>
        ) : (
          userRoutines.map((routine) => (
            <View
              key={routine.id}
              className={`gap-3 rounded-2xl border p-4 ${
                routine.isActive
                  ? 'border-emerald-400 bg-emerald-950/30'
                  : 'border-slate-800 bg-slate-900/70'
              }`}
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-base font-semibold text-white">{routine.name}</Text>
                {routine.isActive ? (
                  <Text className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                    Activa
                  </Text>
                ) : null}
              </View>
              <Text className="text-xs text-slate-400">
                {routine.days.length} día(s) · {routine.days.map((d) => d.name).join(' · ')}
              </Text>
              <View className="flex-row gap-2">
                {!routine.isActive ? (
                  <View className="flex-1">
                    <PrimaryButton
                      label="Marcar activa"
                      onPress={() => void activateRoutine(routine.id)}
                    />
                  </View>
                ) : null}
                <View className="flex-1">
                  <PrimaryButton
                    label="Archivar"
                    onPress={() => void archiveRoutine(routine.id)}
                    variant="secondary"
                  />
                </View>
              </View>
            </View>
          ))
        )}
      </View>

      <View className="gap-3">
        <Text className="text-sm font-semibold uppercase tracking-wide text-slate-400">
          Plantillas prearmadas
        </Text>
        {templates.map((template) => (
          <View
            key={template.id}
            className="gap-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
          >
            <Text className="text-base font-semibold text-white">{template.name}</Text>
            {template.description ? (
              <Text className="text-xs text-slate-400">{template.description}</Text>
            ) : null}
            <Text className="text-xs text-emerald-400">
              {template.days.length} días listos para clonar offline
            </Text>
            <View className="mt-1">
              <PrimaryButton
                label="Clonar a mis rutinas"
                onPress={() => void cloneTemplate(template)}
                variant="secondary"
              />
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
