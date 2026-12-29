<script setup lang="ts">
import { computed } from 'vue';
import LocalSettingsDrawer from '../../../components/settings/LocalSettingsDrawer.vue';
import EngineSettings from '../../../components/settings/EngineSettings.vue';

const props = defineProps<{
  isOpen: boolean;
  isInitialized: boolean;
  verticalScale: number;
  perspective: number;
  hueShift: number;
}>();

const emit = defineEmits<{
  ( e: 'close' ): void;
  ( e: 'update:verticalScale', value: number ): void;
  ( e: 'update:perspective', value: number ): void;
  ( e: 'update:hueShift', value: number ): void;
  ( e: 'export', format: 'png' | 'json' ): void;
}>();

const drawerCategories = computed( () => [
  { id: 'Engine', label: 'Engine', description: 'Global Audio Settings', showIndicator: props.isInitialized },
  { id: 'Visuals', label: '3D Config', description: 'Visualizer Perspective', showIndicator: false },
  { id: 'Exports', label: 'Exports', description: 'Save Analysis Data', showIndicator: false }
] );
</script>

<template>
  <LocalSettingsDrawer
    :is-open="isOpen"
    :categories="drawerCategories"
    @close="emit( 'close' )"
  >
    <template #Engine>
      <EngineSettings />
    </template>
    <template #Visuals>
      <div class="space-y-6">
        <div class="space-y-4">
          <label class="flex justify-between text-[9px] text-slate-400 uppercase tracking-[0.2em] font-bold">
            Vertical Scale
            <span class="text-indigo-400 font-mono">{{ verticalScale.toFixed(1) }}x</span>
          </label>
          <input
            type="range"
            :value="verticalScale"
            @input="emit( 'update:verticalScale', Number( ( $event.target as HTMLInputElement ).value ) )"
            min="0.5"
            max="3.0"
            step="0.1"
            class="w-full h-1.5 bg-white/5 rounded-full appearance-none cursor-pointer accent-indigo-400"
          >
        </div>

        <div class="space-y-4">
          <label class="flex justify-between text-[9px] text-slate-400 uppercase tracking-[0.2em] font-bold">
            Depth perspective
            <span class="text-indigo-400 font-mono">{{ perspective.toFixed(1) }}x</span>
          </label>
          <input
            type="range"
            :value="perspective"
            @input="emit( 'update:perspective', Number( ( $event.target as HTMLInputElement ).value ) )"
            min="0.1"
            max="1.0"
            step="0.1"
            class="w-full h-1.5 bg-white/5 rounded-full appearance-none cursor-pointer accent-indigo-400"
          >
        </div>

        <div class="space-y-4">
          <label class="flex justify-between text-[9px] text-slate-400 uppercase tracking-[0.2em] font-bold">
            Heatmap Hue Shift
            <span class="text-indigo-400 font-mono">{{ hueShift }}°</span>
          </label>
          <input
            type="range"
            :value="hueShift"
            @input="emit( 'update:hueShift', Number( ( $event.target as HTMLInputElement ).value ) )"
            min="0"
            max="360"
            step="1"
            class="w-full h-1.5 bg-white/5 rounded-full appearance-none cursor-pointer accent-indigo-400"
            aria-label="Spectrum Hue Shift"
          >
        </div>
      </div>
    </template>
    <template #Exports>
      <div class="space-y-4">
        <p class="text-[11px] text-slate-500 leading-relaxed">
          Export the current spectral analysis data for external processing or documentation.
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            @click="emit( 'export', 'png' )"
            class="px-4 py-8 rounded-2xl bg-slate-900 border border-emerald-500/20 hover:border-emerald-500/50 hover:bg-emerald-500/10 transition-all group flex flex-col items-center gap-3"
          >
            <span class="text-2xl opacity-50 group-hover:opacity-100 group-hover:scale-110 transition-all">📷</span>
            <span class="text-[10px] uppercase font-black tracking-widest text-emerald-400">Export PNG</span>
          </button>
          <button
            @click="emit( 'export', 'json' )"
            class="px-4 py-8 rounded-2xl bg-slate-900 border border-amber-500/20 hover:border-amber-500/50 hover:bg-amber-500/10 transition-all group flex flex-col items-center gap-3"
          >
            <span class="text-2xl opacity-50 group-hover:opacity-100 group-hover:scale-110 transition-all">📊</span>
            <span class="text-[10px] uppercase font-black tracking-widest text-amber-400">Export JSON</span>
          </button>
        </div>
      </div>
    </template>
  </LocalSettingsDrawer>
</template>
