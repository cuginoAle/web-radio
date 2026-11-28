import { KNOWN, PLAYED_COLUMNS, playedJoins, type PlayedRow } from '@/db/queries/playedStation';
import { toStationItem, type StationItem } from '@/db/queries/stations';
import type { Db } from '@/db/types';

const MOST_PLAYED = 10;
const MIN_SECONDS = 20;

/** GLOSSARY: Listening time. */
export async function addListeningTime(db: Db, uuid: string, seconds: number) {
  await db.runAsync(
    `INSERT INTO listening_time (uuid, seconds) VALUES (?, ?)
     ON CONFLICT (uuid) DO UPDATE SET seconds = seconds + excluded.seconds`,
    [uuid, seconds],
  );
}

/** GLOSSARY: Most played station. */
export async function listMostPlayed(db: Db): Promise<StationItem[]> {
  const rows = await db.getAllAsync<PlayedRow>(
    `SELECT l.uuid, ${PLAYED_COLUMNS} FROM listening_time l ${playedJoins('l.uuid')}
     WHERE l.seconds >= ? AND ${KNOWN}
     ORDER BY l.seconds DESC, l.uuid LIMIT ?`,
    [MIN_SECONDS, MOST_PLAYED],
  );
  return rows.map(toStationItem);
}
