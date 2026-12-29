<script setup lang="ts">
import { ref, computed, onActivated, onDeactivated, watch } from 'vue'
import { useChordCapture, useAudioEngine, ChordEngine, SynthEngine, type ChordMatch, Fretboard } from '@spectralsuite/core'
import IntelligenceButton from '../../components/IntelligenceButton.vue';
import ContextDrawer from '../../components/ui/ContextDrawer.vue';
import ChordForgePanel from '../chordforge/ChordForgePanel.vue';
import ScaleSleuthPanel from '../scalesleuth/ScaleSleuthPanel.vue';
import CaptureTray from './CaptureTray.vue';
import LiveMonitor from './LiveMonitor.vue';
import SettingsToggle from '../../components/settings/SettingsToggle.vue';
import CaptureInitScreen from './components/CaptureInitScreen.vue';
import CaptureSettingsDrawer from './components/CaptureSettingsDrawer.vue';
import HarmonicSuggestions from './components/HarmonicSuggestions.vue';
import CaptureLedger from './components/CaptureLedger.vue';

// --- UI / Interaction State ---
const isSettingsOpen = ref( false );
const showInputNotes = ref( true );
const showChordNotes = ref( true );
const showFretboard = ref( false );

const {
  pitch,
  clarity,
  currentNote,
  capturedNotes,
  detectedChords,
  chordHistory,
  keyCenter,
  clearNotes,
  captureChord,
  clearHistory,
  getFormattedLedger
} = useChordCapture()
const { init, isInitialized, error, activate, deactivate } = useAudioEngine()

onActivated( () => {
  activate();
});

onDeactivated( () => {
  deactivate();
});

watch( isInitialized, ( newVal ) => {
  if ( newVal ) activate();
});

const topChord = computed( () => detectedChords.value[0] || null );

const suggestions = computed( () => {
  if ( !topChord.value ) return [];
  return ChordEngine.suggestNext( topChord.value.symbol, keyCenter.value );
} );

const selectedChord = ref<ChordMatch | null>( null );
const forgingNotes = ref<string[]>( [] );
const isForgeOpen = ref( false );
const isSleuthOpen = ref( false );

// --- Pause/Freeze Logic ---
const isPaused = ref( false );
const frozenCapturedNotes = ref<string[]>( [] );
const frozenTopChord = ref<ChordMatch | null>( null );
const frozenCurrentNote = ref<string | null>( null );
const frozenPitch = ref<number | null>( null );
const frozenClarity = ref<number | null>( null );

const effectiveCapturedNotes = computed( () => isPaused.value ? frozenCapturedNotes.value : capturedNotes.value );
const effectiveTopChord = computed( () => isPaused.value ? frozenTopChord.value : topChord.value );
const effectiveCurrentNote = computed( () => isPaused.value ? frozenCurrentNote.value : currentNote.value );
const effectivePitch = computed( () => isPaused.value ? frozenPitch.value : pitch.value );
const effectiveClarity = computed( () => isPaused.value ? frozenClarity.value : clarity.value );

// --- Auto-Capture Logic ---
const isAutoCaptureEnabled = ref( false );
const autoCaptureProgress = ref( 0 );
let autoCaptureTimer: ReturnType<typeof setInterval> | null = null;
const HOLD_DURATION = 2000;
const CHECK_INTERVAL = 100;

watch( [effectiveTopChord, effectiveClarity], ( [newChord, newClarity], [oldChord] ) => {
  if ( !isAutoCaptureEnabled.value || isPaused.value ) {
    resetAutoCapture();
    return;
  }

  if ( ( newClarity || 0 ) < 0.8 || !newChord || ( oldChord && newChord.symbol !== oldChord.symbol ) ) {
    resetAutoCapture();
    return;
  }

  if ( !autoCaptureTimer ) {
    startAutoCapture();
  }
} );

const startAutoCapture = () => {
  const startTime = Date.now();
  autoCaptureTimer = setInterval( () => {
    const elapsed = Date.now() - startTime;
    autoCaptureProgress.value = Math.min( 100, ( elapsed / HOLD_DURATION ) * 100 );

    if ( elapsed >= HOLD_DURATION ) {
      togglePause();
      resetAutoCapture();
      SynthEngine.getInstance().playNote( 880, 100, 0.1 );
    }
  }, CHECK_INTERVAL );
};

