<script setup lang="ts">
import type { ToolDefinition } from '../data/toolsRegistry';

interface ActiveSourceItem {
  id: string;
  name: string;
  icon: string;
  detail?: string;
  stop: () => void;
}

defineProps<{
  showNavs: boolean;
  currentModule: string;
  currentTool: ToolDefinition | null;
  academyEnabled: boolean;
  activeConsumers: number;
  isInitialized: boolean;
  isOutputOnly: boolean;
  isLoopbackActive: boolean;
  activeSources: ActiveSourceItem[];
}>();

const emit = defineEmits<{
  ( e: 'navigate', moduleId: string ): void;
  ( e: 'open-settings', tab: string ): void;
}>();
</script>

<template>
  <!-- Main Navigation Ribbon -->
  <nav
    class="fixed top-0 left-0 right-0 h-16 bg-spectral-950/50 border-b border-white/5 backdrop-blur-md flex items-center px-8 z-50 transition-transform duration-500 ease-out will-change-transform"
    :class="showNavs ? 'translate-y-0' : '-translate-y-full'"
  >
    <div
      class="flex items-center gap-3 cursor-pointer"
      @click="emit( 'navigate', 'dashboard' )"
    >
      <img
        src="/favicon.webp"
        alt="Spectral Suite Logo"
        class="w-8 h-8 rounded-lg shadow-lg shadow-indigo-500/20"
      />
      <h1 class="font-bold text-xl tracking-tighter text-white uppercase">SPECTRAL <span
          class="text-indigo-400 font-black"
        >SUITE</span></h1>
    </div>

    <!-- Active / Running Tool Indicator -->
    <div
      v-if=" currentTool "
      class="ml-4 hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10"
    >
      <span
        class="w-2 h-2 rounded-full shrink-0"
        :class="activeConsumers > 0 || isInitialized
          ? (isOutputOnly ? 'bg-amber-400 animate-pulse' : (isLoopbackActive ? 'bg-sky-400 animate-pulse' : 'bg-emerald-400 animate-pulse'))
          : 'bg-slate-500'"
        :title="activeConsumers > 0 || isInitialized ? 'Tool running' : 'Tool standby'"
      ></span>
      <span class="text-sm leading-none">{{ currentTool.icon }}</span>
      <span class="text-[10px] font-black uppercase tracking-[0.18em] text-white">{{ currentTool.name }}</span>
    </div>

    <!-- Background Audio Source Badges -->
    <div
      v-for=" source in activeSources "
      :key="source.id"
      v-show="currentModule !== source.id"
      class="ml-2 hidden md:flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/40"
    >
      <button
        type="button"
        @click="emit( 'navigate', source.id )"
        class="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-rose-200 hover:text-white transition-colors"
        :title="`Audio playing from ${source.name} — click to open`"
      >
        <span class="w-2 h-2 rounded-full bg-rose-400 animate-ping"></span>
        <span>{{ source.icon }}</span>
        <span>{{ source.name }}</span>
        <span v-if="source.detail" class="text-rose-300/80 font-mono">· {{ source.detail }}</span>
      </button>
      <button
        type="button"
        @click="source.stop()"
        class="w-5 h-5 rounded-full bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-white flex items-center justify-center text-[9px] transition-colors"
        :title="`Stop ${source.name}`"
        :aria-label="`Stop ${source.name}`"
      >■</button>
    </div>

    <div class="ml-auto flex gap-6">
      <button
        @click="emit( 'navigate', 'dashboard' )"
        class="text-[10px] font-black uppercase tracking-[0.2em] transition-all"
        :class="currentModule === 'dashboard' ? 'text-white' : 'text-slate-500 hover:text-slate-300'"
      >Tonic</button>
      <button
        v-if=" academyEnabled "
        @click="emit( 'navigate', 'academy' )"
        class="text-[10px] font-black uppercase tracking-[0.2em] transition-all"
        :class="currentModule === 'academy' ? 'text-white' : 'text-slate-500 hover:text-slate-300'"
      >Academy</button>
      <button
        @click="emit( 'open-settings', 'platform' )"
        class="text-[10px] font-black uppercase tracking-[0.2em] transition-all text-slate-500 hover:text-slate-300"
      >Settings</button>
    </div>
  </nav>
</template>
