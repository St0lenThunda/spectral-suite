<script setup lang="ts">
import IntelligenceButton from '../../../components/IntelligenceButton.vue';

defineProps<{
  error: string | null;
}>();

const emit = defineEmits<{
  ( e: 'start' ): void;
}>();
</script>

<template>
  <div class="w-full flex flex-col items-center animate-fade-in">
    <div
      class="glass-container w-full max-w-2xl p-12 text-center rounded-4xl border border-white/10 bg-white/5 backdrop-blur-3xl shadow-2xl relative"
    >
      <IntelligenceButton
        toolId="chordcapture"
        label="Learn & How-To"
        colorClass="text-indigo-400"
        bgClass="bg-white/5"
        borderClass="border-white/10"
        class="absolute top-8 right-8"
      />
      <div v-if="!error">
        <div
          class="w-20 h-20 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center mx-auto mb-8 transform -rotate-6"
        >
          <div class="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
        </div>
        <h2 class="text-3xl font-black mb-4 font-outfit text-white">System Ready</h2>
        <p class="text-slate-400 mb-10 max-w-sm mx-auto text-sm leading-relaxed">
          Enable your microphone to begin analyzing harmonic structures and sequences.
        </p>
        <button
          @click="emit( 'start' )"
          class="px-12 py-5 rounded-2xl bg-white text-[#020617] font-black text-lg transition-all shadow-2xl hover:scale-105 active:scale-95"
        >
          Initialize Audio Engine
        </button>
      </div>
      <div v-else class="text-center p-4">
        <div class="text-5xl mb-6">🛡️</div>
        <h3 class="text-2xl font-black text-red-400 mb-4">Mic Required</h3>
        <p class="text-slate-500 text-xs mb-8">{{ error }}</p>
        <button
          @click="emit( 'start' )"
          class="text-indigo-400 font-bold uppercase tracking-widest text-[10px] hover:text-white transition-all underline underline-offset-8"
        >
          Retry Handshake
        </button>
      </div>
    </div>
  </div>
</template>
