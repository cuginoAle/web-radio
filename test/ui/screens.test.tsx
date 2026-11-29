import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus, Dimensions } from 'react-native';

import { getStation } from '@/db/queries/stations';
import type { Db } from '@/db/types';
import { addFavorite } from '@/db/queries/favorites';
import { listSongHistory, recordSong, recordStationPlay } from '@/db/queries/history';
import { addListeningTime } from '@/db/queries/listeningTime';
import { isUpdateCheckEnabled } from '@/db/queries/updateCheck';
import { MiniPlayer } from '@/components/MiniPlayer';
import { toSnapshot } from '@/helpers/player/toSnapshot';
import { CatalogScreen } from '@/screens/catalog';
import { DiscoverScreen } from '@/screens/discover';
import { FavoritesScreen } from '@/screens/favorites';
import { PlayerScreen } from '@/screens/player';
import { SearchScreen } from '@/screens/search';
import { SongScreen } from '@/screens/song';
import { WelcomeScreen } from '@/screens/welcome';
import { loadCatalogState } from '@/services/catalog-sync/loadCatalogState';
import { router } from '@test/fakes/fakeRouter';
import { rawStations } from '@test/fakes/fakeDirectory';
import { rawStation } from '@test/fixtures/radioBrowserStation';
import { startTestApp } from '@test/ui/startTestApp';

jest.mock('expo-router', () => jest.requireActual('@test/fakes/fakeRouter'));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.2.3' } } }));

const radio = (uuid: string, name: string, tags = 'jazz') => rawStation({ stationuuid: uuid, name, tags, country: 'Italy' });

beforeEach(() => jest.clearAllMocks());

const NO_ANSWER = 'No, I use Obtainium or update by hand';
const answerUpdateQuestion = (answer: string) => fireEvent.press(screen.getByRole('button', { name: answer }));

