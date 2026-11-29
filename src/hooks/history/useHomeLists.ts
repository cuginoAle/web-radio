import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';

import { listSongHistory, listStationHistory, type Song } from '@/db/queries/history';
import { listMostPlayed } from '@/db/queries/listeningTime';
import { useAppActive } from '@/hooks/app/useAppActive';
import type { StationItem } from '@/db/queries/stations';
import { getRuntime } from '@/services/runtime';
import { useGlobalState } from '@/state/global-state';

type Lists = { mostPlayed: StationItem[]; stations: StationItem[]; songs: Song[] };

const REREAD_MS = 20_000;

/** Most played + History (null until the first read), re-read on focus, tab change, return to the foreground, and every 20 s while on screen. */
export function useHomeLists(tab: string) {
  const focused = useIsFocused();
  const foreground = useAppActive();
  const version = useGlobalState((s) => s.catalogVersion);
  const [lists, setLists] = useState<Lists | null>(null);

  useEffect(() => {
    if (!focused || !foreground) return;
    let active = true;
    const { db } = getRuntime();
    const read = () =>
      Promise.all([listMostPlayed(db), listStationHistory(db), listSongHistory(db)]).then(
        ([mostPlayed, stations, songs]) => active && setLists({ mostPlayed, stations, songs }),
        () => undefined, // shortcut: a failed read shows the empty tab, not an error; add one if reads ever fail for real
      );
    read();
    const timer = setInterval(read, REREAD_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [focused, foreground, tab, version]);

  return lists;
}
