import { createAudioSession } from '@/services/audio/createAudioSession';
import { trackSongs } from '@/services/audio/trackSongs';
import type { StationSnapshot } from '@/services/audio/types';
import { createGlobalStore } from '@/state/global-state';
import { FakeAudioPlayer } from '@test/fakes/fakeAudioPlayer';

const station = (uuid: string): StationSnapshot => ({
  uuid,
  name: `Radio ${uuid}`,
  streamUrl: `https://stream.example/${uuid}`,
  favicon: null,
  subtitle: '',
});

function setup() {
  const player = new FakeAudioPlayer();
  const store = createGlobalStore();
  const session = createAudioSession({ player, store, resolveStation: async () => null });
  const saved: string[] = [];
  trackSongs(store, (uuid, text) => saved.push(`${text} @ ${uuid}`));
  return { player, session, saved };
}

it('records what an audible station announces, with that station', () => {
  const { player, session, saved } = setup();
  session.play(station('a'), { uuids: ['a', 'b'], index: 0 });
  player.emitPlaying();
  player.emitTitle('Miles Davis - So What');
  player.emitTitle('Nina Simone - Sinnerman');

  expect(saved).toEqual(['Miles Davis - So What @ a', 'Nina Simone - Sinnerman @ a']);
});

it('records a title announced while loading only once the station is audible', () => {
  const { player, session, saved } = setup();
  session.play(station('a'), { uuids: ['a'], index: 0 });
  player.emitTitle('Miles Davis - So What');
  expect(saved).toEqual([]);

  player.emitPlaying();
  expect(saved).toEqual(['Miles Davis - So What @ a']);
});

it('ignores silence, pauses and a dropout repeating the same title', () => {
  const { player, session, saved } = setup();
  session.play(station('a'), { uuids: ['a'], index: 0 });
  player.emitPlaying();
  player.emitTitle('  ');
  player.emitTitle('Miles Davis - So What');
  player.emit({ isBuffering: true });
  player.emitPlaying();
  session.pause();
  session.resume();
  player.emitPlaying();

  expect(saved).toEqual(['Miles Davis - So What @ a']);
});

it('records the same title again when another station announces it', () => {
  const { player, session, saved } = setup();
  session.play(station('a'), { uuids: ['a', 'b'], index: 0 });
  player.emitPlaying();
  player.emitTitle('Same - Song');
  session.play(station('b'), { uuids: ['a', 'b'], index: 1 });
  player.emitPlaying();
  player.emitTitle('Same - Song');

  expect(saved).toEqual(['Same - Song @ a', 'Same - Song @ b']);
});
