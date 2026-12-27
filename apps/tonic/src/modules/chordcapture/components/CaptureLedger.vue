<script setup lang="ts">
import { ref } from 'vue';
import { SynthEngine, type ChordMatch } from '@spectralsuite/core';

const props = defineProps<{
  chordHistory: ChordMatch[];
  formattedLedger: string;
}>();

const emit = defineEmits<{
  ( e: 'clear-history' ): void;
  ( e: 'select-chord', chord: ChordMatch ): void;
}>();

const activePlaybackIndex = ref<number | null>( null );
const isPlayingProgression = ref( false );

const auditChord = ( chord: ChordMatch ) => {
  SynthEngine.getInstance().playChord( chord.notes );
};

const handleExport = async () => {
  try {
    await navigator.clipboard.writeText( props.formattedLedger );
    alert( 'Progression copied to clipboard!' );
  } catch ( err ) {
    console.error( 'Failed to copy:', err );
  }
};

const playProgression = async () => {
  if ( isPlayingProgression.value ) return;
  isPlayingProgression.value = true;

  try {
    for ( let i = 0; i < props.chordHistory.length; i++ ) {
      activePlaybackIndex.value = i;
      const chord = props.chordHistory[i];
      if ( !chord ) continue;

      SynthEngine.getInstance().playChord( chord.notes );
      await new Promise( resolve => setTimeout( resolve, 1000 ) );
    }
  } finally {
    activePlaybackIndex.value = null;
    isPlayingProgression.value = false;
  }
};
</script>

<template>
  <div
    class="w-full bg-black/20 rounded-[3rem] p-8 md:p-10 border border-white/5 shadow-2xl flex-1 flex flex-col lg:h-full min-h-[400px]"
  >
    <div class="flex justify-between items-center mb-6 px-2">
      <div>
        <h3 class="text-xs font-black text-white italic uppercase tracking-tighter">Progression <span
            class="text-indigo-500"
          >Ledger</span></h3>
        <p class="text-[9px] text-slate-500 uppercase font-bold tracking-widest mt-1">Stored Harmonic Flow</p>
      </div>
      <div class="flex gap-2">
        <button
          @click="emit( 'clear-history' )"
          :disabled="chordHistory.length === 0"
          class="px-2 py-1 text-[9px] font-black text-slate-600 hover:text-red-400 disabled:opacity-30 disabled:hover:text-slate-600 disabled:cursor-not-allowed transition-colors uppercase tracking-widest"
        >Clear</button>
        <button
          v-if="chordHistory.length > 0"
          @click="handleExport"
          class="px-3 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-[9px] font-black text-indigo-400 hover:bg-indigo-500/20 transition-all uppercase tracking-widest"
        >Export</button>
      </div>
    </div>

    <div class="flex-1 overflow-y-auto">
      <div
        v-if="chordHistory.length > 0"
        class="flex flex-wrap gap-4 px-2 pb-4"
      >
        <div
          v-for="( item, idx ) in chordHistory"
          :key="idx"
          class="flex items-center gap-3 group transition-all duration-300 rounded-xl p-2"
          :class="{ 'bg-emerald-500/10 scale-105 shadow-xl shadow-emerald-500/10 ring-1 ring-emerald-500/30': activePlaybackIndex === idx }"
        >
          <div
            class="flex flex-col items-center cursor-pointer hover:scale-110 transition-transform relative"
            @click="emit( 'select-chord', item )"
          >
            <button
              @click.stop="auditChord( item )"
              class="absolute -top-3 -right-3 w-5 h-5 rounded-full bg-white text-slate-950 flex items-center justify-center translate-y-2 opacity-0 group-hover:opacity-100 group-hover:translate-y-0 transition-all shadow-xl z-20"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-3 w-3"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
            </button>
            <div class="text-xl font-black text-white font-outfit group-hover:text-indigo-400 transition-colors">
              {{ item.symbol }}
            </div>
            <div class="text-[9px] font-black text-indigo-500/60 uppercase tracking-tighter">{{ item.roman }}</div>
          </div>
          <div
            v-if="idx < chordHistory.length - 1"
            class="text-slate-800 font-black text-lg"
          >→</div>
        </div>
      </div>
      <div
        v-else
        class="h-full flex items-center justify-center opacity-20 italic text-xs"
      >
        No chords captured yet.
      </div>
    </div>

    <div
      v-if="chordHistory.length > 0"
      class="mt-4 pt-4 border-t border-white/5"
    >
      <button
        @click="playProgression"
        :disabled="isPlayingProgression"
        class="w-full py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-black text-emerald-400 hover:bg-emerald-500/20 transition-all uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50"
      >
        <span>{{ isPlayingProgression ? 'Playing...' : 'Play Full Sequence' }}</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-3 w-3"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
          />
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </button>
    </div>
  </div>
</template>