describe('Welcome (no local catalog)', () => {
  it.each([
    ['Yes', true],
    [NO_ANSWER, false],
  ])('asks about update checks once; "%s" is stored', async (answer, expected) => {
    const { db } = await startTestApp();
    await render(<WelcomeScreen />);
    expect(screen.getByText('Check for new versions when I open NoSpyFi? It contacts GitHub.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Download catalogue' })).toBeNull();

    await answerUpdateQuestion(answer);

    expect(await screen.findByRole('button', { name: 'Download catalogue' })).toBeOnTheScreen();
    expect(screen.queryByText(/contacts GitHub/)).toBeNull();
    expect(await isUpdateCheckEnabled(db)).toBe(expected);
  });

  it('asks before downloading and explains that Internet is needed', async () => {
    const { directory } = await startTestApp();
    await render(<WelcomeScreen />);
    await answerUpdateQuestion(NO_ANSWER);
    expect(await screen.findByRole('button', { name: 'Download catalogue' })).toBeOnTheScreen();
    expect(screen.getByText(/internet connection/)).toBeOnTheScreen();
    expect(directory.pages).toEqual([]);
  });

  it('downloads on request and activates the catalog', async () => {
    const { directory, state } = await startTestApp();
    directory.setMirror('mirror', rawStations(3));
    await render(<WelcomeScreen />);
    await answerUpdateQuestion(NO_ANSWER);

    await fireEvent.press(await screen.findByRole('button', { name: 'Download catalogue' }));

    await waitFor(() => expect(state().catalog.stationCount).toBe(3));
  });

  it('shows real progress and can be cancelled, without inventing stations', async () => {
    const { directory } = await startTestApp();
    directory.setMirror('mirror', rawStations(1500));
    directory.beforePage((_m, offset, signal) =>
      offset >= 1000 ? new Promise((_, reject) => signal?.addEventListener('abort', () => reject(new Error('x')))) : undefined,
    );
    await render(<WelcomeScreen />);
    await answerUpdateQuestion(NO_ANSWER);
    await fireEvent.press(await screen.findByRole('button', { name: 'Download catalogue' }));

    expect(await screen.findByText('1000 stations received')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByText('Catalogue unavailable')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeOnTheScreen();
  });

  it('offers a retry when the download fails', async () => {
    const { directory } = await startTestApp();
    directory.setMirror('mirror', new TypeError('offline'));
    await render(<WelcomeScreen />);
    await answerUpdateQuestion(NO_ANSWER);
    await fireEvent.press(await screen.findByRole('button', { name: 'Download catalogue' }));
    expect(await screen.findByText('Catalogue unavailable')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeOnTheScreen();
  });
});

describe('Discover', () => {
  const catalog = [radio('a', 'Alfa'), radio('b', 'Beta'), radio('c', 'Gamma'), radio('d', 'Delta')];
  const played = async (db: Db, uuid: string) => recordStationPlay(db, toSnapshot((await getStation(db, uuid))!));
  const tab = (name: string) => screen.getByRole('tab', { name });
  const row = (name: string) => `Play ${name}, 320 kbps · jazz · Italy`;
  const rowLabels = () => screen.getAllByRole('button', { name: /^Play / }).map((b) => b.props.accessibilityLabel);
  const songLabels = () => screen.getAllByRole('button', { name: /, (Alfa|Beta)$/ }).map((b) => b.props.accessibilityLabel);
  const noHeart = () => expect(screen.queryByRole('button', { name: /favourites/ })).toBeNull();

  it('opens on Most played: the most listened stations, favourite or not, and no tags', async () => {
    const { db, state } = await startTestApp(catalog);
    for (const [uuid, seconds] of [['a', 25], ['b', 90], ['c', 60], ['d', 10]] as const) await addListeningTime(db, uuid, seconds);
    await render(<DiscoverScreen />);

    await screen.findByRole('button', { name: row('Beta') });
    expect(tab('Most played')).toBeSelected();
    expect(tab('History')).not.toBeSelected();
    expect(rowLabels()).toEqual([row('Beta'), row('Gamma'), row('Alfa')]); // Delta: under 20 s
    noHeart();
    expect(screen.queryByText('Genres & tags')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: row('Gamma') }));
    await waitFor(() => expect(state().player.station?.uuid).toBe('c'));
    expect(state().player).toMatchObject({ canPrevious: true, canNext: true });
  });

  it('re-reads the lists every 20 s while on screen, not in the background', async () => {
    // AppState is a jest-expo mock: tell every listener registered so far.
    const appState = (state: AppStateStatus) =>
      act(async () => jest.mocked(AppState.addEventListener).mock.calls.forEach(([, listener]) => listener(state)));
    const { db } = await startTestApp(catalog);
    await addListeningTime(db, 'a', 30);
    jest.useFakeTimers();
    try {
      await render(<DiscoverScreen />);
      await screen.findByRole('button', { name: row('Alfa') });

      await addListeningTime(db, 'b', 60);
      await act(async () => jest.advanceTimersByTime(19_000));
      expect(rowLabels()).toEqual([row('Alfa')]);
      await act(async () => jest.advanceTimersByTime(1_000));
      await waitFor(() => expect(rowLabels()).toEqual([row('Beta'), row('Alfa')]));

      await appState('background');
      await addListeningTime(db, 'c', 120);
      await act(async () => jest.advanceTimersByTime(60_000));
      expect(rowLabels()).toEqual([row('Beta'), row('Alfa')]);

      await appState('active');
      await waitFor(() => expect(rowLabels()).toEqual([row('Gamma'), row('Beta'), row('Alfa')]));
    } finally {
      jest.useRealTimers();
    }
  });

  it('explains an empty tab instead of hiding it', async () => {
    await startTestApp(catalog);
    await render(<DiscoverScreen />);
    expect(await screen.findByText('Nothing played yet')).toBeOnTheScreen();

    await fireEvent.press(tab('History'));
    expect(await screen.findByText('No history yet')).toBeOnTheScreen();
  });

  it('History lists the latest stations, then the latest songs with their station', async () => {
    const { db, state } = await startTestApp(catalog);
    await played(db, 'b');
    await played(db, 'a');
    await recordSong(db, 'b', 'Miles Davis - So What', '2026-11-29T10:24:00.000Z');
    await recordSong(db, 'a', 'Nina Simone - Sinnerman', '2026-11-29T10:24:00.000Z');
    await recordSong(db, 'b', 'Chet Baker - Almost Blue', '2026-11-29T10:24:00.000Z');
    await render(<DiscoverScreen />);

    await fireEvent.press(tab('History'));
    await screen.findByRole('header', { name: 'Songs' });
    expect(tab('History')).toBeSelected();
    expect(rowLabels()).toEqual([row('Alfa'), row('Beta')]);
    expect(songLabels()).toEqual(['Chet Baker - Almost Blue, Beta', 'Nina Simone - Sinnerman, Alfa', 'Miles Davis - So What, Beta']);
    noHeart();
  });

  it('a song opens its details instead of playing, even while its station is on air', async () => {
    const { db, state } = await startTestApp(catalog);
    await played(db, 'a');
    await recordSong(db, 'a', 'Nina Simone - Sinnerman', '2026-11-29T10:24:00.000Z');
    const [song] = await listSongHistory(db);
    await render(<DiscoverScreen />);
    await fireEvent.press(tab('History'));
    await fireEvent.press(await screen.findByRole('button', { name: row('Alfa') }));
    await waitFor(() => expect(state().player.status).toBe('loading'));

    await fireEvent.press(screen.getByRole('button', { name: 'Nina Simone - Sinnerman, Alfa' }));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/song/[id]', params: { id: String(song.id) } });
    expect(state().player.status).toBe('loading');
  });

  it('a station in History plays among the history stations', async () => {
    const { db, state } = await startTestApp(catalog);
    await played(db, 'c');
    await played(db, 'a');
    await render(<DiscoverScreen />);
    await fireEvent.press(tab('History'));

    await fireEvent.press(await screen.findByRole('button', { name: row('Alfa') }));
    await waitFor(() => expect(state().player.station?.uuid).toBe('a'));
    expect(state().player).toMatchObject({ canPrevious: false, canNext: true });
  });

  it.each([
    ['compact', null],
    ['three-column', { width: 1280, height: 800, scale: 2, fontScale: 1 }],
  ])('shows the NoSpyFi logo instead of a title in the %s layout', async (_, window) => {
    await startTestApp(catalog);
    if (window) jest.spyOn(Dimensions, 'get').mockReturnValue(window);
    await render(<DiscoverScreen />);
    expect(await screen.findByText('Nothing played yet')).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'NoSpyFi' })).toBeOnTheScreen();
    expect(screen.queryByText('RADIO')).toBeNull();
    jest.restoreAllMocks();
  });

  it('links to the catalog section', async () => {
    await startTestApp(catalog);
    await render(<DiscoverScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'About NoSpyFi' }));
    expect(router.push).toHaveBeenCalledWith('/catalog');
  });
});

