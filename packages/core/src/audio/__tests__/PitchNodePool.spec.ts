import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../worklets/pitch-processor.ts?worker&url', () => ({
  default: '/mock-pitch-processor.js',
}));

import { PitchNodePool, poolPitch, poolClarity, poolVolume } from '../PitchNodePool';

describe('PitchNodePool', () => {
  let mockContext: any;
  let mockAnalyser: any;
  let mockWorkletNode: any;

  beforeEach(() => {
    vi.useFakeTimers();

    mockWorkletNode = {
      port: {
        onmessage: null as ((e: MessageEvent) => void) | null,
        postMessage: vi.fn(),
      },
      connect: vi.fn(),
      disconnect: vi.fn(),
    };

    (globalThis as any).AudioWorkletNode = vi.fn(function () {
      return mockWorkletNode;
    });

    mockContext = {
      destination: {},
      audioWorklet: {
        addModule: vi.fn().mockResolvedValue(undefined),
      },
    };

    mockAnalyser = {
      connect: vi.fn(),
      disconnect: vi.fn(),
    };
  });

  afterEach(() => {
    // Ensure refCount drops to 0 and cleanup timer completes
    while (PitchNodePool.getStatus().refCount > 0) {
      PitchNodePool.release();
    }
    vi.advanceTimersByTime(2500);
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('acquires a shared worklet node, handles messages, and configures it', async () => {
    await PitchNodePool.acquire(mockContext, mockAnalyser);
    expect(PitchNodePool.getStatus().isActive).toBe(true);
    expect(PitchNodePool.getStatus().refCount).toBe(1);
    expect(mockAnalyser.connect).toHaveBeenCalledWith(mockWorkletNode);

    // Second acquire reuses the existing node
    await PitchNodePool.acquire(mockContext, mockAnalyser);
    expect(PitchNodePool.getStatus().refCount).toBe(2);
    expect((globalThis as any).AudioWorkletNode).toHaveBeenCalledTimes(1);

    // Port message updates shared refs
    mockWorkletNode.port.onmessage({ data: { pitch: 440, clarity: 0.98, volume: 0.4 } });
    expect(poolPitch.value).toBe(440);
    expect(poolClarity.value).toBe(0.98);
    expect(poolVolume.value).toBe(0.4);

    // Configure forwards message to worklet port
    PitchNodePool.configure({ lowPass: true, downsample: 2 });
    expect(mockWorkletNode.port.postMessage).toHaveBeenCalledWith({
      type: 'config',
      lowPass: true,
      downsample: 2,
    });
  });

  it('cancels scheduled cleanup if re-acquired within the 2s grace period', async () => {
    await PitchNodePool.acquire(mockContext, mockAnalyser);
    PitchNodePool.release();
    expect(PitchNodePool.getStatus().refCount).toBe(0);

    vi.advanceTimersByTime(1000);
    expect(PitchNodePool.getStatus().isActive).toBe(true);

    // Re-acquire cancels pending cleanup
    await PitchNodePool.acquire(mockContext, mockAnalyser);
    vi.advanceTimersByTime(2000);
    expect(PitchNodePool.getStatus().isActive).toBe(true);
    expect(mockWorkletNode.disconnect).not.toHaveBeenCalled();
  });

  it('disconnects node and resets state after 2s grace period when released', async () => {
    await PitchNodePool.acquire(mockContext, mockAnalyser);
    PitchNodePool.release();

    vi.advanceTimersByTime(2000);
    expect(PitchNodePool.getStatus().isActive).toBe(false);
    expect(mockWorkletNode.disconnect).toHaveBeenCalled();
    expect(poolPitch.value).toBeNull();
    expect(poolVolume.value).toBe(0);
  });
});
