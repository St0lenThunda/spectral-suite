import { computed } from 'vue';
import { useRhythmStore } from '@spectralsuite/core';

export interface ActiveAudioSource {
  id: string;
  name: string;
  icon: string;
  detail?: string;
  stop: () => void;
}

/**
 * Manager hook that aggregates all tools currently producing audio in the background.
 */
export function useActiveAudioSources() {
  const rhythmStore = useRhythmStore();

  const activeSources = computed<ActiveAudioSource[]>(() => {
    const sources: ActiveAudioSource[] = [];

    if (rhythmStore.isPlaying) {
      sources.push({
        id: 'pocketengine',
        name: 'Pocket Engine',
        icon: '⏱️',
        detail: `${rhythmStore.tempo} BPM`,
        stop: () => rhythmStore.stop(),
      });
    }

    return sources;
  });

  const isToolProducingAudio = (toolId: string): boolean => {
    return activeSources.value.some((source) => source.id === toolId);
  };

  return {
    activeSources,
    isToolProducingAudio,
  };
}
