import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { UnderlineTabs } from '@/shared/ui/UnderlineTabs';
import { HistoryCalendarPanel } from './HistoryCalendarPanel';
import { ProgressPanel } from './ProgressPanel';
import { ReportsPanel } from './ReportsPanel';

export type HistoryHubTab = 'calendar' | 'reports' | 'progress';

interface HistoryScreenProps {
  initialTab?: HistoryHubTab;
}

export function HistoryScreen({ initialTab }: HistoryScreenProps) {
  const [activeTab, setActiveTab] = useState<HistoryHubTab>(initialTab ?? 'calendar');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader title="Historial" />
      <UnderlineTabs
        items={[
          { key: 'calendar', label: 'Calendario' },
          { key: 'reports', label: 'Reportes' },
          { key: 'progress', label: 'Progreso' },
        ]}
        activeKey={activeTab}
        onChange={setActiveTab}
      />
      {activeTab === 'calendar' ? <HistoryCalendarPanel /> : null}
      {activeTab === 'reports' ? <ReportsPanel /> : null}
      {activeTab === 'progress' ? <ProgressPanel /> : null}
    </View>
  );
}
