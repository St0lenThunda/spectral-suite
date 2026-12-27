import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { AudioEngine } from '../AudioEngine';
import { useAudioEngine } from '../useAudioEngine';

describe('AudioEngine Loopback & Output-Only Fallback', () => {
  beforeEach(async () => {
    setActivePinia(createPinia());
    await AudioEngine.getInstance().close();
    vi.restoreAllMocks();
  });

  it('detects virtual loopback driver labels accurately', () => {
    expect(AudioEngine.isVirtualLoopbackLabel('BlackHole 2ch')).toBe(true);
    expect(AudioEngine.isVirtualLoopbackLabel('Loopback Audio')).toBe(true);
    expect(AudioEngine.isVirtualLoopbackLabel('VB-Audio Virtual Cable')).toBe(true);
    expect(AudioEngine.isVirtualLoopbackLabel('Built-in Microphone')).toBe(false);
    expect(AudioEngine.isVirtualLoopbackLabel(undefined)).toBe(false);
  });

  it('initializes output-only mode with a valid AudioContext and AnalyserNode', async () => {
    const engine = AudioEngine.getInstance();
    await engine.initOutputOnly();

    expect(engine.initialized).toBe(true);
    expect(engine.outputOnly).toBe(true);
    expect(engine.isLoopbackActive).toBe(false);
    expect(engine.getContext()).not.toBeNull();
    expect(engine.getAnalyser()).not.toBeNull();
  });

  it('falls back to output-only mode in useAudioEngine on NotFoundError', async () => {
    const notFoundErr = new DOMException('Requested device not found', 'NotFoundError');
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockRejectedValue(notFoundErr),
        enumerateDevices: vi.fn().mockResolvedValue([]),
      },
    });

    const audio = useAudioEngine();
    await audio.init();

    expect(audio.isInitialized.value).toBe(true);
    expect(audio.isOutputOnly.value).toBe(true);
    expect(audio.isLoopbackActive.value).toBe(false);
    expect(audio.error.value).toContain('output-only');
  });
});
