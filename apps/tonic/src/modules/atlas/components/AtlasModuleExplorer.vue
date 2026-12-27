<script setup lang="ts">
/**
 * AtlasModuleExplorer — Raw Source & Import Dependency Inspector
 *
 * @module modules/atlas/components/AtlasModuleExplorer
 */

defineProps<{
  selectedModule: string;
  analyzedImports: { name: string; why: string }[];
  sourceLines: string[];
  currentSource: string | null;
}>();
</script>

<template>
  <div class="space-y-8">
    <header class="flex items-center gap-6">
      <div class="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-black text-2xl">
        {{ selectedModule.charAt(0).toUpperCase() }}
      </div>
      <div>
        <h2 class="text-3xl font-black text-white uppercase tracking-tighter">{{ selectedModule }}</h2>
        <p class="text-slate-500 text-[10px] uppercase tracking-widest font-bold">Module Analysis & Dependency Map</p>
      </div>
    </header>

    <div class="grid grid-cols-1 gap-6">
      <!-- Import Analysis Card -->
      <div class="p-8 rounded-3xl bg-black/40 border border-white/5 backdrop-blur-xl">
        <h3 class="text-[10px] uppercase tracking-[0.4em] text-indigo-400 font-black mb-6">Import Analysis: The "Why"</h3>
        <div class="space-y-4">
          <div
            v-for="imp in analyzedImports"
            :key="imp.name"
            class="flex flex-col md:flex-row md:items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 group hover:bg-white/10 transition-all"
          >
            <div class="flex items-center gap-3 min-w-[140px]">
              <div class="w-2 h-2 rounded-full bg-emerald-500"></div>
              <span class="font-mono text-sm text-emerald-400">{{ imp.name }}</span>
            </div>
            <p class="text-xs text-slate-400 leading-relaxed font-medium">{{ imp.why }}</p>
          </div>
        </div>
      </div>

      <!-- Raw Source Card -->
      <div class="p-8 rounded-3xl bg-spectral-900 border border-white/5 overflow-hidden">
        <div class="flex items-center justify-between mb-6">
          <h3 class="text-[10px] uppercase tracking-[0.4em] text-slate-500 font-black">Raw Component Source</h3>
          <span class="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Read Only</span>
        </div>
        <div class="relative group">
          <div class="bg-black/40 rounded-2xl border border-white/5 overflow-hidden flex max-h-[600px]">
            <!-- Line Numbers gutter -->
            <div class="w-10 bg-black/20 text-slate-600 font-mono text-[10px] py-6 text-right pr-3 select-none flex flex-col">
              <span v-for="(_line, idx) in sourceLines" :key="idx" class="leading-relaxed h-4">{{ idx + 1 }}</span>
            </div>
            <!-- Code area -->
            <pre class="flex-1 text-[11px] font-mono text-slate-400/80 p-6 pt-[22px] overflow-auto custom-scrollbar selection:bg-indigo-500/20 leading-relaxed"><code class="block whitespace-pre">{{ currentSource }}</code></pre>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
