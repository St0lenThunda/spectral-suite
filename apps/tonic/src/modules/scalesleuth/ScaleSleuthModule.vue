<script setup lang="ts">
/**
 * ScaleSleuth Pro Module
 * 
 * This is the main interface for the Scale Detection engine.
 * It combines real-time frequency analysis with music theory to suggest
 * potential scales based on the notes a user plays.
 */
import { ref, computed, Transition, onActivated, onDeactivated, watch } from 'vue';
import { useScaleSleuth, useAudioEngine, SynthEngine, Note } from '@spectralsuite/core';
import IntelligenceButton from '../../components/IntelligenceButton.vue';
import SettingsToggle from '../../components/settings/SettingsToggle.vue';
import { useToolInfo } from '../../composables/useToolInfo';
import SleuthSettingsDrawer from './components/SleuthSettingsDrawer.vue';
import ScaleAnalysisPanel from './components/ScaleAnalysisPanel.vue';
import ScaleSuggestionsPanel from './components/ScaleSuggestionsPanel.vue';
import ScaleFretboardPanel from './components/ScaleFretboardPanel.vue';

const {
  pitch,
  clarity,
  currentNote,
  detectedNotes,
  noteWeights,
  potentialScales,
  isLocked,
  lockScale,
  clearNotes,
} = useScaleSleuth();

const { init, isInitialized, activate, deactivate } = useAudioEngine();
useToolInfo();

// --- UI / Interaction State ---
const isSettingsOpen = ref( false );
const selectedScale = ref<string | null>( null );
const showDegrees = ref( false );
const showPlayedNotes = ref( true );
const showScaleNotes = ref( true );
const showCAGED = ref( false );
const selectedCAGEDShape = ref<'C' | 'A' | 'G' | 'E' | 'D'>( 'E' );

// Playback (Audio) state
const playbackNote = ref<string | null>( null );
const isPlaying = ref( false );
const playingScaleName = ref<string | null>( null );
let playbackAborted = false;

const effectiveScale = computed( () => {
  if ( selectedScale.value ) return selectedScale.value;
  return potentialScales.value[0]?.name || null;
} );

const scaleNotes = computed( () => {
  const targetName = effectiveScale.value;
  if ( !targetName ) return [];
  const found = potentialScales.value.find( s => s.name === targetName );
  return found ? found.notes : [];
} );

const degreeLabels = computed( () => {
  const targetName = effectiveScale.value;
  if ( !targetName ) return {};
  const found = potentialScales.value.find( s => s.name === targetName );
  if ( !found || !found.romanIntervals ) return {};

  const mapping: Record<string, string> = {};
  found.notes.forEach( ( note, i ) => {
    const degree = found.romanIntervals?.[i];
    if ( degree ) mapping[note] = degree;
  } );
  return mapping;
} );

const cagedRange = computed( () => {
  if ( !showCAGED.value || !effectiveScale.value ) return undefined;

  const rootNote = effectiveScale.value.split( ' ' )[0];
  if ( !rootNote ) return undefined;

  const rootChroma = Note.chroma( rootNote );
  if ( rootChroma === undefined ) return undefined;

  const r6 = ( rootChroma - ( Note.chroma( 'E' ) || 0 ) + 12 ) % 12;
  const r5 = ( rootChroma - ( Note.chroma( 'A' ) || 0 ) + 12 ) % 12;

  let baseRange: [number, number];

  switch ( selectedCAGEDShape.value ) {
    case 'E': baseRange = [r6, r6 + 3]; break;
    case 'A': baseRange = [r5, r5 + 3]; break;
    case 'G': baseRange = [r6 - 3, r6]; break;
    case 'C': baseRange = [r5 - 3, r5]; break;
    case 'D': baseRange = [r6 + 2, r6 + 5]; break;
    default: baseRange = [0, 24];
  }

  if ( baseRange[0] < 0 ) {
    baseRange[0] += 12;
    baseRange[1] += 12;
  }

  return baseRange as [number, number];
} );

const handleScaleClick = ( name: string ) => {
  selectedScale.value = name;
  const found = potentialScales.value.find( s => s.name === name );
  if ( found ) {
    lockScale( found.notes );
    showToast( `Detection Locked: ${name}` );
  }
};

const emit = defineEmits<{
  ( e: 'back' ): void
}>();

// --- Notification Logic ---
const toastVisible = ref( false );
const toastMessage = ref( '' );
let toastTimeout: ReturnType<typeof setTimeout> | null = null;

const showToast = ( msg: string ) => {
  toastMessage.value = msg;
  toastVisible.value = true;
  if ( toastTimeout ) clearTimeout( toastTimeout );
  toastTimeout = setTimeout( () => {
    toastVisible.value = false;
  }, 3500 );
};

const stopScale = () => {
  playbackAborted = true;
  isPlaying.value = false;
  playingScaleName.value = null;
  playbackNote.value = null;
};

const playScale = async ( notes: string[], name: string ) => {
  if ( isPlaying.value ) {
    const wasPlayingThis = playingScaleName.value === name;
    stopScale();
    if ( wasPlayingThis ) return;
    await new Promise( resolve => setTimeout( resolve, 50 ) );
  }

  isPlaying.value = true;
  playingScaleName.value = name;
  playbackAborted = false;

  const synth = SynthEngine.getInstance();
  const interval = 400;

  for ( const note of notes ) {
    if ( playbackAborted ) break;
    playbackNote.value = note;
    const freq = Note.get( note ).freq || Note.freq( `${note}3` ) || Note.freq( `${note}4` ) || 440;
    synth.playNote( freq, interval - 50 );
    await new Promise( resolve => setTimeout( resolve, interval ) );
  }

  if ( !playbackAborted && notes.length > 0 ) {
    playbackNote.value = notes[0]!;
    const freq = Note.freq( `${notes[0]}4` ) || 880;
    synth.playNote( freq, interval - 50 );
    await new Promise( resolve => setTimeout( resolve, interval ) );
  }

  stopScale();
};

