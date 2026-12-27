<script setup lang="ts">
import { computed } from 'vue';
import EngineSettings from '../../../components/settings/EngineSettings.vue';
import LocalSettingsDrawer from '../../../components/settings/LocalSettingsDrawer.vue';

const props = defineProps<{
  isOpen: boolean;
  isInitialized: boolean;
  showPlayedNotes: boolean;
  showScaleNotes: boolean;
  showCAGED: boolean;
  selectedCAGEDShape: 'C' | 'A' | 'G' | 'E' | 'D';
}>();

const emit = defineEmits<{
  ( e: 'close' ): void;
  ( e: 'update:showPlayedNotes', val: boolean ): void;
  ( e: 'update:showScaleNotes', val: boolean ): void;
  ( e: 'update:showCAGED', val: boolean ): void;
  ( e: 'update:selectedCAGEDShape', val: 'C' | 'A' | 'G' | 'E' | 'D' ): void;
}>();

const drawerCategories = computed( () => [
  {
    id: 'General',
    label: 'General',
    description: 'Fretboard & Visuals',
    showIndicator: !props.showPlayedNotes || props.showCAGED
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
      <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div class="space-y-6">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-white font-bold text-base">Show Played Notes</h3>
              <p class="text-xs text-slate-500 uppercase tracking-widest font-mono">Input Detection</p>
            </div>
            <button
              @click="emit( 'update:showPlayedNotes', !showPlayedNotes )"
              class="w-12 h-6 rounded-full transition-colors relative"
              :class="showPlayedNotes ? 'bg-sky-500' : 'bg-slate-700'"
            >
              <div
                class="w-4 h-4 rounded-full bg-white absolute top-1 transition-all"
                :class="showPlayedNotes ? 'right-1' : 'left-1'"
              ></div>
            </button>
          </div>

          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-white font-bold text-base">Show Scale Notes</h3>
              <p class="text-xs text-slate-500 uppercase tracking-widest font-mono">Theoretical Pattern</p>
            </div>
            <button
              @click="emit( 'update:showScaleNotes', !showScaleNotes )"
              class="w-12 h-6 rounded-full transition-colors relative"
              :class="showScaleNotes ? 'bg-emerald-500' : 'bg-slate-700'"
            >
              <div
                class="w-4 h-4 rounded-full bg-white absolute top-1 transition-all"
                :class="showScaleNotes ? 'right-1' : 'left-1'"
              ></div>
            </button>
          </div>
        </div>

        <div class="md:col-span-2 border-t border-white/5 pt-6">
          <div
            class="flex items-center justify-between cursor-pointer"
            @click="emit( 'update:showCAGED', !showCAGED )"
          >
            <div>
              <h3 class="text-white font-bold text-base">CAGED Mode</h3>
              <button
                @click.stop="emit( 'update:showCAGED', !showCAGED )"
                class="text-xs uppercase tracking-widest font-mono px-2 py-0.5 rounded hover:bg-white/10 transition-all"
                :class="showCAGED ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'"
              >{{ showCAGED ? 'Active' : 'Inactive' }}</button>
            </div>
            <button
              @click="emit( 'update:showCAGED', !showCAGED )"
              class="w-12 h-6 rounded-full transition-colors relative"
              :class="showCAGED ? 'bg-indigo-500' : 'bg-slate-700'"
            >
              <div
                class="w-4 h-4 rounded-full bg-white absolute top-1 transition-all"
                :class="showCAGED ? 'right-1' : 'left-1'"
              ></div>
            </button>
          </div>
          <p class="text-[11px] text-slate-500 mb-4 leading-relaxed px-1">
            Overlay CAGED system box shapes on the fretboard to visualize scale positions.
          </p>

          <div class="flex gap-2 mt-4">
            <button
              v-for="shape in ( ['C', 'A', 'G', 'E', 'D'] as const )"
              :key="shape"
              @click="emit( 'update:selectedCAGEDShape', shape ); emit( 'update:showCAGED', true )"
              class="w-10 h-10 rounded-xl text-xs font-black transition-all flex items-center justify-center border"
              :class="showCAGED && selectedCAGEDShape === shape ? 'bg-indigo-500 border-indigo-400 text-white shadow-lg shadow-indigo-500/20' : 'bg-slate-800 border-slate-700 text-slate-500 hover:text-white hover:bg-slate-700'"
            >{{ shape }}</button>
          </div>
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