describe('Search', () => {
  const catalog = [radio('a', 'Café Jazz', 'jazz'), radio('b', 'Café Soul', 'soul'), radio('c', 'Rock FM', 'rock')];

  it('filters by name, ignoring accents, and combines with the selected tag', async () => {
    const { state } = await startTestApp(catalog);
    await render(<SearchScreen />);
    await fireEvent.changeText(screen.getByLabelText('Search by name'), 'cafe');
    expect(await screen.findByText('Café Soul')).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByText('Rock FM')).toBeNull());

    await fireEvent.press(await screen.findByRole('button', { name: 'jazz' }));
    await waitFor(() => expect(screen.queryByText('Café Soul')).toBeNull());
    expect(screen.getByText('Café Jazz')).toBeOnTheScreen();
    expect(state().searchQuery).toBe('cafe');
  });

  it('tells "no radio found" apart from a database error', async () => {
    const { db } = await startTestApp(catalog);
    await render(<SearchScreen />);
    await fireEvent.changeText(screen.getByLabelText('Search by name'), 'zzz');
    expect(await screen.findByText('No stations found')).toBeOnTheScreen();

    const spy = jest.spyOn(db, 'getAllAsync').mockRejectedValue(new Error('disk'));
    await fireEvent.changeText(screen.getByLabelText('Search by name'), 'yyy');
    expect(await screen.findByText('Database error')).toBeOnTheScreen();
    expect(screen.queryByText('No stations found')).toBeNull();

    spy.mockRestore();
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No stations found')).toBeOnTheScreen();
  });

  it('clears the query', async () => {
    const { state } = await startTestApp(catalog);
    await render(<SearchScreen />);
    await fireEvent.changeText(screen.getByLabelText('Search by name'), 'cafe');
    await fireEvent.press(await screen.findByRole('button', { name: 'Clear search' }));
    expect(state().searchQuery).toBe('');
  });
});