onActivated( () => {
  activate();
} );

onDeactivated( () => {
  deactivate();
} );

watch( isInitialized, ( newVal ) => {
  if ( newVal ) activate();
} );
</script>

<template>
  <div class="p-4 sm:p-6">
    <header class="mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div class="min-w-0">
        <button
          @click="emit( 'back' )"
          class="min-h-11 sm:min-h-0 text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-white transition-colors mb-2 sm:mb-4 flex items-center gap-2"
        >
          <span>←</span> Back to Tonic
        </button>
        <h2 class="text-3xl font-black text-white italic uppercase tracking-tighter">Scale <span
            class="text-sky-400">Sleuth</span> <span
            class="text-indigo-400 text-lg"
          >Pro</span></h2>
        <p class="text-slate-500 text-[10px] font-mono uppercase tracking-[0.2em] mt-1">Play notes to identify the scale
          and see it on the fretboard.</p>
      </div>
      <div class="flex flex-col items-start sm:items-end gap-2">
        <div class="flex flex-wrap items-center gap-2 sm:gap-4">
          <IntelligenceButton
            toolId="scalesleuth"
            label="Learn & How-To"
            colorClass="text-indigo-400"
            bgClass="bg-indigo-500/10"
            borderClass="border-indigo-500/20"
          />
          <button
            @click="clearNotes"
            class="min-h-11 sm:min-h-0 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-lg border border-slate-700 transition-all"
          >Reset Detective</button>

          <SettingsToggle
            :is-open="isSettingsOpen"
            @click="isSettingsOpen = !isSettingsOpen"
          />
        </div>
      </div>
    </header>

    <SleuthSettingsDrawer
      :is-open="isSettingsOpen"
      :is-initialized="isInitialized"
      v-model:show-played-notes="showPlayedNotes"
      v-model:show-scale-notes="showScaleNotes"
      v-model:show-c-a-g-e-d="showCAGED"
      v-model:selected-c-a-g-e-d-shape="selectedCAGEDShape"
      @close="isSettingsOpen = false"
    />

    <div class="flex flex-col gap-6 min-w-0">
      <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <ScaleAnalysisPanel
          class="min-w-0"
          :is-locked="isLocked"
          :current-note="currentNote"
          :pitch="pitch"
          :clarity="clarity"
          :detected-notes="detectedNotes"
          :note-weights="noteWeights"
          :degree-labels="degreeLabels"
        />

        <ScaleSuggestionsPanel
          class="min-w-0"
          :potential-scales="potentialScales"
          :selected-scale="selectedScale"
          v-model:show-degrees="showDegrees"
          :is-playing="isPlaying"
          :playing-scale-name="playingScaleName"
          @select-scale="handleScaleClick"
          @play-scale="playScale"
        />
      </div>

      <ScaleFretboardPanel
        class="min-w-0"
        :selected-scale="selectedScale"
        :scale-notes="scaleNotes"
        :detected-notes="detectedNotes"
        :show-played-notes="showPlayedNotes"
        :show-scale-notes="showScaleNotes"
        :show-degrees="showDegrees"
        :degree-labels="degreeLabels"
        :show-c-a-g-e-d="showCAGED"
        :caged-range="cagedRange"
        :playback-note="playbackNote"
        :is-playing="isPlaying"
        :playing-scale-name="playingScaleName"
        @play-scale="playScale"
      />
    </div>

    <Transition name="toast">
      <div
        v-if="toastVisible"
        class="fixed bottom-10 left-1/2 -translate-x-1/2 z-100 max-w-[calc(100vw-2rem)] bg-indigo-600 border border-indigo-400 px-6 sm:px-8 py-4 rounded-2xl shadow-2xl text-white font-black uppercase tracking-widest text-xs flex items-center gap-4 backdrop-blur-3xl"
      >
        <span class="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm shrink-0">🔒</span>
        {{ toastMessage }}
      </div>
    </Transition>

    <div
      v-if="!isInitialized"
      class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/95 backdrop-blur-md px-4"
    >
      <button
        @click="init()"
        class="max-w-full px-6 sm:px-10 py-5 bg-sky-500/20 border border-sky-500/30 rounded-3xl text-sky-400 font-black uppercase tracking-widest text-sm hover:bg-sky-500/30 hover:border-sky-500/50 transition-all shadow-[0_0_40px_rgba(14,165,233,0.2)] hover:shadow-[0_0_60px_rgba(14,165,233,0.4)] flex items-center gap-4"
      >
        <div class="w-3 h-3 rounded-full bg-white animate-pulse"></div>
        Enable Microphone
      </button>
      <p class="text-slate-500 text-[10px] font-mono uppercase tracking-widest mt-6">
        Scale Sleuth requires live audio detection
      </p>
    </div>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.toast-enter-from,
.drawer-enter-active,
.drawer-leave-active {
  transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
  max-height: 500px;
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
  max-height: 0;
  transform: translateY(-10px);
}

.glass-card {
  backdrop-filter: blur(24px);
  border: 1px solid rgba(255, 255, 255, 0.05);
  background-color: rgba(255, 255, 255, 0.02);
  transition: all 0.3s ease;
}

.morph-swell-enter-active,
.morph-swell-leave-active {
  transition: all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.morph-swell-enter-from,
.morph-swell-leave-to {
  opacity: 0;
  transform: scale(0.85);
}

.animate-content-swell {
  animation: content-fade-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards 0.2s;
  opacity: 0;
  transform: translateY(10px);
}

@keyframes content-fade-in {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
