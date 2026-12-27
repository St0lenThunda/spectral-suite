<script setup lang="ts">
import { computed } from 'vue';
import { Note } from '@spectralsuite/core';

const props = defineProps<{
  isLocked: boolean;
  currentNote: string | null;
  pitch: number | null;
  clarity: number | null;
  detectedNotes: string[];
  noteWeights: Record<string, number>;
  degreeLabels: Record<string, string>;
}>();

const maxWeight = computed( () => {
  const weights = Object.values( props.noteWeights );
  if ( weights.length === 0 ) return 1;
  return Math.max( ...weights );
} );

const getWeightColor = ( note: string ) => {
  const weight = props.noteWeights[note] || 0;
  const ratio = weight / ( maxWeight.value || 1 );

  if ( ratio > 0.8 ) return 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]';
  if ( ratio > 0.5 ) return 'bg-sky-400';
  return 'bg-slate-600';
};
</script>

<template>
  <div class="lg:col-span-1 space-y-6">
    <div
      class="bg-slate-800/40 rounded-3xl p-6 border border-slate-700/50 backdrop-blur-xl relative overflow-hidden"
    >
      <div
        v-if="isLocked"
        class="absolute top-0 right-0 px-3 py-1 bg-indigo-500 text-[8px] font-black uppercase tracking-widest text-white z-50 rounded-bl-xl shadow-lg animate-pulse"
      >Detection Locked</div>
      <span class="text-[10px] uppercase font-bold tracking-widest text-slate-500 block mb-2">Live Note</span>
      <div class="flex items-baseline gap-2">
        <span class="text-5xl font-black text-white font-mono">{{ currentNote || '--' }}</span>
        <span class="text-sky-500 font-mono text-xs">{{ pitch ? pitch.toFixed( 1 ) + 'Hz' : '' }}</span>
      </div>
      <div class="mt-4 h-1.5 bg-slate-700 rounded-full overflow-hidden">
        <div
          class="h-full bg-sky-500 transition-all duration-75"
          :style="{ width: ( clarity || 0 ) * 100 + '%' }"
        ></div>
      </div>
    </div>

    <div class="bg-slate-800/40 rounded-3xl p-6 border border-slate-700/50 backdrop-blur-xl min-h-[150px]">
      <span class="text-[10px] uppercase font-bold tracking-widest text-slate-500 block mb-4">Detected Set</span>
      <div class="flex flex-wrap gap-4">
        <div
          v-for="note in detectedNotes"
          :key="note"
          class="group/note perspective-500 relative w-12 h-12"
        >
          <div
            class="relative w-full h-full transition-transform duration-500 preserve-3d group-hover/note:rotate-y-180"
          >
            <div
              class="absolute inset-0 backface-hidden rounded-full bg-slate-900 border border-sky-500/30 flex items-center justify-center font-bold text-sky-400 text-sm shadow-lg"
            >{{ note }}</div>
            <div
              class="absolute inset-0 backface-hidden rotate-y-180 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex flex-col items-center justify-center shadow-lg shadow-indigo-500/10"
            >
              <span
                class="text-[8px] text-indigo-400/60 uppercase font-black tracking-tighter leading-none mb-0.5"
              >Degree</span>
              <span
                class="text-xs font-black text-white leading-none">{{ degreeLabels[Note.chroma( note ) || 0] || '?' }}</span>
            </div>
          </div>
          <div
            class="absolute -bottom-2 left-1/2 -translate-x-1/2 h-1 rounded-full transition-all duration-500 z-0"
            :class="getWeightColor( note )"
            :style="{ width: Math.min( ( noteWeights[note] || 0 ) * 4, 32 ) + 'px' }"
          ></div>
        </div>
      </div>
      <p
        v-if="detectedNotes.length === 0"
        class="text-xs text-slate-600 italic"
      >No notes detected yet...</p>
    </div>
  </div>
</template>

<style scoped>
.perspective-500 {
  perspective: 500px;
}

.preserve-3d {
  transform-style: preserve-3d;
}

.backface-hidden {
  backface-visibility: hidden;
}

.rotate-y-180 {
  transform: rotateY(180deg);
}
</style>
