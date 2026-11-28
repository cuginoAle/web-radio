import { ACTIVE_GENERATION, type StationItem } from '@/db/queries/stations';

/** Columns of a station the user has played: the catalogue copy wins, then the favourite, then the snapshot. */
export const PLAYED_COLUMNS = `COALESCE(s.name, f.name, p.name) AS name, COALESCE(s.url, f.url, p.stream_url) AS url,
  COALESCE(s.url_resolved, '') AS urlResolved, COALESCE(s.favicon, f.favicon, p.favicon) AS favicon,
  COALESCE(s.country, f.country, '') AS country, s.first_tag AS firstTag, COALESCE(s.bitrate, 0) AS bitrate,
  COALESCE(s.last_check_ok, 1) AS lastCheckOk`;

/** Joins the three copies of the station whose uuid is `uuid` (a column of the main table). */
export const playedJoins = (uuid: string) => `
  LEFT JOIN stations s ON s.generation_id = ${ACTIVE_GENERATION} AND s.uuid = ${uuid}
  LEFT JOIN favorites f ON f.uuid = ${uuid}
  LEFT JOIN station_snapshots p ON p.uuid = ${uuid}`;

/** A station known nowhere (no catalogue copy, favourite or snapshot) has nothing to show. */
export const KNOWN = 'COALESCE(s.uuid, f.uuid, p.uuid) IS NOT NULL';

export type PlayedRow = Omit<StationItem, 'lastCheckOk'> & { lastCheckOk: number };
