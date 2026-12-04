import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Plus, RefreshCw } from 'lucide-react-native';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { ListRow } from '@/shared/ui/ListRow';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { StatusText } from '@/shared/ui/StatusText';
import { TextField } from '@/shared/ui/TextField';
import { type UnderlineTabItem, UnderlineTabs } from '@/shared/ui/UnderlineTabs';
import { UI_COLORS } from '@/shared/ui/tokens';
import { type RoutinesTab, useRoutinesController } from '../hooks/useRoutinesController';

export function RoutinesScreen() {
  const {
    loading,
    syncing,
    activeTab,
    userRoutines,
    templates,
    createOpen,
    newName,
    newDayName,
    formError,
    setActiveTab,
    setCreateOpen,
    setNewName,
    setNewDayName,
    openRoutine,
    openExercises,
    createQuickRoutine,
    syncNow,
  } = useRoutinesController();

  const tabs: readonly UnderlineTabItem<RoutinesTab>[] = [
    { key: 'mine', label: 'Mis rutinas', count: userRoutines.length },
    { key: 'templates', label: 'Plantillas', count: templates.length },
  ];

  if (loading) {
    return (
      <View className="flex-1 bg-canvas">
        <ScreenHeader title="Rutinas" />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={UI_COLORS.accent} size="large" />
        </View>
      </View>
    );
  }

  const displayedList = activeTab === 'mine' ? userRoutines : templates;

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader
        title="Rutinas"
        rightAction={
          <View className="flex-row items-center gap-1">
            <Pressable
              onPress={() => void syncNow()}
              className="h-11 w-11 items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel="Sincronizar rutinas"
            >
              <RefreshCw
                size={18}
                color={syncing ? UI_COLORS.accent : UI_COLORS.inkMuted}
                strokeWidth={1.75}
              />
            </Pressable>
            <Pressable
              onPress={() => setCreateOpen(true)}
              className="min-h-[44px] flex-row items-center gap-1 rounded-full bg-accent px-4"
              accessibilityRole="button"
              accessibilityLabel="Nueva rutina"
            >
              <Plus size={16} color={UI_COLORS.accentInk} strokeWidth={2.25} />
              <Text className="text-[13px] font-semibold text-accent-ink">Nueva</Text>
            </Pressable>
          </View>
        }
      />

      <UnderlineTabs items={tabs} activeKey={activeTab} onChange={setActiveTab} />

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <ListRow
          title="Biblioteca de ejercicios"
          subtitle="Catálogo, búsqueda y ejercicios propios"
          showChevron
          onPress={openExercises}
        />
        {displayedList.length === 0 ? (
          <View className="items-center gap-4 px-6 py-12">
            <Text className="text-center text-[15px] text-ink-muted">
              Todavía no tenés rutinas propias. Podés clonar una plantilla o armar una desde cero.
            </Text>
            <View className="w-52 gap-2">
              <PrimaryButton
                label="Ver plantillas"
                onPress={() => setActiveTab('templates')}
                variant="secondary"
                size="sm"
              />
              <PrimaryButton label="Crear rutina" onPress={() => setCreateOpen(true)} size="sm" />
            </View>
          </View>
        ) : (
          displayedList.map((routine) => {
            const totalExercises = routine.days.reduce((sum, day) => sum + day.exercises.length, 0);
            const subtitle = `${routine.days.length} ${routine.days.length === 1 ? 'día' : 'días'}, ${totalExercises} ejercicios`;

            return (
              <ListRow
                key={routine.id}
                title={routine.name}
                subtitle={subtitle}
                rightSlot={
                  routine.isActive ? (
                    <StatusText label="Activa" tone="active" />
                  ) : routine.syncStatus === 'PENDING' ? (
                    <StatusText label="Pendiente" tone="pending" />
                  ) : undefined
                }
                showChevron
                onPress={() => openRoutine(routine.id)}
              />
            );
          })
        )}
      </ScrollView>

      <BottomSheet visible={createOpen} title="Nueva rutina" onClose={() => setCreateOpen(false)}>
        <TextField
          label="Nombre de la rutina"
          value={newName}
          onChangeText={setNewName}
          placeholder="Ej. Torso / Pierna 4 días"
        />
        <TextField
          label="Nombre del primer día"
          value={newDayName}
          onChangeText={setNewDayName}
          placeholder="Ej. Día 1: Empuje"
        />
        {formError ? <Text className="text-[13px] text-[#F87171]">{formError}</Text> : null}
        <PrimaryButton label="Crear y editar" onPress={() => void createQuickRoutine()} />
      </BottomSheet>
    </View>
  );
}
