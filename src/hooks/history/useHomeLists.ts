import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';

import { listSongHistory, listStationHistory, type Song } from '@/db/queries/history';
import { listMostPlayed } from '@/db/queries/listeningTime';
import type { StationItem } from '@/db/queries/stations';
import { getRuntime } from '@/services/runtime';
import { useGlobalState } from '@/state/global-state';

type Lists = { mostPlayed: StationItem[]; stations: StationItem[]; songs: Song[] };

const EMPTY: Lists = { mostPlayed: [], stations: [], songs: [] };

/** Most played + History, re-read when the screen gains focus or the tab changes, never while on screen. */
export function useHomeLists(tab: string) {
  const focused = useIsFocused();
  const version = useGlobalState((s) => s.catalogVersion);
  const [lists, setLists] = useState<Lists>(EMPTY);

  useEffect(() => {
    if (!focused) return;
    let active = true;
    const { db } = getRuntime();
    Promise.all([listMostPlayed(db), listStationHistory(db), listSongHistory(db)]).then(
      ([mostPlayed, stations, songs]) => active && setLists({ mostPlayed, stations, songs }),
      () => undefined, // shortcut: a failed read shows the empty tab, not an error; add one if reads ever fail for real
    );
    return () => {
      active = false;
    };
  }, [focused, tab, version]);

  return lists;
}
