<script setup lang="ts">
defineProps<{
  detectedChord: string;
  selectedPitchClasses: string[];
  bassNote: string;
  selectedNotesCount: number;
}>();
</script>

<template>
  <div class="bg-white/2 backdrop-blur-xl border border-white/10 rounded-3xl p-6">
    <h3 class="text-[10px] font-black text-amber-400 uppercase tracking-[0.3em] mb-4">
      Chord Info
    </h3>
    <div
      v-if="detectedChord"
      class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4"
    >
      <div class="flex flex-col">
        <span class="text-slate-500 text-[10px] uppercase font-bold tracking-widest">Root</span>
        <span class="font-bold text-white text-lg">{{ selectedPitchClasses[0] || '-' }}</span>
      </div>
      <div class="flex flex-col">
        <span class="text-slate-500 text-[10px] uppercase font-bold tracking-widest">Bass</span>
        <span class="font-bold text-white text-lg">{{ bassNote || '-' }}</span>
      </div>
      <div class="flex flex-col">
        <span class="text-slate-500 text-[10px] uppercase font-bold tracking-widest">Notes</span>
        <span class="font-bold text-white text-lg">{{ selectedNotesCount }}</span>
      </div>
      <div class="flex flex-col">
        <span class="text-slate-500 text-[10px] uppercase font-bold tracking-widest">Unique</span>
        <span class="font-bold text-white text-lg">{{ selectedPitchClasses.length }}</span>
      </div>
    </div>
    <div
      v-else
      class="text-center py-4 opacity-50"
    >
      <p class="text-[10px] text-slate-500 uppercase tracking-widest">Select notes to see chord info</p>
    </div>
  </div>
</template>