describe('Song details', () => {
  const catalog = [radio('a', 'Alfa'), radio('b', 'Beta')];
  const played = async (db: Db, uuid: string) => recordStationPlay(db, toSnapshot((await getStation(db, uuid))!));
  const openSong = async (db: Db, text: string) => {
    const song = (await listSongHistory(db)).find((s) => s.text === text)!;
    await render(<SongScreen id={song.id} />);
  };

  it('shows the whole song, its station and when it was first announced', async () => {
    const { db } = await startTestApp(catalog);
    await played(db, 'a');
    await recordSong(db, 'a', 'Nina Simone - Sinnerman (Live at the Village Gate, 1961)', '2026-11-29T10:24:00.000Z');
    await openSong(db, 'Nina Simone - Sinnerman (Live at the Village Gate, 1961)');

    expect(await screen.findByRole('header', { name: 'Song' })).toBeOnTheScreen();
    expect(screen.getByText('Nina Simone - Sinnerman (Live at the Village Gate, 1961)')).toBeOnTheScreen();
    expect(screen.getByText('Alfa')).toBeOnTheScreen();
    expect(screen.getByText(/2026.*24|24.*2026/)).toBeOnTheScreen(); // locale and time zone vary: year and minute do not
  });

  it('says so when a song kept from before times were recorded has none', async () => {
    const { db } = await startTestApp(catalog);
    await played(db, 'a');
    await db.runAsync("INSERT INTO song_history (uuid, text) VALUES ('a', 'Miles Davis - So What')", []);
    await openSong(db, 'Miles Davis - So What');

    expect(await screen.findByText('Time not recorded')).toBeOnTheScreen();
  });

  it('plays its station with previous / next over the stations of the songs, then pauses it', async () => {
    const { db, player, state } = await startTestApp(catalog);
    await played(db, 'b');
    await played(db, 'a');
    await recordSong(db, 'b', 'Miles Davis - So What', '2026-11-29T10:00:00.000Z');
    await recordSong(db, 'a', 'Nina Simone - Sinnerman', '2026-11-29T10:10:00.000Z');
    await recordSong(db, 'b', 'Chet Baker - Almost Blue', '2026-11-29T10:20:00.000Z');
    await openSong(db, 'Nina Simone - Sinnerman');

    // The songs' stations, each once, newest first: Beta, Alfa.
    await fireEvent.press(await screen.findByRole('button', { name: 'Play Alfa' }));
    await waitFor(() => expect(state().player.station?.uuid).toBe('a'));
    expect(state().player).toMatchObject({ canPrevious: true, canNext: false });

    await act(async () => player.emitPlaying());
    await fireEvent.press(await screen.findByRole('button', { name: 'Pause Alfa' }));
    expect(state().player.status).toBe('paused');
  });

  it('a song that has left the twenty says so', async () => {
    await startTestApp(catalog);
    await render(<SongScreen id={999} />);

    expect(await screen.findByText('This song is no longer in your history.')).toBeOnTheScreen();
  });
});

