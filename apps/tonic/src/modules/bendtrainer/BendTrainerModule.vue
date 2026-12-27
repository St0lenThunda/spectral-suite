<script setup lang="ts">
/**
 * BendTrainerModule.vue
 *
 * The "Pitch Staircase" Bend Trainer — a visual practice tool for guitarists
 * learning to bend notes to precise pitch targets.
 */
import { ref, computed, watch, onActivated, onDeactivated } from 'vue';
import {
  useBendTrainer,
  useAudioEngine,
  Fretboard,
  Note
} from '@spectralsuite/core';
import IntelligenceButton from '../../components/IntelligenceButton.vue';
import LocalSettingsDrawer from '../../components/settings/LocalSettingsDrawer.vue';
import SettingsToggle from '../../components/settings/SettingsToggle.vue';
import EngineSettings from '../../components/settings/EngineSettings.vue';
import PitchStaircase from './components/PitchStaircase.vue';

const {
  startingNote,
  targetSemitones,
  tolerance,
  bendCents,
  targetCents,
  isOnTarget,
  isInBluesZone,
  stairSteps,
  holdSeconds,
  attemptHistory,
  setStartingNote,
} = useBendTrainer();

const { init, isInitialized, activate, deactivate } = useAudioEngine();

onActivated( () => { activate(); } );
onDeactivated( () => { deactivate(); } );

watch( isInitialized, ( val ) => { if ( val ) activate(); } );

const emit = defineEmits<{
  ( e: 'back' ): void;
}>();

const isSettingsOpen = ref( false );
const isFretboardOpen = ref( false );
const showLegend = ref( true );

const TARGET_PRESETS = [
  { label: '½ Step', semitones: 1.0 },
  { label: 'Full', semitones: 2.0 },
  { label: '1 ½', semitones: 3.0 },
  { label: '2 Steps', semitones: 4.0 }
];

const drawerCategories = [
  { id: 'Targets', label: 'Bend Targets', description: 'Configure target intervals and tolerance' },
  { id: 'Display', label: 'Display', description: 'Visual overlays and UI settings' },
  { id: 'Engine', label: 'Audio Engine', description: 'Microphone and pitch tracking pipeline' }
];

const STANDARD_TUNING_MIDI = [64, 59, 55, 50, 45, 40]; // E4, B3, G3, D3, A2, E2

const handleFretAction = ( stringNum: number, fret: number ) => {
  const openMidi = STANDARD_TUNING_MIDI[stringNum - 1];
  if ( openMidi === undefined ) return;

  const noteMidi = openMidi + fret;
  const noteName = Note.fromMidi( noteMidi );
  if ( noteName ) {
    setStartingNote( noteName );
    isFretboardOpen.value = false;
  }
};

const startingNoteDisplay = computed( () => {
  if ( !startingNote.value ) return '—';
  return startingNote.value;
} );

const bendCentsDisplay = computed( () => {
  if ( bendCents.value <= 0 ) return '0c';
  return `+${Math.round( bendCents.value )}c`;
} );

const accuracyPercent = computed( () => {
  if ( attemptHistory.value.length === 0 ) return null;
  const hits = attemptHistory.value.filter( a => a.held ).length;
  return Math.round( ( hits / attemptHistory.value.length ) * 100 );
} );
</script>

