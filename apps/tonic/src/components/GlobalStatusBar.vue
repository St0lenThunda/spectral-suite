<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue';
import { useAudioEngine } from '@spectralsuite/core';
import type { ToolDefinition } from '../data/toolsRegistry';

interface ActiveSourceItem {
  id: string;
  name: string;
  icon: string;
  detail?: string;
  stop: () => void;
}

const props = defineProps<{
  showNavs: boolean;
  currentModule: string;
  currentTool: ToolDefinition | null;
  activeTools: ToolDefinition[];
  activeConsumers: number;
  isInitialized: boolean;
  inputGain: number;
  activeSources: ActiveSourceItem[];
  isToolProducingAudio: ( id: string ) => boolean;
}>();

const emit = defineEmits<{
  ( e: 'navigate', moduleId: string ): void;
  ( e: 'select-tool', toolId: string ): void;
  ( e: 'update:inputGain', value: number ): void;
}>();

const { getAnalyser } = useAudioEngine();
const volumeLevel = ref( 0 );
let rafId: number | null = null;
let volumeDataBuffer: Uint8Array<ArrayBuffer> | null = null;

const stopVolumeLoop = () => {
  if ( rafId !== null ) {
    cancelAnimationFrame( rafId );
    rafId = null;
  }
  volumeLevel.value = 0;
};

const updateVolume = () => {
  if ( !props.isInitialized ) {
    stopVolumeLoop();
    return;
  }

  const analyser = getAnalyser();
  if ( analyser ) {
    if ( !volumeDataBuffer || volumeDataBuffer.length !== analyser.frequencyBinCount ) {
      volumeDataBuffer = new Uint8Array( analyser.frequencyBinCount );
    }
    analyser.getByteFrequencyData( volumeDataBuffer );

    let sum = 0;
    for ( let i = 0; i < volumeDataBuffer.length; i++ ) {
      sum += volumeDataBuffer[i]!;
    }
    const average = sum / volumeDataBuffer.length;
    volumeLevel.value = Math.min( 100, ( average / 128 ) * 100 );
  }
  rafId = requestAnimationFrame( updateVolume );
};

watch( () => props.isInitialized, ( ready ) => {
  if ( ready ) {
    if ( rafId === null ) updateVolume();
  } else {
    stopVolumeLoop();
  }
} );

onMounted( () => {
  if ( props.isInitialized ) {
    updateVolume();
  }
} );

onUnmounted( () => {
  stopVolumeLoop();
} );

const handleGainChange = ( event: Event ) => {
  const value = parseFloat( ( event.target as HTMLInputElement ).value );
  emit( 'update:inputGain', value );
};
</script>

