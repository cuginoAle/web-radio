import { getSong, listSongHistory, listStationHistory, recordSong, recordStationPlay } from '@/db/queries/history';
import type { StationSnapshot } from '@/services/audio/types';
import { rawStation } from '@test/fixtures/radioBrowserStation';
import { holdWriteLock } from '@test/sqlite/holdWriteLock';
import { seedCatalog } from '@test/sqlite/seedCatalog';

const snapshot = (uuid: string, name = `Played ${uuid}`): StationSnapshot => ({
  uuid,
  name,
  streamUrl: `https://stream.example/${uuid}`,
  favicon: null,
  subtitle: '',
});

// A catalogue unrelated to the stations played (an empty one is refused by the refresh).
const AT = '2026-11-29T10:24:00.000Z';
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

  it('records a station that becomes audible while another write is in progress', async () => {
    const { db, file } = await seedCatalog([rawStation({ stationuuid: 'other' })]);
    const released = holdWriteLock(file, 200);
    await recordStationPlay(db, snapshot('a'));
    await released;

    expect((await listStationHistory(db)).map((s) => s.uuid)).toEqual(['a']);
  });
});

describe('Song history', () => {
  const songs = async (db: Awaited<ReturnType<typeof openDb>>) =>
    (await listSongHistory(db)).map((song) => `${song.text} @ ${song.station.uuid}`);

  it('lists songs newest first, each with its station', async () => {
    const db = await openDb();
    await recordStationPlay(db, snapshot('a'));
    await recordSong(db, 'a', 'Miles Davis - So What', AT);
    await recordSong(db, 'a', 'Nina Simone - Sinnerman', AT);

    expect(await listSongHistory(db)).toEqual([
      { id: expect.any(Number), text: 'Nina Simone - Sinnerman', at: AT, station: expect.objectContaining({ uuid: 'a', name: 'Played a' }) },
      { id: expect.any(Number), text: 'Miles Davis - So What', at: AT, station: expect.objectContaining({ uuid: 'a' }) },
    ]);
  });

  it('skips a text identical to the previous one from the same station, even after another station', async () => {
    const db = await openDb();
    await recordStationPlay(db, snapshot('a'));
    await recordStationPlay(db, snapshot('b'));
    await recordSong(db, 'a', 'Same - Song', AT);
    await recordSong(db, 'b', 'Same - Song', AT); // another station: kept
    await recordSong(db, 'a', 'Same - Song', AT); // a's previous one: skipped
    await recordSong(db, 'a', 'Other - Song', AT);
    await recordSong(db, 'a', 'Same - Song', AT); // no longer a's previous one: kept

    expect(await songs(db)).toEqual(['Same - Song @ a', 'Other - Song @ a', 'Same - Song @ b', 'Same - Song @ a']);
  });

  it('keeps only the latest twenty', async () => {
    const db = await openDb();
    await recordStationPlay(db, snapshot('a'));
    for (let i = 0; i < 25; i++) await recordSong(db, 'a', `Song ${i}`, AT);

    const list = await songs(db);
    expect(list).toHaveLength(20);
    expect(list[0]).toBe('Song 24 @ a');
    expect(list[19]).toBe('Song 5 @ a');
  });

  it('remembers when a song was first announced: a skipped repeat keeps that time', async () => {
    const db = await openDb();
    await recordStationPlay(db, snapshot('a'));
    await recordSong(db, 'a', 'Miles Davis - So What', '2026-11-29T10:00:00.000Z');
    await recordSong(db, 'a', 'Miles Davis - So What', '2026-11-29T10:05:00.000Z');

    expect((await listSongHistory(db)).map((song) => song.at)).toEqual(['2026-11-29T10:00:00.000Z']);
  });

  it('reads one song with its station, or nothing once it has left the twenty', async () => {
    const db = await openDb();
    await recordStationPlay(db, snapshot('a'));
    await recordSong(db, 'a', 'Miles Davis - So What', AT);
    const [{ id }] = await listSongHistory(db);

    expect(await getSong(db, id)).toEqual({ id, text: 'Miles Davis - So What', at: AT, station: expect.objectContaining({ uuid: 'a' }) });
    for (let i = 0; i < 20; i++) await recordSong(db, 'a', `Song ${i}`, AT);
    expect(await getSong(db, id)).toBeNull();
  });

  it('records a song announced while another write is in progress', async () => {
    const { db, file } = await seedCatalog([rawStation({ stationuuid: 'a' })]);
    const released = holdWriteLock(file, 200);
    await recordSong(db, 'a', 'Miles Davis - So What', AT);
    await released;

    expect(await songs(db)).toEqual(['Miles Davis - So What @ a']);
  });
});
