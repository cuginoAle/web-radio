import type { Db } from '@/db/types';

// Catalog generations and user data live in separate tables: a refresh never touches favorites rows it did not find.
const V1 = `
CREATE TABLE catalog_generations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  status TEXT NOT NULL CHECK (status IN ('staging', 'ready')),
  started_at TEXT NOT NULL,
  finished_at TEXT,
  mirror TEXT NOT NULL,
  station_count INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE stations (
  generation_id INTEGER NOT NULL,
  uuid TEXT NOT NULL,
  name TEXT NOT NULL,
  search_key TEXT NOT NULL,
  url TEXT NOT NULL,
  url_resolved TEXT NOT NULL,
  favicon TEXT,
  country TEXT NOT NULL,
  country_code TEXT NOT NULL,
  languages TEXT NOT NULL,
  codec TEXT NOT NULL,
  bitrate INTEGER NOT NULL,
  hls INTEGER NOT NULL,
  last_check_ok INTEGER NOT NULL,
  last_check_time TEXT,
  first_tag TEXT,
  PRIMARY KEY (generation_id, uuid)
) WITHOUT ROWID;
CREATE INDEX stations_by_name ON stations (generation_id, search_key, uuid);
CREATE TABLE station_tags (
  generation_id INTEGER NOT NULL,
  tag_key TEXT NOT NULL,
  uuid TEXT NOT NULL,
  tag_label TEXT NOT NULL,
  PRIMARY KEY (generation_id, tag_key, uuid)
) WITHOUT ROWID;
CREATE INDEX station_tags_by_station ON station_tags (generation_id, uuid);
CREATE TABLE favorites (
  uuid TEXT PRIMARY KEY NOT NULL,
  added_at TEXT NOT NULL,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  favicon TEXT,
  country TEXT NOT NULL,
  sort_key TEXT NOT NULL
);
CREATE TABLE app_metadata (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT
);
`;

// Keyed by station, not by favorite: time counts before a station is saved and survives its removal.
const V2 = `
CREATE TABLE listening_time (
  uuid TEXT PRIMARY KEY NOT NULL,
  seconds REAL NOT NULL
);
`;

// GLOSSARY: Popularity. A catalogue downloaded before v3 reads 0 everywhere until the next refresh.
const V3 = `
ALTER TABLE stations ADD COLUMN click_count INTEGER NOT NULL DEFAULT 0;
DROP INDEX stations_by_name;
CREATE INDEX stations_by_popularity ON stations (generation_id, click_count DESC, search_key, uuid);
`;

// GLOSSARY: Station history, Song history (ADR 0007: only 20 + 20 rows are kept).
// A snapshot of every audible station keeps it showable after it leaves the catalogue.
const V4 = `
CREATE TABLE station_snapshots (
  uuid TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  stream_url TEXT NOT NULL,
  favicon TEXT
);
CREATE TABLE station_history (
  uuid TEXT PRIMARY KEY NOT NULL,
  seq INTEGER NOT NULL
);
CREATE TABLE song_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL,
  text TEXT NOT NULL
);
`;

// GLOSSARY: Song history. The time a song was first announced (ADR 0007); songs kept from v4 have none.
const V5 = `
ALTER TABLE song_history ADD COLUMN at TEXT;
`;

const MIGRATIONS = [V1, V2, V3, V4, V5];

/** Brings the schema to the latest version (PRAGMA user_version). */
export async function migrate(db: Db) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const from = row?.user_version ?? 0;
  for (let version = from; version < MIGRATIONS.length; version++) {
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.execAsync(MIGRATIONS[version]);
      await txn.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
