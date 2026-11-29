import { useState } from 'react';
import { ScrollView } from 'react-native';

import { SegmentedTabs } from '@/components/SegmentedTabs';
import { UpdateNotice } from '@/components/UpdateNotice';
import { useHomeLists } from '@/hooks/history/useHomeLists';
import { useIsWideLayout } from '@/hooks/layout/useIsWideLayout';
import { useInstallUpdate } from '@/hooks/updates/useInstallUpdate';
import { useUpdateNotice } from '@/hooks/updates/useUpdateNotice';
import { DiscoverHeader } from '@/screens/discover/DiscoverHeader';
import { History } from '@/screens/discover/History';
import { MostPlayed } from '@/screens/discover/MostPlayed';
import { styles } from '@/screens/discover/styles';

type Tab = 'mostPlayed' | 'history';

const TABS = [
  { key: 'mostPlayed', label: 'Most played', icon: 'chart' },
  { key: 'history', label: 'History', icon: 'clock' },
] as const;

export function DiscoverScreen() {
  const [tab, setTab] = useState<Tab>('mostPlayed');
  const lists = useHomeLists(tab);
  const isWide = useIsWideLayout();
  const { notice, snooze } = useUpdateNotice();
  const install = useInstallUpdate(notice);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {notice ? (
        <UpdateNotice
          version={notice.version}
          status={install.status}
          percent={install.percent}
          onInstall={install.install}
          onDismiss={snooze}
        />
      ) : null}
      <DiscoverHeader />
      <SegmentedTabs tabs={[...TABS]} selected={tab} onSelect={setTab} />
      {/* Keyed by layout: rotating remounts the list, so it snaps instead of sliding. */}
      {lists ? (
        tab === 'mostPlayed' ? (
          <MostPlayed key={String(isWide)} stations={lists.mostPlayed} isWide={isWide} />
        ) : (
          <History key={String(isWide)} stations={lists.stations} songs={lists.songs} isWide={isWide} />
        )
      ) : null}
    </ScrollView>
  );
}
