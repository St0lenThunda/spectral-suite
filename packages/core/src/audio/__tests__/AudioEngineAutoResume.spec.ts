import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AudioEngine } from '../AudioEngine';

function createMockStream(active = true): MediaStream {
  const track = {
    label: 'Built-in Microphone',
    readyState: active ? 'live' : 'ended',
    stop: vi.fn(),
    getSettings: () => ({ deviceId: 'default' }),
  };

  return {
    id: 'mock-stream',
    active,
    getTracks: () => [track],
    getAudioTracks: () => [track],
  } as unknown as MediaStream;
}

function setVisibilityState(state: DocumentVisibilityState): void {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  });
}

describe('AudioEngine Mobile Auto-Resume (R4)', () => {
  beforeEach(async () => {
    await AudioEngine.getInstance().close();
    vi.clearAllMocks();

    setVisibilityState('visible');

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue(createMockStream(true)),
        enumerateDevices: vi.fn().mockResolvedValue([]),
      },
    });
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    await AudioEngine.getInstance().close();
    vi.restoreAllMocks();
  });

  it('registers visibilitychange and pointerdown listeners on init() and resumes when suspended', async () => {
    const addSpy = vi.spyOn(document, 'addEventListener');
    const engine = AudioEngine.getInstance();

    await engine.init();

    const ctx = engine.getContext()!;
    expect(ctx).not.toBeNull();
    (ctx as any).state = 'suspended';
    const resumeSpy = vi.spyOn(ctx, 'resume').mockResolvedValue(undefined);

    expect(addSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(addSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function), { passive: true });

    // Hidden visibilitychange should not resume
    setVisibilityState('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(resumeSpy).not.toHaveBeenCalled();

    // Visible visibilitychange should call resume()
    setVisibilityState('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(resumeSpy).toHaveBeenCalledTimes(1);

    // Running context should not call resume() again on visibilitychange
    (ctx as any).state = 'running';
    document.dispatchEvent(new Event('visibilitychange'));
    expect(resumeSpy).toHaveBeenCalledTimes(1);
  });

  it('registers listeners in initOutputOnly(), calls resume() on first pointerdown, and removes pointerdown afterwards', async () => {
    const addSpy = vi.spyOn(document, 'addEventListener');
    const removeSpy = vi.spyOn(document, 'removeEventListener');
    const engine = AudioEngine.getInstance();

    await engine.initOutputOnly();

    const ctx = engine.getContext()!;
    expect(ctx).not.toBeNull();
    expect(addSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(addSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function), { passive: true });

    // Simulate OS suspending context in the background
    (ctx as any).state = 'suspended';
    const resumeSpy = vi.spyOn(ctx, 'resume').mockResolvedValue(undefined);
    resumeSpy.mockClear();

    // First pointerdown triggers resume() and removes the pointerdown listener
    document.dispatchEvent(new Event('pointerdown'));
    expect(resumeSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function));

    // Second pointerdown must NOT trigger resume() again even if suspended again
    (ctx as any).state = 'suspended';
    document.dispatchEvent(new Event('pointerdown'));
    expect(resumeSpy).toHaveBeenCalledTimes(1);
  });

  it('does not attach duplicate listeners when initOutputOnly() or init() runs while active', async () => {
    const addSpy = vi.spyOn(document, 'addEventListener');
    const engine = AudioEngine.getInstance();

    await engine.initOutputOnly();
    await engine.initOutputOnly();

    const visCalls = addSpy.mock.calls.filter(([event]) => event === 'visibilitychange');
    const pointerCalls = addSpy.mock.calls.filter(([event]) => event === 'pointerdown');

    expect(visCalls).toHaveLength(1);
    expect(pointerCalls).toHaveLength(1);
  });

  it('cleans up visibilitychange and pointerdown listeners on close()', async () => {
    const removeSpy = vi.spyOn(document, 'removeEventListener');
    const engine = AudioEngine.getInstance();

    await engine.initOutputOnly();
    const ctx = engine.getContext()!;
    const resumeSpy = vi.spyOn(ctx, 'resume').mockResolvedValue(undefined);
    resumeSpy.mockClear();

    await engine.close();

    expect(removeSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function));

    // Events fired after close() must not invoke resume()
    setVisibilityState('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    document.dispatchEvent(new Event('pointerdown'));
    expect(resumeSpy).not.toHaveBeenCalled();
  });

  it('cleans up listeners when init() fails during media acquisition', async () => {
    const removeSpy = vi.spyOn(document, 'removeEventListener');
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockRejectedValue(new Error('Permission denied')),
        enumerateDevices: vi.fn().mockResolvedValue([]),
      },
    });

    const engine = AudioEngine.getInstance();
    await expect(engine.init()).rejects.toThrow('Permission denied');

    expect(engine.initialized).toBe(false);
    expect(engine.getContext()).toBeNull();
    expect(removeSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function));
  });

  it('handles resume() rejections gracefully without unhandled errors', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const engine = AudioEngine.getInstance();

    await engine.init();
    const ctx = engine.getContext()!;
    (ctx as any).state = 'suspended';
    const resumeSpy = vi
      .spyOn(ctx, 'resume')
      .mockRejectedValueOnce(new Error('NotAllowedError'))
      .mockRejectedValueOnce(new Error('NotAllowedError'));

    try {
      setVisibilityState('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      document.dispatchEvent(new Event('pointerdown'));

      await Promise.resolve();
      await Promise.resolve();

      expect(warnSpy).toHaveBeenCalledTimes(2);
    } finally {
      resumeSpy.mockResolvedValue(undefined);
    }
  });

  it('handles non-DOM / SSR environments safely when document is undefined', async () => {
    vi.stubGlobal('document', undefined);

    const engine = AudioEngine.getInstance();
    await expect(engine.initOutputOnly()).resolves.toBeUndefined();
    expect(engine.initialized).toBe(true);
    await expect(engine.close()).resolves.toBeUndefined();
    expect(engine.initialized).toBe(false);
  });

  it('transitions cleanly from initOutputOnly() to init() without unawaited close() clobbering the new AudioContext', async () => {
    const engine = AudioEngine.getInstance();
    await engine.initOutputOnly();
    expect(engine.initialized).toBe(true);
    expect(engine.outputOnly).toBe(true);

    await engine.init();

    expect(engine.initialized).toBe(true);
    expect(engine.outputOnly).toBe(false);
    expect(engine.getContext()).not.toBeNull();
  });

  it('cleans up AudioContext and auto-resume listeners when initOutputOnly() rejects during suspended resume()', async () => {
    const removeSpy = vi.spyOn(document, 'removeEventListener');
    const closeSpy = vi.fn().mockResolvedValue(undefined);
    const resumeSpy = vi.fn().mockRejectedValue(new Error('NotAllowedError'));

    vi.stubGlobal('AudioContext', class {
      state = 'suspended';
      currentTime = 0;
      resume = resumeSpy;
      close = closeSpy;
      createGain = () => ({ gain: { value: 1, setTargetAtTime: vi.fn() }, connect: vi.fn(), disconnect: vi.fn() });
      createAnalyser = () => ({ fftSize: 2048, frequencyBinCount: 1024, connect: vi.fn(), disconnect: vi.fn() });
      createMediaStreamSource = () => ({ connect: vi.fn(), disconnect: vi.fn() });
    });

    const engine = AudioEngine.getInstance();
    await expect(engine.initOutputOnly()).rejects.toThrow('NotAllowedError');

    expect(engine.initialized).toBe(false);
    expect(engine.getContext()).toBeNull();
    expect(removeSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function));
  });

  it('re-attaches listeners and resumes across rapid awaited initOutputOnly() -> close() -> init() -> visibilitychange -> pointerdown', async () => {
    const engine = AudioEngine.getInstance();
    await engine.initOutputOnly();
    await engine.close();
    await engine.init();

    const ctx = engine.getContext()!;
    expect(ctx).not.toBeNull();
    (ctx as any).state = 'suspended';
    const resumeSpy = vi.spyOn(ctx, 'resume').mockResolvedValue(undefined);
    resumeSpy.mockClear();

    setVisibilityState('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    document.dispatchEvent(new Event('pointerdown'));

    expect(resumeSpy).toHaveBeenCalledTimes(2);
  });
});