<template>
  <!-- Persistent Global Status Bar -->
  <div
    class="fixed bottom-0 left-0 right-0 min-h-16 md:h-16 bg-spectral-950 border-t border-white/5 backdrop-blur-xl flex items-center gap-1.5 sm:gap-4 md:gap-0 px-2 sm:px-6 md:px-8 pb-[env(safe-area-inset-bottom)] z-50 transition-transform duration-500 ease-out will-change-transform overflow-hidden"
    :class="showNavs ? 'translate-y-0' : 'translate-y-full'"
  >
    <div class="flex items-center gap-1.5 sm:gap-5 md:gap-8 overflow-x-auto no-scrollbar scroll-smooth shrink-0 max-w-[54%] sm:max-w-[60%] md:max-w-none md:w-auto">
      <div class="flex flex-col shrink-0 group relative">
        <div class="flex items-center justify-between mb-1.5">
          <span class="text-[8px] uppercase tracking-[0.3em] text-slate-400 font-black">Input Gain</span>
          <span
            class="text-[8px] font-mono text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity"
          >{{ Math.round( inputGain * 100 ) }}%</span>
        </div>

        <div class="relative w-16 sm:w-28 md:w-32 h-1.5 bg-slate-900 rounded-full border border-white/5">
          <div class="absolute inset-0 rounded-full overflow-hidden pointer-events-none">
            <!-- Background Meter (Volume) -->
            <div
              class="absolute inset-y-0 left-0 bg-linear-to-r from-emerald-500/40 to-cyan-500/40 transition-all duration-75"
              :style="{ width: volumeLevel + '%' }"
            ></div>

            <!-- Visual Handle/Progress -->
            <div
              class="absolute inset-y-0 left-0 bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)] transition-all"
              :style="{ width: ( inputGain / 2 ) * 100 + '%' }"
            ></div>
          </div>

          <!-- Interactive Slider Overlay -->
          <input
            type="range"
            min="0"
            max="2"
            step="0.01"
            :value="inputGain"
            @input="handleGainChange"
            class="absolute top-1/2 -translate-y-1/2 left-0 w-full h-11 md:top-0 md:translate-y-0 md:h-full opacity-0 cursor-pointer z-10"
            aria-label="Global Input Gain"
          />
        </div>
      </div>

      <div class="h-6 w-px bg-white/5 hidden md:block"></div>

      <div class="flex-col shrink-0 hidden sm:flex">
        <span class="text-[8px] uppercase tracking-[0.3em] text-slate-400 font-black">Global Engine</span>
        <span
          class="text-[10px] font-bold text-emerald-400 uppercase tracking-widest"
        >{{ isInitialized ? 'Synced' : 'Standby' }}</span>
      </div>

      <!-- Active Audio Source Indicator -->
      <div
        v-for=" source in activeSources "
        :key="'bar-' + source.id"
        class="flex items-center gap-0.5 sm:gap-2 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-rose-500/15 border border-rose-500/30 shrink-0 max-w-[110px] sm:max-w-none"
      >
        <span class="hidden sm:inline-block w-2 h-2 rounded-full bg-rose-400 animate-pulse shrink-0"></span>
        <button
          type="button"
          @click="emit( 'navigate', source.id )"
          class="min-h-11 min-w-11 md:min-h-0 md:min-w-0 -my-2 md:my-0 flex-1 overflow-hidden flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-rose-200 hover:text-white transition-colors"
          :title="`Audio source: ${source.name}`"
        >
          <span class="sm:hidden w-2 h-2 rounded-full bg-rose-400 animate-pulse shrink-0"></span>
          <span class="shrink-0">{{ source.icon }}</span>
          <span class="truncate">{{ source.name }}</span>
          <span v-if="source.detail" class="hidden sm:inline text-rose-300/80 font-mono">({{ source.detail }})</span>
        </button>
        <button
          type="button"
          @click="source.stop()"
          class="min-h-11 min-w-11 md:min-h-0 md:min-w-0 -my-2 -mr-0.5 md:my-0 md:mr-0 flex items-center justify-center shrink-0 text-[9px] text-rose-300 hover:text-white"
          :title="`Stop ${source.name}`"
          :aria-label="`Stop ${source.name}`"
        >
          <span class="w-5 h-5 md:w-auto md:h-auto flex items-center justify-center md:px-1">■</span>
        </button>
      </div>
    </div>

    <!-- Quick Switcher & Running Tool Indicator -->
    <div class="ml-auto flex items-center gap-1 sm:gap-3 flex-1 md:flex-initial min-w-0 justify-end">
      <div
        v-if=" currentTool "
        class="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/5 border border-white/10"
      >
        <span
          class="w-1.5 h-1.5 rounded-full"
          :class="activeConsumers > 0 || isInitialized ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'"
        ></span>
        <span class="text-xs leading-none">{{ currentTool.icon }}</span>
        <span class="text-[9px] font-black uppercase tracking-widest text-slate-200">{{ currentTool.name }}</span>
      </div>

      <div class="flex items-center gap-0.5 sm:gap-1 md:gap-2 overflow-x-auto no-scrollbar max-w-full">
        <button
          v-for=" tool in activeTools "
          :key="tool.id"
          type="button"
          class="min-w-11 min-h-11 md:min-w-0 md:min-h-0 flex items-center justify-center shrink-0 cursor-pointer group"
          @click="emit( 'select-tool', tool.id )"
          :title="isToolProducingAudio(tool.id) ? `${tool.name} (Playing Audio)` : (currentModule === tool.id ? `${tool.name} (Viewing)` : `Switch to ${tool.name}`)"
          :aria-label="tool.name"
        >
          <span
            class="h-2.5 rounded-full transition-all block"
            :class="currentModule === tool.id
              ? (isToolProducingAudio(tool.id) ? 'bg-rose-400 w-7 shadow-[0_0_8px_rgba(251,113,133,0.7)]' : 'bg-indigo-400 w-7 shadow-[0_0_8px_rgba(129,140,248,0.6)]')
              : (isToolProducingAudio(tool.id) ? 'bg-rose-400 w-2.5 animate-pulse shadow-[0_0_8px_rgba(251,113,133,0.7)]' : 'bg-white/15 group-hover:bg-white/35 w-2.5')"
          ></span>
        </button>
        <div class="w-px h-3 bg-white/10 mx-1 shrink-0"></div>
        <button
          type="button"
          class="min-w-11 min-h-11 md:min-w-0 md:min-h-0 flex items-center justify-center shrink-0 cursor-pointer group"
          @click="emit( 'navigate', 'dashboard' )"
          title="Tonic Dashboard"
          aria-label="Tonic Dashboard"
        >
          <span
            class="h-2.5 rounded-full transition-all block"
            :class="currentModule === 'dashboard' ? 'bg-white w-7' : 'bg-white/15 group-hover:bg-white/35 w-2.5'"
          ></span>
        </button>
      </div>
    </div>
  </div>
</template>
