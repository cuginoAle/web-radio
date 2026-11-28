import { KNOWN, PLAYED_COLUMNS, playedJoins, type PlayedRow } from '@/db/queries/playedStation';
import { toStationItem, type StationItem } from '@/db/queries/stations';
import type { Db } from '@/db/types';
import type { StationSnapshot } from '@/services/audio/types';

const KEEP = 20; // ADR 0007

/** GLOSSARY: Station history. Also refreshes the station's snapshot, so it stays showable off-catalogue. */
export async function recordStationPlay(db: Db, station: StationSnapshot) {
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      `INSERT INTO station_snapshots (uuid, name, stream_url, favicon) VALUES (?, ?, ?, ?)
       ON CONFLICT (uuid) DO UPDATE SET name = excluded.name, stream_url = excluded.stream_url, favicon = excluded.favicon`,
      [station.uuid, station.name, station.streamUrl, station.favicon],
    );
    await txn.runAsync(
      `INSERT OR REPLACE INTO station_history (uuid, seq)
       VALUES (?, (SELECT COALESCE(MAX(seq), 0) + 1 FROM station_history))`,
      [station.uuid],
    );
    await txn.runAsync(
      'DELETE FROM station_history WHERE uuid NOT IN (SELECT uuid FROM station_history ORDER BY seq DESC LIMIT ?)',
      [KEEP],
    );
  });
}

export async function listStationHistory(db: Db): Promise<StationItem[]> {
  const rows = await db.getAllAsync<PlayedRow>(
    `SELECT h.uuid, ${PLAYED_COLUMNS} FROM station_history h ${playedJoins('h.uuid')}
     WHERE ${KNOWN} ORDER BY h.seq DESC`,
    [],
  );
  return rows.map(toStationItem);
}

export type Song = { id: number; text: string; station: StationItem };

/** GLOSSARY: Song history. A text identical to the station's previous one is not added again. */
export async function recordSong(db: Db, uuid: string, text: string) {
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      `INSERT INTO song_history (uuid, text) SELECT ?, ?
       WHERE ? IS NOT (SELECT text FROM song_history WHERE uuid = ? ORDER BY id DESC LIMIT 1)`,
      [uuid, text, text, uuid],
    );
    await txn.runAsync('DELETE FROM song_history WHERE id NOT IN (SELECT id FROM song_history ORDER BY id DESC LIMIT ?)', [KEEP]);
  });
}

export async function listSongHistory(db: Db): Promise<Song[]> {
  const rows = await db.getAllAsync<PlayedRow & { id: number; text: string }>(
    `SELECT g.id, g.text, g.uuid, ${PLAYED_COLUMNS} FROM song_history g ${playedJoins('g.uuid')}
     WHERE ${KNOWN} ORDER BY g.id DESC`,
    [],
  );
  return rows.map(({ id, text, ...station }) => ({ id, text, station: toStationItem(station) }));
}
