<script setup lang="ts">
/**
 * ProgressionLedger — Visual Chord History Strip for TonnetzModule
 *
 * Displays the user's played chord sequence as interactive cards with
 * beat indices, individual chord removal, and full history reset.
 *
 * @module modules/tonnetz/components/ProgressionLedger
 */

defineProps<{
  chordHistory: string[];
}>();

const emit = defineEmits<{
  ( e: 'remove-chord', idx: number ): void;
  ( e: 'clear-history' ): void;
}>();
</script>

<template>
  <div
    v-if=" chordHistory.length > 0 "
    class="mt-6 pt-6 border-t border-white/5 animate-in fade-in slide-in-from-bottom-2 duration-500"
  >
    <div class="flex items-center justify-between mb-4 px-2">
      <h4 class="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
        <span>Progression Ledger</span>
        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
      </h4>
      <div class="flex items-center gap-3">
        <span class="text-[9px] font-mono text-slate-600 uppercase">{{ chordHistory.length }} steps</span>
        <button
          type="button"
          @click="emit( 'clear-history' )"
          class="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[9px] font-black uppercase tracking-wider text-rose-400 hover:bg-rose-500/20 hover:text-rose-300 transition-all active:scale-95"
          title="Reset Progression Ledger"
        >
          Reset
        </button>
      </div>
    </div>

    <div class="flex items-center gap-3 overflow-x-auto pb-4 custom-scrollbar px-1">
      <div
        v-for=" ( chord, idx ) in chordHistory "
        :key="idx"
        class="flex items-center shrink-0"
      >
        <!-- Chord Card -->
        <div
          class="group relative px-5 py-3 rounded-2xl bg-white/5 border border-white/5 flex flex-col items-center justify-center min-w-[70px] hover:bg-violet-500/10 hover:border-violet-500/20 transition-all duration-300"
        >
          <!-- Delete Button -->
          <button
            @click.stop="emit( 'remove-chord', idx )"
            class="absolute top-1 right-1 p-1 text-red-500/60 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-200 z-10"
            title="Remove chord"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <line
                x1="18"
                y1="6"
                x2="6"
                y2="18"
              ></line>
              <line
                x1="6"
                y1="6"
                x2="18"
                y2="18"
              ></line>
            </svg>
          </button>

          <span class="text-lg font-black text-white italic tracking-tighter">{{ chord }}</span>
          <span
            class="text-[8px] font-bold text-slate-500 uppercase tracking-tighter opacity-0 group-hover:opacity-100 transition-opacity"
          >Beat {{ idx + 1 }}</span>
        </div>

        <!-- Connector -->
        <div
          v-if=" idx < chordHistory.length - 1 "
          class="mx-2 w-6 h-0.5 bg-gradient-to-r from-white/10 to-transparent rounded-full flex items-center justify-center"
        >
          <div class="w-1 h-1 rounded-full bg-white/20"></div>
        </div>
      </div>
    </div>
  </div>
</template>
