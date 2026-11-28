import type { GlobalStore } from '@/state/global-state';

/** Hands `save` each now-playing text announced while its station is audible (GLOSSARY: Song history). */
export function trackSongs(store: GlobalStore, save: (uuid: string, text: string) => void) {
  let last: string | null = null; // the station and text saved last, so a dropout doesn't save it twice

  return store.subscribe(({ player: { status, station, nowPlaying } }) => {
    if (status !== 'playing' || !station || !nowPlaying) return;
    const key = JSON.stringify([station.uuid, nowPlaying]);
    if (key === last) return;
    last = key;
    save(station.uuid, nowPlaying);
  });
}
