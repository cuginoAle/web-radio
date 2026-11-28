import { listSongHistory, listStationHistory, recordSong, recordStationPlay } from '@/db/queries/history';
import type { StationSnapshot } from '@/services/audio/types';
import { rawStation } from '@test/fixtures/radioBrowserStation';
import { seedCatalog } from '@test/sqlite/seedCatalog';

const snapshot = (uuid: string, name = `Played ${uuid}`): StationSnapshot => ({
  uuid,
  name,
  streamUrl: `https://stream.example/${uuid}`,
  favicon: null,
  subtitle: '',
});

// A catalogue unrelated to the stations played (an empty one is refused by the refresh).
const openDb = async () => (await seedCatalog([rawStation({ stationuuid: 'other' })])).db;

describe('Station history', () => {
  it('lists each station once, most recently audible first', async () => {
    const db = await openDb();
    for (const uuid of ['a', 'b', 'c', 'a']) await recordStationPlay(db, snapshot(uuid));

    expect((await listStationHistory(db)).map((s) => s.uuid)).toEqual(['a', 'c', 'b']);
  });

  it('keeps only the latest twenty', async () => {
    const db = await openDb();
    for (let i = 0; i < 25; i++) await recordStationPlay(db, snapshot(`s${i}`));

    const uuids = (await listStationHistory(db)).map((s) => s.uuid);
    expect(uuids).toHaveLength(20);
    expect(uuids[0]).toBe('s24');
    expect(uuids[19]).toBe('s5');
  });

  it('shows the catalogue copy when there is one, else the snapshot, still playable', async () => {
    const { db } = await seedCatalog([rawStation({ stationuuid: 'a', name: 'Alfa' })]);
    await recordStationPlay(db, snapshot('a', 'Old name'));
    await recordStationPlay(db, snapshot('gone'));

    expect(await listStationHistory(db)).toEqual([
      expect.objectContaining({ uuid: 'gone', name: 'Played gone', url: 'https://stream.example/gone' }),
      expect.objectContaining({ uuid: 'a', name: 'Alfa' }),
    ]);
  });
});

describe('Song history', () => {
  const songs = async (db: Awaited<ReturnType<typeof openDb>>) =>
    (await listSongHistory(db)).map((song) => `${song.text} @ ${song.station.uuid}`);

  it('lists songs newest first, each with its station', async () => {
    const db = await openDb();
    await recordStationPlay(db, snapshot('a'));
    await recordSong(db, 'a', 'Miles Davis - So What');
    await recordSong(db, 'a', 'Nina Simone - Sinnerman');

    expect(await listSongHistory(db)).toEqual([
      { id: expect.any(Number), text: 'Nina Simone - Sinnerman', station: expect.objectContaining({ uuid: 'a', name: 'Played a' }) },
      { id: expect.any(Number), text: 'Miles Davis - So What', station: expect.objectContaining({ uuid: 'a' }) },
    ]);
  });

  it('skips a text identical to the previous one from the same station, even after another station', async () => {
    const db = await openDb();
    await recordStationPlay(db, snapshot('a'));
    await recordStationPlay(db, snapshot('b'));
    await recordSong(db, 'a', 'Same - Song');
    await recordSong(db, 'b', 'Same - Song'); // another station: kept
    await recordSong(db, 'a', 'Same - Song'); // a's previous one: skipped
    await recordSong(db, 'a', 'Other - Song');
    await recordSong(db, 'a', 'Same - Song'); // no longer a's previous one: kept

    expect(await songs(db)).toEqual(['Same - Song @ a', 'Other - Song @ a', 'Same - Song @ b', 'Same - Song @ a']);
  });

  it('keeps only the latest twenty', async () => {
    const db = await openDb();
    await recordStationPlay(db, snapshot('a'));
    for (let i = 0; i < 25; i++) await recordSong(db, 'a', `Song ${i}`);

    const list = await songs(db);
    expect(list).toHaveLength(20);
    expect(list[0]).toBe('Song 24 @ a');
    expect(list[19]).toBe('Song 5 @ a');
  });
});
