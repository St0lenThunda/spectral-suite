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
    class="fixed bottom-0 left-0 right-0 h-16 bg-spectral-950 border-t border-white/5 backdrop-blur-xl flex items-center px-8 z-50 transition-transform duration-500 ease-out will-change-transform"
    :class="showNavs ? 'translate-y-0' : 'translate-y-full'"
  >
    <div class="flex items-center gap-8 overflow-x-auto no-scrollbar scroll-smooth w-full md:w-auto">
      <div class="flex flex-col shrink-0 group relative">
        <div class="flex items-center justify-between mb-1.5">
          <span class="text-[8px] uppercase tracking-[0.3em] text-slate-400 font-black">Input Gain</span>
          <span
            class="text-[8px] font-mono text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity"
          >{{ Math.round( inputGain * 100 ) }}%</span>
        </div>

        <div class="relative w-32 h-1.5 bg-slate-900 rounded-full overflow-hidden border border-white/5">
          <!-- Background Meter (Volume) -->
          <div
            class="absolute inset-y-0 left-0 bg-linear-to-r from-emerald-500/40 to-cyan-500/40 transition-all duration-75"
            :style="{ width: volumeLevel + '%' }"
          ></div>

          <!-- Interactive Slider Overlay -->
          <input
            type="range"
            min="0"
            max="2"
            step="0.01"
            :value="inputGain"
            @input="handleGainChange"
            class="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            aria-label="Global Input Gain"
          />

          <!-- Visual Handle/Progress -->
          <div
            class="absolute inset-y-0 left-0 bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)] pointer-events-none transition-all"
            :style="{ width: ( inputGain / 2 ) * 100 + '%' }"
          ></div>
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
        class="flex items-center gap-2 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 shrink-0"
      >
        <span class="w-2 h-2 rounded-full bg-rose-400 animate-pulse"></span>
        <button
          type="button"
          @click="emit( 'navigate', source.id )"
          class="text-[10px] font-black uppercase tracking-wider text-rose-200 hover:text-white transition-colors"
          :title="`Audio source: ${source.name}`"
        >
          {{ source.icon }} {{ source.name }}
          <span v-if="source.detail" class="text-rose-300/80 font-mono">({{ source.detail }})</span>
        </button>
        <button
          type="button"
          @click="source.stop()"
          class="text-[9px] text-rose-300 hover:text-white px-1"
          :title="`Stop ${source.name}`"
          :aria-label="`Stop ${source.name}`"
        >■</button>
      </div>
    </div>

    <!-- Quick Switcher & Running Tool Indicator -->
    <div class="ml-auto flex items-center gap-3">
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

      <div class="flex items-center gap-2">
        <button
          v-for=" tool in activeTools "
          :key="tool.id"
          type="button"
          class="h-2.5 rounded-full transition-all cursor-pointer flex items-center justify-center"
          :class="currentModule === tool.id
            ? (isToolProducingAudio(tool.id) ? 'bg-rose-400 w-7 shadow-[0_0_8px_rgba(251,113,133,0.7)]' : 'bg-indigo-400 w-7 shadow-[0_0_8px_rgba(129,140,248,0.6)]')
            : (isToolProducingAudio(tool.id) ? 'bg-rose-400 w-2.5 animate-pulse shadow-[0_0_8px_rgba(251,113,133,0.7)]' : 'bg-white/15 hover:bg-white/35 w-2.5')"
          @click="emit( 'select-tool', tool.id )"
          :title="isToolProducingAudio(tool.id) ? `${tool.name} (Playing Audio)` : (currentModule === tool.id ? `${tool.name} (Viewing)` : `Switch to ${tool.name}`)"
          :aria-label="tool.name"
        ></button>
        <div class="w-px h-3 bg-white/10 mx-1"></div>
        <button
          type="button"
          class="h-2.5 rounded-full transition-all cursor-pointer"
          :class="currentModule === 'dashboard' ? 'bg-white w-7' : 'bg-white/15 hover:bg-white/35 w-2.5'"
          @click="emit( 'navigate', 'dashboard' )"
          title="Tonic Dashboard"
          aria-label="Tonic Dashboard"
        ></button>
      </div>
    </div>
  </div>
</template>
