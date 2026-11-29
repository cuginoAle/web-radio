import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { StationRowContainer } from '@/components/StationRowContainer';
import { getStation, listStationUuids } from '@/db/queries/stations';
import { listFavoriteUuids } from '@/db/queries/favorites';
import { rawStation } from '@test/fixtures/radioBrowserStation';
import { startTestApp } from '@test/ui/startTestApp';

const catalog = [
  rawStation({ stationuuid: 'a', name: 'Alfa Radio', tags: 'jazz', country: 'Italy' }),
  rawStation({ stationuuid: 'b', name: 'Beta Radio', tags: 'jazz', lastcheckok: 0 }),
  rawStation({ stationuuid: 'c', name: 'Gamma Radio', tags: 'jazz', country: 'Italy', bitrate: 0 }),
];

async function setup(uuid = 'a', hideFavorite = false) {
  const app = await startTestApp(catalog);
  const station = (await getStation(app.db, uuid))!;
  await render(<StationRowContainer station={station} loadUuids={() => listStationUuids(app.db, {})} hideFavorite={hideFavorite} />);
  return app;
}

const ALFA = 'Alfa Radio, 320 kbps · jazz · Italy';
const buttonLabels = () => screen.getAllByRole('button').map((b) => b.props.accessibilityLabel);

it('shows the real data of the station', async () => {
  await setup();
  expect(screen.getByText('Alfa Radio')).toBeOnTheScreen();
  expect(screen.getByText('320 kbps · jazz · Italy')).toBeOnTheScreen();
});

it('leaves the bitrate out when the directory does not know it', async () => {
  await setup('c');
  expect(screen.getByText('jazz · Italy')).toBeOnTheScreen();
});

it('warns when the last directory check failed, also to TalkBack', async () => {
  await setup('b');
  expect(screen.getByText('Last check failed')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Play Beta Radio, 320 kbps · jazz · The United States Of America, Last check failed' })).toBeOnTheScreen();
});

it('tapping the row starts the station with its list frozen, then the same tap pauses', async () => {
  const { player, state } = await setup();

  await fireEvent.press(screen.getByRole('button', { name: `Play ${ALFA}` }));
  await waitFor(() => expect(state().player.status).toBe('loading'));
  expect(state().player).toMatchObject({ canNext: true, canPrevious: false });

  await act(async () => player.emitPlaying());
  await fireEvent.press(await screen.findByRole('button', { name: `Pause ${ALFA}` }));
  expect(state().player.status).toBe('paused');
});

it('has no play button of its own: the row and the heart are the only buttons', async () => {
  await setup();
  expect(buttonLabels()).toEqual([`Play ${ALFA}`, 'Add to favourites']);
});

it('hides the heart when asked', async () => {
  await setup('a', true);
  expect(buttonLabels()).toEqual([`Play ${ALFA}`]);
});

it('the heart adds and removes the favorite, on screen and on disk', async () => {
  const { db } = await setup();

  await fireEvent.press(screen.getByRole('button', { name: 'Add to favourites' }));
  await waitFor(async () => expect(await listFavoriteUuids(db)).toEqual(['a']));

  await fireEvent.press(await screen.findByRole('button', { name: 'Remove from favourites' }));
  await waitFor(async () => expect(await listFavoriteUuids(db)).toEqual([]));
});
