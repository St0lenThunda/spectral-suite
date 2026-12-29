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
    class="fixed top-0 left-0 right-0 h-16 bg-spectral-950/50 border-b border-white/5 backdrop-blur-md flex items-center px-2 sm:px-6 md:px-8 z-50 transition-transform duration-500 ease-out will-change-transform"
    :class="showNavs ? 'translate-y-0' : '-translate-y-full'"
  >
    <div
      class="flex items-center gap-1.5 sm:gap-3 min-h-11 min-w-11 md:min-h-0 md:min-w-0 shrink-0 cursor-pointer"
      @click="emit( 'navigate', 'dashboard' )"
    >
      <img
        src="/favicon.webp"
        alt="Spectral Suite Logo"
        class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg shadow-lg shadow-indigo-500/20"
      />
      <h1 class="font-bold text-xs sm:text-xl tracking-tighter text-white uppercase">SPECTRAL <span
          class="text-indigo-400 font-black hidden sm:inline"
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
      v-if=" activeSources.some( s => currentModule !== s.id ) "
      class="ml-1 sm:ml-2 flex items-center gap-1 sm:gap-2 min-w-0 flex-1 h-12 sm:h-auto overflow-x-auto no-scrollbar sm:flex-initial"
    >
      <div
        v-for=" source in activeSources "
        :key="source.id"
        v-show="currentModule !== source.id"
        class="flex items-center gap-0.5 sm:gap-1.5 md:gap-2 pl-1.5 sm:pl-3 pr-0.5 sm:pr-1.5 py-0.5 sm:py-1 rounded-full bg-rose-500/15 border border-rose-500/40 min-w-0 max-w-[100px] sm:max-w-none shrink-0"
      >
        <button
          type="button"
          @click="emit( 'navigate', source.id )"
          class="min-w-11 min-h-11 md:min-w-0 md:min-h-0 -my-2 md:my-0 flex-1 overflow-hidden flex items-center gap-1 sm:gap-1.5 text-[10px] font-black uppercase tracking-wider text-rose-200 hover:text-white transition-colors"
          :title="`Audio playing from ${source.name} — click to open`"
        >
          <span class="w-2 h-2 rounded-full bg-rose-400 animate-ping shrink-0"></span>
          <span class="shrink-0">{{ source.icon }}</span>
          <span class="truncate">{{ source.name }}</span>
          <span v-if="source.detail" class="hidden sm:inline text-rose-300/80 font-mono">· {{ source.detail }}</span>
        </button>
        <button
          type="button"
          @click="source.stop()"
          class="min-w-11 min-h-11 md:min-w-0 md:min-h-0 -my-2 -mr-0.5 md:my-0 md:mr-0 flex items-center justify-center shrink-0 group"
          :title="`Stop ${source.name}`"
          :aria-label="`Stop ${source.name}`"
        >
          <span class="w-6 h-6 md:w-5 md:h-5 rounded-full bg-rose-500/20 group-hover:bg-rose-500 text-rose-200 group-hover:text-white flex items-center justify-center text-[9px] transition-colors">■</span>
        </button>
      </div>
    </div>

    <div class="ml-auto flex items-center gap-0.5 sm:gap-3 md:gap-6 shrink-0">
      <button
        @click="emit( 'navigate', 'dashboard' )"
        class="min-w-11 min-h-11 md:min-w-0 md:min-h-0 px-0.5 sm:px-1 md:px-0 inline-flex items-center justify-center text-[9px] sm:text-[10px] font-black uppercase tracking-[0.06em] sm:tracking-[0.2em] transition-all"
        :class="currentModule === 'dashboard' ? 'text-white' : 'text-slate-500 hover:text-slate-300'"
      >Tonic</button>
      <button
        v-if=" academyEnabled "
        @click="emit( 'navigate', 'academy' )"
        class="min-w-11 min-h-11 md:min-w-0 md:min-h-0 px-0.5 sm:px-1 md:px-0 inline-flex items-center justify-center text-[9px] sm:text-[10px] font-black uppercase tracking-[0.06em] sm:tracking-[0.2em] transition-all"
        :class="currentModule === 'academy' ? 'text-white' : 'text-slate-500 hover:text-slate-300'"
      >Academy</button>
      <button
        @click="emit( 'open-settings', 'platform' )"
        class="min-w-11 min-h-11 md:min-w-0 md:min-h-0 px-0.5 sm:px-1 md:px-0 inline-flex items-center justify-center text-[9px] sm:text-[10px] font-black uppercase tracking-[0.06em] sm:tracking-[0.2em] transition-all text-slate-500 hover:text-slate-300"
      >Settings</button>
    </div>
  </nav>
</template>
