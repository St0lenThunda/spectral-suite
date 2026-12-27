import { describe, it, expect, vi, beforeEach } from 'vitest';

const songsMap = new Map<string, any>();
const transitionsList: any[] = [];

const makeStore = (name: string) => ({
  put: vi.fn(async (item: any) => {
    if (name === 'songs') songsMap.set(item.id, item);
    else transitionsList.push(item);
  }),
  get: vi.fn(async (id: string) => (name === 'songs' ? songsMap.get(id) : undefined)),
  clear: vi.fn(async () => {
    if (name === 'songs') songsMap.clear();
    else transitionsList.length = 0;
  }),
  getAll: vi.fn(async (_q?: any, limit?: number) => {
    const all = Array.from(songsMap.values());
    return limit ? all.slice(0, limit) : all;
  }),
  index: vi.fn((idxName: string) => ({
    getAll: vi.fn(async (val: string, limit?: number) => {
      if (name === 'songs') {
        const filtered = Array.from(songsMap.values()).filter((s) => s[idxName] === val);
        return limit ? filtered.slice(0, limit) : filtered;
      }
      return transitionsList.filter((t) => t[idxName] === val);
    }),
  })),
});

const mockDb = {
  count: vi.fn(async () => songsMap.size),
  transaction: vi.fn((storeNames: string | string[]) => {
    const names = Array.isArray(storeNames) ? storeNames : [storeNames];
    const stores: Record<string, any> = {};
    for (const n of names) stores[n] = makeStore(n);
    return {
      objectStore: (n: string) => stores[n],
      done: Promise.resolve(),
    };
  }),
};

vi.mock('idb', () => ({
  openDB: vi.fn(async () => mockDb),
}));

import { SongDatabase } from '../SongDatabase';

describe('SongDatabase', () => {
  beforeEach(async () => {
    songsMap.clear();
    transitionsList.length = 0;
    vi.clearAllMocks();
    await SongDatabase.init();
  });

  it('reports isImported correctly and imports/searches songs', async () => {
    expect(await SongDatabase.isImported()).toBe(false);

    await SongDatabase.importSongs([
      { id: '1', genre: 'rock', decade: '1990s', chords: ['C', 'G', 'Am', 'F'] } as any,
      { id: '2', genre: 'jazz', decade: '1960s', chords: ['Dm7', 'G7', 'Cmaj7'] } as any,
    ]);

    expect(await SongDatabase.isImported()).toBe(true);
    expect((await SongDatabase.getSong('1'))?.genre).toBe('rock');
    expect(await SongDatabase.search({ genre: 'jazz' })).toHaveLength(1);
    expect(await SongDatabase.search({ decade: '1990s' })).toHaveLength(1);
    expect(await SongDatabase.search({ limit: 1 })).toHaveLength(1);
  });

  it('imports and filters chord transitions by decade', async () => {
    await SongDatabase.importTransitions([
      { from: 'C', to: 'G', decade: '1990s', count: 10 } as any,
      { from: 'C', to: 'Am', decade: '1980s', count: 5 } as any,
    ]);

    expect(await SongDatabase.getTransitions('C')).toHaveLength(2);
    expect(await SongDatabase.getTransitions('C', '1990s')).toHaveLength(1);
  });

  it('updates metadata for existing songs and clears stores', async () => {
    await SongDatabase.importSongs([{ id: '1', genre: 'pop', decade: '2020s', chords: ['C'] } as any]);
    await SongDatabase.updateMetadata('1', { spotifyId: 'sp123' } as any);
    expect((await SongDatabase.getSong('1'))?.spotifyId).toBe('sp123');

    await SongDatabase.clear();
    expect(await SongDatabase.isImported()).toBe(false);
  });
});