describe('Favorites', () => {
  it('when empty explains and links to Discover', async () => {
    await startTestApp([radio('a', 'Alfa')]);
    await render(<FavoritesScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Go to Discover' }));
    expect(router.navigate).toHaveBeenCalledWith('/');
  });

  it('lists favorites and drops one as soon as the heart is pressed', async () => {
    const { db } = await startTestApp([radio('a', 'Alfa')]);
    await addFavorite(db, (await getStation(db, 'a'))!);
    await loadCatalogState();
    await render(<FavoritesScreen />);

    expect(await screen.findByText('Alfa')).toBeOnTheScreen();
    expect(screen.getByText('1 favourite')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Remove from favourites' }));
    await waitFor(() => expect(screen.queryByText('Alfa')).toBeNull());
  });

  it('keeps a favorite that left the catalog, with a notice and "Try anyway"', async () => {
    const { db, directory, sync, state } = await startTestApp([radio('a', 'Alfa'), radio('b', 'Beta')]);
    await addFavorite(db, (await getStation(db, 'a'))!);
    directory.setMirror('mirror', [radio('b', 'Beta')]);
    await sync.refresh();
    await loadCatalogState();
    await render(<FavoritesScreen />);

    expect(await screen.findByText(/Not in the updated catalogue/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /^Play Alfa, .*Not in the updated catalogue · Try anyway$/ }));
    await waitFor(() => expect(state().player.station?.uuid).toBe('a'));
    expect(state().player).toMatchObject({ canNext: false, canPrevious: false });
  });
});

describe('About NoSpyFi', () => {
  it('titles the modal and shows the installed version apart from the catalogue', async () => {
    await startTestApp(rawStations(2));
    await render(<CatalogScreen />);
    expect(screen.getByRole('header', { name: 'About NoSpyFi' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'App updates' })).toBeOnTheScreen();
    expect(screen.getByText('Version 1.2.3')).toBeOnTheScreen();
  });

  it('has the update check off by default and persists the switch', async () => {
    const { db } = await startTestApp(rawStations(2));
    await render(<CatalogScreen />);
    const toggle = await screen.findByRole('switch', { name: 'Check for updates' });
    expect(toggle).toHaveProp('value', false);

    await fireEvent(toggle, 'valueChange', true);
    await waitFor(async () => expect(await isUpdateCheckEnabled(db)).toBe(true));
    expect(screen.getByRole('switch', { name: 'Check for updates' })).toHaveProp('value', true);

    await fireEvent(screen.getByRole('switch', { name: 'Check for updates' }), 'valueChange', false);
    await waitFor(async () => expect(await isUpdateCheckEnabled(db)).toBe(false));
  });
});

describe('Catalog section', () => {
  it('shows count and last success, and refreshes with a discreet confirmation', async () => {
    const { directory, state } = await startTestApp(rawStations(2));
    await render(<CatalogScreen />);
    expect(screen.getByText('2 stations stored on this device')).toBeOnTheScreen();
    expect(screen.getByText(/a few tens of MB/)).toBeOnTheScreen();

    directory.setMirror('mirror', rawStations(5));
    await fireEvent.press(screen.getByRole('button', { name: 'Refresh catalogue' }));

    expect(await screen.findByText('Catalogue updated')).toBeOnTheScreen();
    expect(state().catalog.stationCount).toBe(5);
    expect(screen.getByText('5 stations stored on this device')).toBeOnTheScreen();
  });

  it('an error keeps the copy and offers a retry', async () => {
    const { directory } = await startTestApp(rawStations(2));
    await render(<CatalogScreen />);
    directory.setMirror('mirror', new TypeError('offline'));
    await fireEvent.press(screen.getByRole('button', { name: 'Refresh catalogue' }));

    expect(await screen.findByRole('button', { name: 'Retry' })).toBeOnTheScreen();
    expect(screen.getByText('2 stations stored on this device')).toBeOnTheScreen();
  });
});

it.each([
  ['Search', SearchScreen, 'Search'],
  ['Favorites', FavoritesScreen, 'Your stations'],
])('%s shows the NoSpyFi logo instead of its title', async (_, Screen, title) => {
  await startTestApp([radio('a', 'Alfa')]);
  await render(<Screen />);
  expect(await screen.findByRole('image', { name: 'NoSpyFi' })).toBeOnTheScreen();
  expect(screen.queryByText(title)).toBeNull();
});

describe('Mini-player', () => {
  it('shows what the stream announces while playing, and the status otherwise', async () => {
    const { db, audio, player } = await startTestApp([radio('a', 'Alfa')]);
    const alfa = toSnapshot((await getStation(db, 'a'))!);
    await render(<MiniPlayer />);
    await act(async () => audio.play(alfa, { uuids: ['a'], index: 0 }));
    await act(async () => {
      player.emitPlaying();
      player.emitTitle('Miles Davis - So What');
    });
    expect(screen.getByText('Miles Davis - So What')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByText('Paused')).toBeOnTheScreen();
    expect(screen.queryByText('Miles Davis - So What')).toBeNull();
  });
});

describe('Full player route', () => {
  it('stays open in portrait: there is no room for three columns', async () => {
    await startTestApp();
    jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 411, height: 915, scale: 2.6, fontScale: 1 });
    await render(<PlayerScreen />);
    await act(async () => {});
    expect(router.back).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it('shows what the stream announces under the station name', async () => {
    const { db, audio, player } = await startTestApp([radio('a', 'Alfa')]);
    jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 411, height: 915, scale: 2.6, fontScale: 1 });
    await render(<PlayerScreen />);
    await act(async () => audio.play(toSnapshot((await getStation(db, 'a'))!), { uuids: ['a'], index: 0 }));
    await act(async () => {
      player.emitPlaying();
      player.emitTitle('Miles Davis - So What');
    });
    expect(screen.getByText('Miles Davis - So What')).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  it('closes itself in landscape, even on a short car box: the side panel takes over', async () => {
    await startTestApp();
    jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 1024, height: 552, scale: 1, fontScale: 1 });
    await render(<PlayerScreen />);
    await act(async () => {});
    expect(router.back).toHaveBeenCalled();
    jest.restoreAllMocks();
  });
});
