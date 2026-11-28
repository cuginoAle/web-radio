import { addFavorite } from '@/db/queries/favorites';
import { addListeningTime, listMostPlayed } from '@/db/queries/listeningTime';
import { getStation } from '@/db/queries/stations';
import { prepareDatabase } from '@/db/prepareDatabase';
import { rawStation } from '@test/fixtures/radioBrowserStation';
import { seedCatalog } from '@test/sqlite/seedCatalog';

const letters = 'abcdefghijkl'.split('');

async function setup(uuids = letters) {
  const handle = await seedCatalog(uuids.map((uuid) => rawStation({ stationuuid: uuid, name: `Radio ${uuid}` })));
  const top = async (db = handle.db) => (await listMostPlayed(db)).map((s) => s.uuid);
  return { ...handle, top };
}

it('ranks at most ten stations, favourite or not, most listened first', async () => {
  const { db, top } = await setup();
  for (const [i, uuid] of letters.entries()) await addListeningTime(db, uuid, 100 + i * 10); // l is the most listened
  await addListeningTime(db, 'a', 200); // accumulates: 300

  expect(await top()).toEqual(['a', 'l', 'k', 'j', 'i', 'h', 'g', 'f', 'e', 'd']);
});

it('leaves out stations listened to for less than 20 seconds', async () => {
  const { db, top } = await setup(['a', 'b']);
  await addListeningTime(db, 'a', 19.9);
  await addListeningTime(db, 'b', 20);

  expect(await top()).toEqual(['b']);
});

it('breaks ties by uuid', async () => {
  const { db, top } = await setup(['a', 'b']);
  await addListeningTime(db, 'b', 30);
  await addListeningTime(db, 'a', 30);

  expect(await top()).toEqual(['a', 'b']);
});

it('keeps a favourite that left the catalogue, and skips a station known nowhere', async () => {
  const handle = await setup(['a', 'b']);
  await addFavorite(handle.db, (await getStation(handle.db, 'a'))!);
  await addListeningTime(handle.db, 'a', 60);
  await addListeningTime(handle.db, 'b', 90); // listened to before this version: no snapshot
  handle.directory.setMirror('mirror', [rawStation({ stationuuid: 'z', name: 'Zeta' })]);
  await handle.sync.refresh();

  const db = handle.reopen();
  await prepareDatabase(db);

  expect(await listMostPlayed(db)).toEqual([expect.objectContaining({ uuid: 'a', name: 'Radio a' })]);
});
