import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';

const registeredProcessors: Record<string, any> = {};

class MockAudioWorkletProcessor {
  port = {
    postMessage: vi.fn(),
    onmessage: null as ((e: MessageEvent) => void) | null,
  };
}

describe('AudioWorklet Processors', () => {
  beforeAll(async () => {
    (globalThis as any).AudioWorkletProcessor = MockAudioWorkletProcessor;
    (globalThis as any).registerProcessor = (name: string, ctor: any) => {
      registeredProcessors[name] = ctor;
    };
    (globalThis as any).sampleRate = 44100;
    (globalThis as any).currentTime = 1.25;

    await import('../worklets/pitch-processor');
    await import('../worklets/transient-processor');
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('PitchProcessor', () => {
    const feedSamples = (proc: any, totalSamples: number, fn: (i: number) => number) => {
      const blockSize = 128;
      for (let offset = 0; offset < totalSamples; offset += blockSize) {
        const block = new Float32Array(blockSize);
        for (let j = 0; j < blockSize; j++) {
          block[j] = fn(offset + j);
        }
        proc.process([[block]], [], {});
      }
    };

    it('detects 440 Hz sine wave and writes to SharedArrayBuffer', () => {
      const PitchProcessor = registeredProcessors['pitch-processor'];
      expect(PitchProcessor).toBeDefined();

      const shared = new Float32Array(3);
      const proc = new PitchProcessor({ processorOptions: { sharedBuffer: shared.buffer } });

      feedSamples(proc, 4096, (i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / 44100));

      expect(shared[0]).toBeGreaterThan(435);
      expect(shared[0]).toBeLessThan(445);
      expect(shared[1]).toBeGreaterThan(0.8);
      expect(shared[2]).toBeGreaterThan(0.3);
    });

    it('reports null pitch on silence via port.postMessage when no sharedBuffer is given', () => {
      const PitchProcessor = registeredProcessors['pitch-processor'];
      const proc = new PitchProcessor();

      feedSamples(proc, 4096, () => 0);

      expect(proc.port.postMessage).toHaveBeenCalled();
      const lastCall = proc.port.postMessage.mock.calls.at(-1)?.[0];
      expect(lastCall).toEqual({ pitch: null, clarity: 0, volume: 0 });
    });

    it('supports lowPass and downsample config updates via port.onmessage', () => {
      const PitchProcessor = registeredProcessors['pitch-processor'];
      const shared = new Float32Array(3);
      const proc = new PitchProcessor({ processorOptions: { sharedBuffer: shared.buffer } });

      proc.port.onmessage?.({ data: { type: 'config', lowPass: true, downsample: 2 } } as any);

      feedSamples(proc, 4096, (i) => 0.6 * Math.sin((2 * Math.PI * 110 * i) / 44100));

      expect(shared[0]).toBeGreaterThan(105);
      expect(shared[0]).toBeLessThan(115);
    });
  });

  describe('TransientProcessor', () => {
    it('calculates RMS energy every 512 samples and posts hardware time', () => {
      const TransientProcessor = registeredProcessors['transient-processor'];
      expect(TransientProcessor).toBeDefined();

      const proc = new TransientProcessor();
      // Empty input stays alive without posting
      expect(proc.process([], [], {})).toBe(true);
      expect(proc.port.postMessage).not.toHaveBeenCalled();

      // Feed 4 blocks of 128 samples (= 512) at constant amplitude 0.5
      const block = new Float32Array(128).fill(0.5);
      for (let b = 0; b < 4; b++) {
        proc.process([[block]], [], {});
      }

      expect(proc.port.postMessage).toHaveBeenCalledTimes(1);
      expect(proc.port.postMessage).toHaveBeenCalledWith({
        rms: 0.5,
        energy: 0.5,
        time: 1.25,
      });
    });
  });
});
