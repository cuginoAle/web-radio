import { useEffect, useState } from 'react';

import { getSong, type Song } from '@/db/queries/history';
import { getRuntime } from '@/services/runtime';

/** One song of the song history: undefined while it loads, null once it has left the twenty. */
export function useSong(id: number) {
  const [song, setSong] = useState<Song | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    getSong(getRuntime().db, id).then(
      (found) => active && setSong(found),
      () => undefined, // shortcut: a failed read leaves the page empty; add an error if reads ever fail for real
    );
    return () => {
      active = false;
    };
  }, [id]);

  return song;
}
