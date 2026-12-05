import { useLocalSearchParams } from 'expo-router';
import { type HistoryHubTab, HistoryScreen } from '@/features/progress';

const VALID_TABS: readonly HistoryHubTab[] = ['calendar', 'reports', 'progress'];

function parseTab(raw: string | string[] | undefined): HistoryHubTab | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return VALID_TABS.find((tab) => tab === value);
}

export default function HistoryTabRoute() {
  const params = useLocalSearchParams<{ tab?: string | string[] }>();
  return <HistoryScreen initialTab={parseTab(params.tab)} />;
}