<template>
  <div class="p-6">
    <!-- ─── HEADER ─────────────────────────────────────────────── -->
    <header class="mb-4 flex justify-between items-end">
      <div>
        <button
          @click="emit( 'back' )"
          class="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-white transition-colors mb-4 flex items-center gap-2"
        >
          <span>←</span> Back to Tonic
        </button>
        <h2 class="text-3xl font-black text-white italic uppercase tracking-tighter">
          Pitch <span class="text-amber-500">Stairway</span>
        </h2>
        <p class="text-slate-500 text-[10px] font-mono uppercase tracking-[0.2em] mt-1">
          Precision Bend Practice · To Heaven
        </p>
      </div>
      <div class="flex items-center gap-4">
        <SettingsToggle
          :is-open="isSettingsOpen"
          @click="isSettingsOpen = !isSettingsOpen"
        />
        <IntelligenceButton toolId="bendtrainer" />
      </div>
    </header>

    <!-- ─── SETTINGS DRAWER ───────────────────────────────────── -->
    <LocalSettingsDrawer
      :is-open="isSettingsOpen"
      :categories="drawerCategories"
      @close="isSettingsOpen = false"
    >
      <template #Targets>
        <div class="space-y-4 p-4">
          <div>
            <label class="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block mb-2">
              Target Semitones
            </label>
            <input
              type="range"
              min="0.5"
              max="3"
              step="0.5"
              v-model.number="targetSemitones"
              class="w-full accent-amber-500"
            />
            <p class="text-[10px] text-slate-500 font-mono mt-1">
              {{ targetSemitones }} semitones ({{ targetCents }}c)
            </p>
          </div>

          <div>
            <label class="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block mb-2">
              Tolerance (±cents)
            </label>
            <input
              type="range"
              min="5"
              max="20"
              step="5"
              v-model.number="tolerance"
              class="w-full accent-amber-500"
            />
            <p class="text-[10px] text-slate-500 font-mono mt-1">
              ±{{ tolerance }}c
            </p>
          </div>
        </div>
      </template>

      <template #Display>
        <div class="p-4 space-y-4">
          <label class="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 cursor-pointer hover:bg-white/10 transition-colors">
            <div>
              <span class="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block mb-1">Color Legend</span>
              <span class="text-[9px] font-mono text-slate-500">Show step color meanings</span>
            </div>
            <div class="relative inline-flex items-center cursor-pointer pointer-events-auto">
              <input type="checkbox" v-model="showLegend" class="sr-only peer" />
              <div class="w-9 h-5 bg-black/40 rounded-full peer peer-checked:bg-amber-500/80 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full peer-checked:after:bg-white border border-white/10 shadow-inner"></div>
            </div>
          </label>
        </div>
      </template>

      <template #Engine>
        <EngineSettings />
      </template>
    </LocalSettingsDrawer>

    <!-- ─── INIT PROMPT ── -->
    <div
      v-if=" !isInitialized "
      class="flex flex-col items-center justify-center py-20"
    >
      <button
        @click="init()"
        class="px-10 py-5 bg-amber-500/20 border border-amber-500/30 rounded-2xl text-amber-400 font-black uppercase tracking-widest text-xs hover:bg-amber-500/30 hover:border-amber-500/50 transition-all"
      >
        🎤 Enable Microphone
      </button>
      <p class="text-slate-600 text-[10px] font-mono uppercase tracking-widest mt-4">
        Tap to activate pitch detection
      </p>
    </div>

    <!-- ─── MAIN CONTENT ────────────────────────────────────────── -->
    <div
      v-else
      class="space-y-6"
    >
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- LEFT: PITCH STAIRCASE (2/3 width on desktop) -->
        <div class="lg:col-span-2 relative">
          <!-- FRETBOARD POPOVER -->
          <transition name="popover">
            <div
              v-if=" isFretboardOpen "
              class="absolute inset-0 z-50 flex flex-col items-center justify-center p-6 bg-black/40 backdrop-blur-2xl rounded-3xl"
            >
              <div class="w-full max-w-4xl bg-slate-900/80 border border-white/10 rounded-2xl p-6 shadow-2xl relative">
                <button
                  @click="isFretboardOpen = false"
                  class="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-slate-400 hover:bg-white/10 hover:text-white transition-all"
                >✕</button>
                <p class="text-[10px] font-black uppercase tracking-[0.4em] text-amber-500 mb-6 text-center">
                  Select Starting Note
                </p>
                <Fretboard
                  instrument="guitar"
                  tuning-preset="standard"
                  :num-frets="15"
                  :interactive="true"
                  :active-notes="startingNote ? [startingNote] : []"
                  @fret-click="handleFretAction"
                />
              </div>
            </div>
          </transition>

          <PitchStaircase
            :stair-steps="stairSteps"
            :bend-cents="bendCents"
            :is-on-target="isOnTarget"
            :is-in-blues-zone="isInBluesZone"
            :starting-note="startingNote"
            :show-legend="showLegend"
            @open-fretboard="isFretboardOpen = !isFretboardOpen"
          />
        </div>

        <!-- RIGHT: SIDEBAR (1/3 width on desktop) -->
        <div class="space-y-4">
          <!-- TARGET SELECTOR -->
          <div class="p-5 rounded-2xl bg-white/5 border border-white/5 backdrop-blur-xl">
            <p class="text-[9px] font-black uppercase tracking-[0.3em] text-slate-500 mb-3">
              Bend Target
            </p>
            <div class="flex gap-2">
              <button
                v-for=" preset in TARGET_PRESETS "
                :key="preset.label"
                @click="targetSemitones = preset.semitones"
                class="flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                :class="targetSemitones === preset.semitones
                  ? 'bg-amber-500/20 border border-amber-500/40 text-amber-400'
                  : 'bg-white/5 border border-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200'"
              >{{ preset.label }}</button>
            </div>
          </div>

          <!-- BEND STATUS HUD -->
          <div class="p-5 rounded-2xl bg-white/5 border border-white/5 backdrop-blur-xl space-y-3">
            <p class="text-[9px] font-black uppercase tracking-[0.3em] text-slate-500">
              Bend Status
            </p>

            <div class="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5">
              <div>
                <span class="block text-[8px] font-black text-slate-500 uppercase tracking-widest mb-0.5">Note
                  Anchor</span>
                <span class="text-xl font-black text-white italic tracking-tighter">{{ startingNoteDisplay }}</span>
              </div>
              <button
                @click="isFretboardOpen = !isFretboardOpen"
                class="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[9px] font-black uppercase tracking-widest text-amber-400 hover:bg-amber-500/20 hover:border-amber-500/40 transition-all flex items-center gap-2"
              >
                <span>Change</span>
                <span class="text-[10px]">🎸</span>
              </button>
            </div>

            <div class="flex justify-between items-baseline">
              <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Distance</span>
              <span
                class="text-lg font-mono font-black transition-colors"
                :class="isOnTarget ? 'text-green-400' : isInBluesZone ? 'text-amber-400' : 'text-slate-200'"
              >{{ bendCentsDisplay }}</span>
            </div>

            <div class="flex justify-between items-baseline">
              <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Target</span>
              <span class="text-sm font-mono font-bold text-amber-500/60">{{ targetCents }}c</span>
            </div>

            <div
              v-if=" isOnTarget "
              class="mt-2 p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-center"
            >
              <p class="text-[9px] font-black uppercase tracking-[0.3em] text-green-400/60 mb-1">Holding</p>
              <p class="text-2xl font-black text-green-400 font-mono">
                {{ holdSeconds.toFixed( 1 ) }}<span class="text-sm text-green-400/50">s</span>
              </p>
            </div>

            <div
              v-if=" isInBluesZone && !isOnTarget "
              class="mt-2 p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-center"
            >
              <p class="text-[9px] font-black uppercase tracking-[0.3em] text-blue-400/60">
                ♪ Blues ¼ Bend
              </p>
            </div>
          </div>

          <!-- ATTEMPT HISTORY -->
          <div
            v-if=" attemptHistory.length > 0 "
            class="p-5 rounded-2xl bg-white/5 border border-white/5 backdrop-blur-xl"
          >
            <div class="flex justify-between items-baseline mb-3">
              <p class="text-[9px] font-black uppercase tracking-[0.3em] text-slate-500">History</p>
              <p
                v-if=" accuracyPercent !== null "
                class="text-[10px] font-mono font-bold"
                :class="accuracyPercent >= 70 ? 'text-green-400' : accuracyPercent >= 40 ? 'text-amber-400' : 'text-red-400'"
              >{{ accuracyPercent }}%</p>
            </div>
            <div class="flex gap-1.5 flex-wrap">
              <div
                v-for=" ( attempt, idx ) in attemptHistory "
                :key="idx"
                class="w-3 h-3 rounded-full transition-all"
                :class="attempt.held ? 'bg-green-500' : 'bg-red-500/40'"
                :title="attempt.held
                  ? `Hit! ${Math.round( attempt.actualCents )}c / ${attempt.targetCents}c`
                  : `Miss: ${Math.round( attempt.actualCents )}c / ${attempt.targetCents}c`"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.popover-enter-active,
.popover-leave-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.popover-enter-from,
.popover-leave-to {
  opacity: 0;
  transform: scale(0.95) translateY(10px);
}
</style>
