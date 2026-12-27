<script setup lang="ts">
defineProps<{
  suggestions: string[];
}>();
</script>

<template>
  <div class="w-full flex justify-center h-full">
    <div
      class="bg-slate-900/50 rounded-3xl p-8 border border-white/5 backdrop-blur-md w-full text-center flex flex-col justify-center min-h-[200px]"
    >
      <span class="text-[9px] font-black uppercase tracking-widest text-slate-500 block mb-6">Theory-Based
        Progressions</span>
      <div class="flex flex-wrap justify-center gap-3">
        <template v-if="suggestions.length > 0">
          <div
            v-for="s in suggestions"
            :key="s"
            class="px-5 py-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs font-black text-indigo-300 uppercase tracking-tighter hover:bg-indigo-500/20 transition-all cursor-default"
          >
            {{ s }}
          </div>
        </template>
        <div
          v-else
          class="text-[10px] text-slate-700 italic font-bold uppercase tracking-widest"
        >No suggestions until match</div>
      </div>
    </div>
  </div>
</template>
