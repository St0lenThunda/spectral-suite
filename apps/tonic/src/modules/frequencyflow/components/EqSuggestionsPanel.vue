<script setup lang="ts">
import type { EQSuggestion } from '@spectralsuite/core';

defineProps<{
  dominantNote: string;
  dominantFreq: number;
  eqSuggestions: EQSuggestion[];
}>();
</script>

<template>
  <!-- Peak Note Detector HUD -->
  <div
    class="bg-slate-800/40 rounded-4xl p-8 border border-white/5 backdrop-blur-xl h-72 flex flex-col items-center justify-center relative group order-last"
  >
    <div class="absolute inset-0 bg-sky-500/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-4xl">
    </div>
    <span class="text-[10px] uppercase font-bold tracking-[0.3em] text-slate-500 block mb-8 z-10">Peak Note
      Detector</span>
    <div class="text-center z-10">
      <div
        class="text-6xl font-black italic text-transparent bg-clip-text bg-linear-to-br from-white to-sky-400 mb-3 tracking-tighter"
      >{{ dominantNote }}</div>
      <p class="text-[11px] font-mono text-sky-500/80 uppercase tracking-[0.5em] font-black">{{ dominantFreq }} HZ
      </p>
    </div>
  </div>

  <!-- EQ Suggestions (Pro Feature) -->
  <div class="bg-slate-800/40 rounded-4xl p-8 border border-white/5 backdrop-blur-xl h-72 order-last">
    <span class="text-[10px] uppercase font-bold tracking-[0.3em] text-amber-400 block mb-6">EQ Suggestions</span>
    <div
      v-if=" eqSuggestions.length === 0 "
      class="text-center text-slate-500 text-xs py-8"
    >
      <p class="text-3xl mb-4">✅</p>
      <p>No issues detected. Spectrum looks balanced!</p>
    </div>
    <div
      v-else
      class="space-y-4"
    >
      <div
        v-for=" ( suggestion, i ) in eqSuggestions "
        :key="i"
        class="p-4 rounded-2xl border border-white/5 bg-white/2"
      >
        <div class="flex justify-between items-center mb-2">
          <span class="text-amber-400 font-black text-sm">{{ suggestion.freq }}</span>
          <span
            :class="suggestion.action.startsWith( 'Cut' ) ? 'text-rose-400' : 'text-emerald-400'"
            class="text-xs font-black uppercase"
          >{{ suggestion.action }}</span>
        </div>
        <p class="text-slate-400 text-[10px]">{{ suggestion.reason }}</p>
      </div>
    </div>
  </div>
</template>