const resetAutoCapture = () => {
  if ( autoCaptureTimer ) {
    clearInterval( autoCaptureTimer );
    autoCaptureTimer = null;
  }
  autoCaptureProgress.value = 0;
};

const togglePause = () => {
  isPaused.value = !isPaused.value;
  if ( isPaused.value ) {
    frozenCapturedNotes.value = [...capturedNotes.value];
    frozenTopChord.value = topChord.value ? { ...topChord.value } : null;
    frozenCurrentNote.value = currentNote.value;
    frozenPitch.value = pitch.value;
    frozenClarity.value = clarity.value;
  }
};

const openChordDetail = ( chord: ChordMatch ) => {
  selectedChord.value = chord;
  isForgeOpen.value = true;
};

const handleChordUpdate = ( name: string, notes: string[] ) => {
  console.log( 'Forged new chord:', name, notes );
};

const handleChordCapture = ( chord: ChordMatch ) => {
  SynthEngine.getInstance().playChord( chord.notes );
  captureChord( chord );
};

const handleForge = () => {
  forgingNotes.value = [...effectiveCapturedNotes.value];

  if ( effectiveTopChord.value ) {
    selectedChord.value = { ...effectiveTopChord.value };
    if ( forgingNotes.value.length === 0 ) {
      forgingNotes.value = selectedChord.value.notes;
    }
  } else {
    selectedChord.value = null;
  }

  console.log( 'Opening Forge with notes:', forgingNotes.value );
  isForgeOpen.value = true;
};

const start = () => {
  init()
}

const updateKey = ( val: string ) => {
  keyCenter.value = val;
};

const emit = defineEmits<{
  ( e: 'back' ): void
}>()
</script>

