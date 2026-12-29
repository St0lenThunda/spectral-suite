<script setup lang="ts">
import { Fretboard } from '@spectralsuite/core';

defineProps<{
  selectedScale: string | null;
  scaleNotes: string[];
  detectedNotes: string[];
  showPlayedNotes: boolean;
  showScaleNotes: boolean;
  showDegrees: boolean;
  degreeLabels: Record<string, string>;
  showCAGED: boolean;
  cagedRange: [number, number] | undefined;
  playbackNote: string | null;
  isPlaying: boolean;
  playingScaleName: string | null;
}>();

const emit = defineEmits<{
  ( e: 'play-scale', notes: string[], name: string ): void;
}>();
</script>

<template>
  <div class="bg-slate-800/20 rounded-3xl p-4 sm:p-6 border border-slate-700/50 overflow-x-auto">
    <div class="flex flex-wrap justify-between items-center gap-2 mb-4">
      <h3 class="text-xs font-bold uppercase tracking-widest text-slate-500">Visual Fretboard</h3>
      <div class="flex flex-wrap items-center gap-3">
        <button
          @click="emit( 'play-scale', scaleNotes, 'current' )"
          :disabled="!selectedScale"
          class="flex items-center gap-2 px-4 py-2 sm:py-1.5 min-h-11 sm:min-h-0 transition-all duration-300 transform active:scale-95 text-[10px] font-black uppercase disabled:opacity-20"
          :class="isPlaying && playingScaleName === 'current' ? 'bg-red-500 text-white rounded-lg' : 'bg-emerald-500 text-white rounded-full'"
        >
          <div class="relative w-3 h-3 flex items-center justify-center">
            <svg
              v-if="isPlaying && playingScaleName === 'current'"
              xmlns="http://www.w3.org/2000/svg"
              class="h-3 w-3"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <rect x="6" y="6" width="12" height="12" />
            </svg>
            <svg
              v-else
              xmlns="http://www.w3.org/2000/svg"
              class="h-3 w-3"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          {{ isPlaying && playingScaleName === 'current' ? 'Stop' : 'Play' }}
        </button>

        <span
          class="text-[10px] text-sky-500 font-bold ml-2"
          v-if="selectedScale"
        >Showing: {{ selectedScale }}</span>
      </div>
    </div>
    <Fretboard
      :active-notes="showPlayedNotes ? detectedNotes : []"
      :highlight-notes="showScaleNotes ? scaleNotes : []"
      :labels="showDegrees ? degreeLabels : {}"
      :num-frets="24"
      :fret-range="showCAGED ? cagedRange : undefined"
      :playback-note="playbackNote || undefined"
    />
  </div>
</template>

<style scoped>
div::-webkit-scrollbar {
  height: 8px;
}

div::-webkit-scrollbar-track {
  background: #1e293b;
  border-radius: 10px;
}

div::-webkit-scrollbar-thumb {
  background: #475569;
  border-radius: 10px;
}

div::-webkit-scrollbar-thumb:hover {
  background: #64748b;
}
</style>
