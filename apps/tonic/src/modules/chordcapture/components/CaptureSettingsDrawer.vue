<script setup lang="ts">
import { computed } from 'vue';
import EngineSettings from '../../../components/settings/EngineSettings.vue';
import LocalSettingsDrawer from '../../../components/settings/LocalSettingsDrawer.vue';

const props = defineProps<{
  isOpen: boolean;
  isInitialized: boolean;
  showInputNotes: boolean;
  showChordNotes: boolean;
  showFretboard: boolean;
}>();

const emit = defineEmits<{
  ( e: 'close' ): void;
  ( e: 'update:showInputNotes', val: boolean ): void;
  ( e: 'update:showChordNotes', val: boolean ): void;
  ( e: 'update:showFretboard', val: boolean ): void;
}>();

const drawerCategories = computed( () => [
  {
    id: 'General',
    label: 'General',
    description: 'Fretboard & Visuals',
    showIndicator: !props.showInputNotes || !props.showChordNotes || props.showFretboard
  },
  {
    id: 'Engine',
    label: 'Engine',
    description: 'Global Audio Processing',
    showIndicator: props.isInitialized
  }
] );
</script>

<template>
  <LocalSettingsDrawer
    :is-open="isOpen"
    :categories="drawerCategories"
    @close="emit( 'close' )"
  >
    <template #General>
      <div class="p-6 space-y-6">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-white font-bold text-base">Show Input Notes</h3>
            <p class="text-xs text-slate-500 uppercase tracking-widest font-mono">Real-time Spectrum</p>
          </div>
          <button
            @click="emit( 'update:showInputNotes', !showInputNotes )"
            class="w-12 h-6 rounded-full transition-colors relative"
            :class="showInputNotes ? 'bg-sky-500' : 'bg-slate-700'"
          >
            <div
              class="w-4 h-4 rounded-full bg-white absolute top-1 transition-all"
              :class="showInputNotes ? 'right-1' : 'left-1'"
            ></div>
          </button>
        </div>

        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-white font-bold text-base">Show Chord Voicing</h3>
            <p class="text-xs text-slate-500 uppercase tracking-widest font-mono">Theoretical Map</p>
          </div>
          <button
            @click="emit( 'update:showChordNotes', !showChordNotes )"
            class="w-12 h-6 rounded-full transition-colors relative"
            :class="showChordNotes ? 'bg-emerald-500' : 'bg-slate-700'"
          >
            <div
              class="w-4 h-4 rounded-full bg-white absolute top-1 transition-all"
              :class="showChordNotes ? 'right-1' : 'left-1'"
            ></div>
          </button>
        </div>

        <div class="p-4 rounded-xl bg-white/5 border border-white/5 text-xs text-slate-400 leading-relaxed">
          <p>
            Toggle these layers to isolate incoming audio detection (Sky Blue) from predicted chord voicings
            (Emerald).
          </p>
        </div>

        <div class="flex items-center justify-between pt-4 border-t border-white/5">
          <div>
            <h3 class="text-white font-bold text-base">Show Fretboard</h3>
            <p class="text-xs text-slate-500 uppercase tracking-widest font-mono">Full-Width Visualizer</p>
          </div>
          <button
            @click="emit( 'update:showFretboard', !showFretboard )"
            class="w-12 h-6 rounded-full transition-colors relative"
            :class="showFretboard ? 'bg-amber-500' : 'bg-slate-700'"
          >
            <div
              class="w-4 h-4 rounded-full bg-white absolute top-1 transition-all"
              :class="showFretboard ? 'right-1' : 'left-1'"
            ></div>
          </button>
        </div>
      </div>
    </template>

    <template #Engine>
      <div class="space-y-6">
        <EngineSettings />
      </div>
    </template>
  </LocalSettingsDrawer>
</template>
