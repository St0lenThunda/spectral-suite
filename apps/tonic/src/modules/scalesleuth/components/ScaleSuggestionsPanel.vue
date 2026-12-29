<script setup lang="ts">
export interface ScaleSuggestionItem {
  name: string;
  notes: string[];
  intervals: string[];
  romanIntervals?: string[];
  score: number;
}

defineProps<{
  potentialScales: ScaleSuggestionItem[];
  selectedScale: string | null;
  showDegrees: boolean;
  isPlaying: boolean;
  playingScaleName: string | null;
}>();

const emit = defineEmits<{
  ( e: 'update:showDegrees', val: boolean ): void;
  ( e: 'select-scale', name: string ): void;
  ( e: 'play-scale', notes: string[], name: string ): void;
}>();
</script>

<template>
  <div class="lg:col-span-4 bg-slate-800/40 rounded-3xl p-4 sm:p-6 border border-slate-700/50 backdrop-blur-xl">
    <div class="flex flex-wrap justify-between items-center gap-3 mb-6">
      <h3 class="text-xs font-bold uppercase tracking-widest text-slate-500">Scale Suggestions</h3>
      <div class="flex bg-slate-900 p-1 rounded-xl border border-white/5">
        <button
          @click="emit( 'update:showDegrees', false )"
          class="min-h-11 sm:min-h-0 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all"
          :class="!showDegrees ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20' : 'text-slate-500 hover:text-slate-300'"
        >Notes</button>
        <button
          @click="emit( 'update:showDegrees', true )"
          class="min-h-11 sm:min-h-0 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all"
          :class="showDegrees ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20' : 'text-slate-500 hover:text-slate-300'"
        >Degrees</button>
      </div>
    </div>
    <div
      v-if="potentialScales.length === 0"
      class="flex flex-col items-center py-10 opacity-30"
    >
      <p class="text-sm">Detecting scales requires at least 3 distinct notes</p>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <button
        v-for="scale in potentialScales.slice( 0, 10 )"
        :key="scale.name"
        @click="emit( 'select-scale', scale.name )"
        class="group relative flex items-center justify-between p-4 rounded-2xl border transition-all overflow-hidden"
        :class="selectedScale === scale.name ? 'bg-indigo-500/10 border-indigo-500' : 'bg-slate-900/40 border-slate-700/50 hover:border-slate-500'"
      >
        <div class="flex items-center justify-between flex-1 min-w-0 gap-2 pr-2 sm:pr-4">
          <div class="text-left min-w-0">
            <div class="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors truncate">
              {{ scale.name }}</div>
            <div class="text-[10px] text-slate-500 uppercase font-mono tracking-tight mt-0.5 truncate">
              <span v-if="!showDegrees">{{ scale.notes.join( ' · ' ) }}</span>
              <span
                v-else
                class="text-indigo-500/80"
              >{{ scale.romanIntervals?.join( ' · ' ) || scale.intervals.join( ' · ' ) }}</span>
            </div>
          </div>
          <div class="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              @click.stop="emit( 'play-scale', scale.notes, scale.name )"
              class="w-11 h-11 sm:w-10 sm:h-10 shrink-0 transition-all duration-300 transform active:scale-95 border border-white/10 flex items-center justify-center text-white shadow-xl"
              :class="isPlaying && playingScaleName === scale.name ? 'bg-red-500 rounded-xl' : 'bg-emerald-500 rounded-full'"
              title="Play Scale"
            >
              <svg
                v-if="isPlaying && playingScaleName === scale.name"
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <rect x="6" y="6" width="12" height="12" />
              </svg>
              <svg
                v-else
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
            </button>
            <div
              class="w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-[10px] font-black text-indigo-400"
            >{{ ( scale.score * 100 ).toFixed( 0 ) }}</div>
          </div>
        </div>
        <div
          v-if="selectedScale === scale.name"
          class="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500"
        ></div>
      </button>
    </div>
  </div>
</template>
