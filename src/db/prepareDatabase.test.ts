import { prepareDatabase } from '@/db/prepareDatabase';
import { listSongHistory, recordStationPlay } from '@/db/queries/history';
import { addListeningTime, listMostPlayed } from '@/db/queries/listeningTime';
import { listStations } from '@/db/queries/stations';
import { rawStation } from '@test/fixtures/radioBrowserStation';
import { seedCatalog } from '@test/sqlite/seedCatalog';

// Turns a fresh database back into what a v4 install has on disk: songs without a time.
const UNDO_V5 = `
ALTER TABLE song_history DROP COLUMN at;
PRAGMA user_version = 4;
`;

// Turns a fresh database back into what a v3 install has on disk: no history yet.
const UNDO_V4 = `${UNDO_V5}
DROP TABLE station_snapshots;
DROP TABLE station_history;
DROP TABLE song_history;
PRAGMA user_version = 3;
`;

// Turns a fresh database back into what a v2 install has on disk: a catalogue without popularity.
const UNDO_V3 = `${UNDO_V4}
DROP INDEX stations_by_popularity;
ALTER TABLE stations DROP COLUMN click_count;
CREATE INDEX stations_by_name ON stations (generation_id, search_key, uuid);
PRAGMA user_version = 2;
`;

it('a catalogue downloaded before popularity existed stays browsable, alphabetical until the next refresh', async () => {
  const handle = await seedCatalog([
    rawStation({ stationuuid: 'b', name: 'Beta', clickcount: 90 }),
    rawStation({ stationuuid: 'a', name: 'Alfa', clickcount: 5 }),
  ]);
  await handle.db.execAsync(UNDO_V3);

  const db = handle.reopen();
  await prepareDatabase(db);

  expect((await listStations(db, {})).items.map((s) => s.uuid)).toEqual(['a', 'b']);
});

it('listening time from before the history existed still ranks the most played stations', async () => {
  const handle = await seedCatalog([rawStation({ stationuuid: 'a', name: 'Alfa' })]);
  await addListeningTime(handle.db, 'a', 60);
  await handle.db.execAsync(UNDO_V4);

  const db = handle.reopen();
  await prepareDatabase(db);

  expect(await listMostPlayed(db)).toEqual([expect.objectContaining({ uuid: 'a', name: 'Alfa' })]);
});

it('songs saved before times were recorded stay in the song history, with no time', async () => {
  const handle = await seedCatalog([rawStation({ stationuuid: 'a', name: 'Alfa' })]);
  await recordStationPlay(handle.db, { uuid: 'a', name: 'Alfa', streamUrl: 'https://stream.example/a', favicon: null, subtitle: '' });
  await handle.db.execAsync(UNDO_V5);
  await handle.db.runAsync("INSERT INTO song_history (uuid, text) VALUES ('a', 'Miles Davis - So What')", []);

  const db = handle.reopen();
  await prepareDatabase(db);

  expect(await listSongHistory(db)).toEqual([expect.objectContaining({ text: 'Miles Davis - So What', at: null })]);
});
