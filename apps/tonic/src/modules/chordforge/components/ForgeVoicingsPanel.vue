<script setup lang="ts">
import type { Voicing } from '../tunings';

defineProps<{
  suggestedVoicings: Voicing[];
  activeVoicings: Set<number>;
  pitchClassCount: number;
}>();

const emit = defineEmits<{
  ( e: 'toggle-voicing', id: number ): void;
}>();
</script>

<template>
  <div class="mt-8 pt-8 border-t border-white/5 animate-in fade-in slide-in-from-bottom-4">
    <h3 class="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4 text-center">
      Suggested Voicings
    </h3>

    <div
      v-if="suggestedVoicings.length > 0"
      class="flex flex-wrap justify-center gap-4"
    >
      <button
        v-for="voicing in suggestedVoicings"
        :key="voicing.id"
        @click="emit( 'toggle-voicing', voicing.id )"
        class="px-5 py-2 rounded-xl border flex items-center gap-3 transition-all hover:scale-105 active:scale-95"
        :class="activeVoicings.has( voicing.id )
          ? 'bg-slate-800 border-transparent shadow-lg'
          : 'bg-transparent border-white/10 hover:border-white/20'"
        :style="{
          borderColor: activeVoicings.has( voicing.id ) ? voicing.color : undefined,
          boxShadow: activeVoicings.has( voicing.id ) ? `0 0 15px ${voicing.color}40` : undefined
        }"
      >
        <div
          class="w-3 h-3 rounded-full shadow-sm"
          :style="{ backgroundColor: voicing.color }"
        ></div>
        <span
          class="text-xs font-bold uppercase tracking-wider"
          :class="activeVoicings.has( voicing.id ) ? 'text-white' : 'text-slate-400'"
        >
          {{ voicing.label }}
        </span>
      </button>
    </div>

    <div
      v-else
      class="text-center text-slate-600 text-xs italic"
    >
      <div v-if="pitchClassCount < 3">
        Please select at least 3 distinct notes (Triad) to generate alternate voicings.
      </div>
      <div v-else>
        No alternate playable shapes found in standard guitar range.
        <br><span class="opacity-50 text-[10px]">Try a simpler chord structure.</span>
      </div>
    </div>
  </div>
</template>