<template>
  <div class="chord-capture-module w-full">
    <CaptureInitScreen
      v-if="!isInitialized"
      :error="error"
      @start="start"
    />

    <main
      v-else
      class="w-full flex flex-col items-center gap-6 md:gap-12 animate-fade-in"
    >
      <header class="w-full flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
        <div class="min-w-0">
          <button
            @click="emit( 'back' )"
            class="min-h-11 sm:min-h-0 text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-white transition-colors mb-2 sm:mb-4 flex items-center gap-2"
          >
            <span>←</span> Back to Tonic
          </button>
          <h2 class="text-3xl font-black text-white italic uppercase tracking-tighter">Session <span
              class="text-indigo-400"
            >View</span></h2>
          <p class="text-slate-500 text-[10px] font-mono uppercase tracking-[0.2em] mt-1">Harmonic Context & Flow</p>
        </div>

        <div class="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            @click="isSleuthOpen = true"
            class="h-11 sm:h-10 px-4 rounded-xl bg-slate-800/50 border border-white/5 text-slate-300 font-bold uppercase text-[10px] tracking-widest flex items-center gap-2 hover:bg-indigo-500/20 hover:text-white transition-all active:scale-95"
            title="Open Scale Sleuth"
          >
            <span>🕵️</span>
            <span class="hidden md:inline">Sleuth</span>
          </button>

          <button
            @click="handleForge"
            class="h-11 sm:h-10 px-4 rounded-xl bg-slate-800/50 border border-white/5 text-slate-300 font-bold uppercase text-[10px] tracking-widest flex items-center gap-2 hover:bg-amber-500/20 hover:text-amber-400 transition-all active:scale-95"
            title="Open Chord Forge"
          >
            <span>⚒️</span>
            <span class="hidden md:inline">Forge</span>
          </button>

          <span class="hidden sm:inline-block w-px h-6 bg-white/10 mx-1"></span>

          <SettingsToggle
            :is-open="isSettingsOpen"
            @click="isSettingsOpen = !isSettingsOpen"
          />
          <IntelligenceButton
            toolId="chordcapture"
            label="Learn & How-To"
            colorClass="text-violet-400"
            bgClass="bg-violet-500/10"
            borderClass="border-violet-500/20"
          />
        </div>
      </header>

      <CaptureSettingsDrawer
        :is-open="isSettingsOpen"
        :is-initialized="isInitialized"
        v-model:show-input-notes="showInputNotes"
        v-model:show-chord-notes="showChordNotes"
        v-model:show-fretboard="showFretboard"
        @close="isSettingsOpen = false"
      />

      <div
        class="w-full max-w-400 grid grid-cols-1 md:grid-cols-[40%_60%] lg:grid-cols-[35%_65%] gap-6 md:gap-8 items-start animate-fade-in relative"
      >
        <div class="relative group min-w-0">
          <LiveMonitor
            :top-chord="effectiveTopChord || null"
            :captured-notes="effectiveCapturedNotes"
            :current-note="effectiveCurrentNote"
            :pitch="effectivePitch"
            :clarity="effectiveClarity"
            :key-center="keyCenter"
            :is-paused="isPaused"
            :is-auto-capture-enabled="isAutoCaptureEnabled"
            :auto-capture-progress="autoCaptureProgress"
            @update:key-center="updateKey"
            @capture-chord="handleChordCapture"
            @clear-notes="clearNotes"
            @toggle-pause="togglePause"
            @toggle-auto-capture="isAutoCaptureEnabled = !isAutoCaptureEnabled"
          />

          <div
            v-if="isPaused"
            class="absolute inset-0 rounded-[2.5rem] border-4 border-red-500/30 pointer-events-none z-10 transition-all"
          ></div>
        </div>

        <HarmonicSuggestions class="min-w-0" :suggestions="suggestions" />

        <CaptureTray
          class="flex lg:h-full min-h-[150px] min-w-0"
          :captured-notes="effectiveCapturedNotes"
          @clear-notes="clearNotes"
        />

        <CaptureLedger
          class="min-w-0"
          :chord-history="chordHistory"
          :formatted-ledger="getFormattedLedger()"
          @clear-history="clearHistory"
          @select-chord="openChordDetail"
        />
      </div>

      <div
        v-if="showFretboard"
        class="w-full max-w-400 mx-auto pb-24 lg:pb-0 bg-slate-900/40 rounded-3xl sm:rounded-[3rem] p-4 sm:p-8 border border-white/5 backdrop-blur-xl min-w-0 overflow-hidden"
      >
        <Fretboard
          :active-notes="effectiveCapturedNotes"
          :highlight-notes="effectiveTopChord ? effectiveTopChord.notes : []"
          :num-frets="24"
        />
      </div>
    </main>

    <ContextDrawer
      :is-open="isForgeOpen"
      :title="selectedChord ? `Forging: ${selectedChord.symbol}` : 'Chord Forge'"
      side="right"
      @close="isForgeOpen = false"
    >
      <template #default="{ isMaximized }">
        <ChordForgePanel
          v-if="isForgeOpen"
          :initial-notes="forgingNotes"
          :is-maximized="isMaximized"
          @update:chord="handleChordUpdate"
        />
      </template>
    </ContextDrawer>

    <ContextDrawer
      :is-open="isSleuthOpen"
      :title="isPaused ? 'Scale Detective (Frozen)' : 'Scale Detective'"
      side="left"
      @close="isSleuthOpen = false"
    >
      <template #default="{ isMaximized }">
        <ScaleSleuthPanel
          :static-notes="isPaused ? frozenCapturedNotes : undefined"
          :is-maximized="isMaximized"
          @select:scale="( name ) => { console.log( 'Selected scale:', name ); }"
        />
      </template>
    </ContextDrawer>
  </div>
</template>

<style scoped>
@reference "tailwindcss";

.chord-capture-module {
  --indigo-500: #6366f1;
  --cyan-400: #22d3ee;
}

.font-outfit {
  font-family: 'Outfit', sans-serif;
}

.step-num {
  @apply w-10 h-10 rounded-full border border-white/10 flex items-center justify-center font-black text-slate-500 transition-all text-xs;
}

.step-num.active {
  @apply border-indigo-500 bg-indigo-500/20 text-indigo-400;
  box-shadow: 0 0 20px rgba(99, 102, 241, 0.3);
}

.glass-card {
  @apply backdrop-blur-xl transition-all duration-500;
}

.glass-card:hover {
  @apply border-white/10 bg-white/4;
}

@keyframes fade-in {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in {
  animation: fade-in 1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

.chord-hero {
  @apply min-w-0 w-full overflow-hidden;
}

.drawer-enter-active,
.drawer-leave-active {
  transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(-100%);
  opacity: 0;
}
</style>
