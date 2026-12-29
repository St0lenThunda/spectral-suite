<script setup lang="ts">
/**
 * Tonnetz Module — Full Interactive Neo-Riemannian Lattice Explorer
 *
 * The Tonnetz (German for "tone network") is a grid where every node is a
 * pitch class and every triangle is a triad. This tool lets you:
 *   - Click nodes to hear triads
 *   - Apply Neo-Riemannian transforms (P, L, R) to morph between chords
 *   - Explore harmonic relationships visually
 *
 * @module modules/tonnetz/TonnetzModule
 */

import { ref, computed, watch, onMounted, onUnmounted, onActivated, onDeactivated } from 'vue';
import IntelligenceButton from '../../components/IntelligenceButton.vue';
import TonnetzLattice from '../../components/TonnetzLattice.vue';
import OrbitTonnetzBridge from './components/OrbitTonnetzBridge.vue';
import ProgressionLedger from './components/ProgressionLedger.vue';
import TonnetzSidebar from './components/TonnetzSidebar.vue';
import LocalSettingsDrawer from '../../components/settings/LocalSettingsDrawer.vue';
import SettingsTrigger from '../../components/settings/SettingsTrigger.vue';
import EngineSettings from '../../components/settings/EngineSettings.vue';
import InstrumentBrowser from '../../components/settings/InstrumentBrowser.vue';
import { useTonnetzState } from './composables/useTonnetzState';

// ─── PROPS & EMITS ──────────────────────────────────────────────────

const props = defineProps<{
  fromOrbit?: boolean;
}>();

const emit = defineEmits( ['back', 'reset', 'back-to-orbit'] );

const showOrbitBridge = ref( !!props.fromOrbit );

watch( () => props.fromOrbit, ( val ) => {
  showOrbitBridge.value = !!val;
} );

const isSettingsOpen = ref( false );

const {
  isInitialized,
  PITCH_CLASSES,
  isDatabaseReady,
  isImporting,
  importProgress,
  currentPath,
  chordHistory,
  removeChord,
  clearHistory,
  activeComparisonPath,
  suggestions,
  similarSongs,
  resolvedMetadata,
  hasSpotifyDevRestriction,
  centerNote,
  selectedTriad,
  selectedTriadType,
  selectedRoot,
  lastTransform,
  transformAnimKey,
  activeTab,
  handleEnter,
  deactivate,
  handleOrbitKeySelect,
  applyP,
  applyL,
  applyR,
  handleNodeSelect,
  handleTriadSelect,
  resetLattice
} = useTonnetzState( () => emit( 'reset' ) );

// ─── AUDIO ENGINE LIFECYCLE ─────────────────────────────────────────
onMounted( handleEnter );
onActivated( handleEnter );
onUnmounted( () => deactivate() );
onDeactivated( () => deactivate() );

// ─── SETTINGS ───────────────────────────────────────────────────────

const drawerCategories = computed( () => [
  {
    id: 'general',
    label: 'General',
    description: 'Lattice Configuration',
    showIndicator: centerNote.value !== 'C'
  },
  {
    id: 'instruments',
    label: 'Instruments',
    description: 'Real Tone Samples'
  },
  {
    id: 'engine',
    label: 'Engine',
    description: 'Global Audio Processing',
    showIndicator: isInitialized.value
  }
] );
</script>

<template>
  <div class="space-y-8 max-w-6xl mx-auto px-3 sm:px-6">

    <!-- Module Header -->
    <header class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div class="min-w-0">
        <button
          @click="emit( 'back' )"
          class="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-white transition-colors mb-4 flex items-center gap-2"
        >
          <span>←</span> Back to Tonic
        </button>
        <h2 class="text-4xl font-black text-white italic tracking-tighter uppercase">
          Tonnetz <span class="text-violet-500">Lab</span>
          <span class="text-violet-400 text-lg">Explorer</span>
        </h2>
        <p class="text-slate-500 text-xs font-mono uppercase tracking-widest mt-1">
          Neo-Riemannian Tone Network &amp; Harmonic Lattice
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2 sm:gap-3">
        <!-- Orbit Side-by-Side Toggle -->
        <button
          type="button"
          @click="showOrbitBridge = !showOrbitBridge"
          class="px-3 py-2 rounded-xl border text-[10px] font-black uppercase tracking-wider transition-all active:scale-95"
          :class="showOrbitBridge
            ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
            : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'"
          title="Toggle Side-by-Side Harmonic Orbit Bridge"
        >
          🪐 Orbit Sync
        </button>

        <!-- Reset Button -->
        <button
          @click="resetLattice"
          class="w-10 h-10 rounded-xl bg-white/5 border border-white/10 text-slate-400 flex items-center justify-center hover:bg-white/10 hover:text-white transition-all active:scale-95"
          title="Reset Lattice"
        >
          <span class="text-lg">↻</span>
        </button>

        <IntelligenceButton
          toolId="tonnetz"
          label="Learn & How-To"
          colorClass="text-indigo-400"
          bgClass="bg-indigo-500/10"
          borderClass="border-indigo-500/20"
        />

        <SettingsTrigger @click="isSettingsOpen = true" />
      </div>
    </header>

    <!-- Settings Drawer -->
    <LocalSettingsDrawer
      :is-open="isSettingsOpen"
      :categories="drawerCategories"
      @close="isSettingsOpen = false"
    >
      <template #general>
        <div class="space-y-6">
          <div class="space-y-4">
            <h4 class="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Center Note</h4>

            <!-- Note Picker Grid -->
            <div class="grid grid-cols-4 gap-2">
              <button
                v-for=" note in PITCH_CLASSES "
                :key="note"
                @click="centerNote = note"
                class="p-3 rounded-xl border transition-all text-center font-black text-sm uppercase"
                :class="centerNote === note
                  ? 'bg-violet-500/20 border-violet-500/50 text-violet-400'
                  : 'bg-slate-900/50 border-white/5 text-slate-500 hover:bg-slate-800 hover:text-slate-400'"
              >
                {{ note }}
              </button>
            </div>
          </div>
        </div>
      </template>

      <template #engine>
        <EngineSettings />
      </template>

      <template #instruments>
        <InstrumentBrowser />
      </template>
    </LocalSettingsDrawer>

    <!-- Three-Panel Orbit + Tonnetz Bridge (50% Left Circle, 50% Right Lattice, 100% Bottom Explanations) -->
    <div
      v-if=" showOrbitBridge "
      class="space-y-6"
    >
      <!-- Top Row: 50% / 50% -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <!-- Left 50%: Interactive Orbit Circle Only -->
        <div class="min-w-0">
          <OrbitTonnetzBridge
            mode="wheel"
            :selected-triad="selectedTriad"
            :selected-triad-type="selectedTriadType"
            :last-transform="lastTransform"
            @select-orbit-key="handleOrbitKeySelect"
            @close="showOrbitBridge = false"
            @back-to-orbit="emit( 'back-to-orbit' )"
          />
        </div>

        <!-- Right 50%: Interactive Tonnetz Ladder Only -->
        <div class="min-w-0">
          <div
            class="glass-container p-6 w-full h-full flex flex-col justify-center animate-in fade-in zoom-in-95 duration-700"
            style="animation-delay: 0.1s"
          >
            <div class="relative overflow-hidden rounded-2xl bg-spectral-950/50 border border-white/5">
              <TonnetzLattice
                :width="650"
                :height="450"
                :center-note="centerNote"
                :path="currentPath"
                :comparison-path="activeComparisonPath"
                :highlight-triad="selectedTriad"
                :suggested-notes="suggestions.map( s => s.chord.replace( /m$/, '' ) )"
                :show-transform-labels="true"
                @select-note="handleNodeSelect"
                @select-triad="handleTriadSelect"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Panel (100% Width): All Verbose Correlation Text -->
      <OrbitTonnetzBridge
        mode="text"
        :selected-triad="selectedTriad"
        :selected-triad-type="selectedTriadType"
        :last-transform="lastTransform"
        @select-orbit-key="handleOrbitKeySelect"
        @close="showOrbitBridge = false"
        @back-to-orbit="emit( 'back-to-orbit' )"
      />
    </div>

    <!-- Main Content Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

      <!-- Tonnetz Lattice (Main Visualization when Orbit Bridge is closed) -->
      <div
        v-if=" !showOrbitBridge "
        class="lg:col-span-8 flex justify-center min-w-0"
      >
        <div
          class="glass-container p-6 w-full animate-in fade-in zoom-in-95 duration-700"
          style="animation-delay: 0.1s"
        >
          <!-- Lattice Viewport -->
          <div class="relative overflow-hidden rounded-2xl bg-spectral-950/50 border border-white/5">
            <TonnetzLattice
              :width="650"
              :height="450"
              :center-note="centerNote"
              :path="currentPath"
              :comparison-path="activeComparisonPath"
              :highlight-triad="selectedTriad"
              :suggested-notes="suggestions.map( s => s.chord.replace( /m$/, '' ) )"
              :show-transform-labels="true"
              @select-note="handleNodeSelect"
              @select-triad="handleTriadSelect"
            />

            <!-- Floating Action Button for Indicators -->
            <div class="absolute bottom-6 left-6 flex flex-col items-start gap-2 group z-10">
              <div
                class="flex flex-col gap-2 transition-all duration-300 origin-bottom-left scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100"
              >
                <div
                  class="px-4 py-2 rounded-xl bg-white border border-violet-500/30 backdrop-blur-md shadow-xl flex items-center gap-3"
                >
                  <div class="text-[9px] text-centfont-black text-slate-400 uppercase tracking-widest">Center</div>
                  <div class="text-xs text-centerfont-black text-violet-400">{{ centerNote }}</div>
                </div>

                <div
                  v-if=" lastTransform "
                  class="px-4 py-2 rounded-xl bg-spectral-900/90 border border-emerald-500/30 backdrop-blur-md shadow-xl flex items-center gap-3"
                >
                  <div class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Action</div>
                  <div class="text-xs font-black text-emerald-400">{{ lastTransform }}</div>
                </div>

                <button
                  @click="resetLattice"
                  class="px-4 py-2 rounded-xl bg-spectral-900/90 border border-red-500/30 backdrop-blur-md shadow-xl flex items-center gap-3 hover:bg-red-500/10 transition-colors text-left"
                >
                  <div class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Reset</div>
                  <div class="text-xs font-bold text-red-400">Reset Lattice</div>
                </button>

                <div
                  class="px-4 py-3 rounded-xl bg-spectral-900/90 border border-white/10 backdrop-blur-md shadow-xl flex flex-col gap-2"
                >
                  <div class="flex items-center gap-2">
                    <div class="w-3 h-0.5 bg-white/30 border-t border-white/50 border-dashed"></div>
                    <span class="text-[9px] text-slate-400 uppercase tracking-wider">Dotted Line = Your Path</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <div class="w-2 h-2 rounded-full border border-yellow-500/50"></div>
                    <span class="text-[9px] text-slate-400 uppercase tracking-wider">Yellow Ring = Selected</span>
                  </div>
                </div>
              </div>

              <button
                class="w-8 h-8 rounded-full bg-white/5 border border-white/10 text-slate-400 flex items-center justify-center hover:bg-white/10 hover:text-white hover:border-white/20 transition-all active:scale-95 group-hover:bg-violet-500/20 group-hover:text-violet-300 group-hover:border-violet-500/30"
              >
                <span class="text-xs">ℹ️</span>
              </button>
            </div>
          </div>

          <p class="text-[10px] text-slate-500 font-mono uppercase tracking-widest mt-4 text-center">
            Click any node to select a triad • Use P / L / R to transform
          </p>

          <!-- Progression Ledger (Visual Chord History) -->
          <ProgressionLedger
            :chord-history="chordHistory"
            @remove-chord="removeChord"
            @clear-history="clearHistory"
          />
        </div>
      </div>

      <!-- Right Panel: Tabbed Interface -->
      <TonnetzSidebar
        v-model:active-tab="activeTab"
        v-model:active-comparison-path="activeComparisonPath"
        :selected-triad="selectedTriad"
        :selected-triad-type="selectedTriadType"
        :selected-root="selectedRoot"
        :transform-anim-key="transformAnimKey"
        :suggestions="suggestions"
        :is-database-ready="isDatabaseReady"
        :similar-songs="similarSongs"
        :has-spotify-dev-restriction="hasSpotifyDevRestriction"
        :resolved-metadata="resolvedMetadata"
        :current-path="currentPath"
        @apply-p="applyP"
        @apply-l="applyL"
        @apply-r="applyR"
        @select-note="handleNodeSelect"
      />
    </div>

    <!-- Data Import Overlay -->
    <transition
      enter-active-class="transition duration-500 ease-out"
      enter-from-class="opacity-0 scale-105"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition duration-1000 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if=" isImporting "
        class="fixed inset-0 z-100 bg-spectral-950/90 backdrop-blur-3xl flex flex-col items-center justify-center p-6 text-center"
      >
        <div class="w-16 h-16 border-4 border-violet-500/20 border-t-violet-500 rounded-full animate-spin mb-8"></div>
        <h3 class="text-3xl font-black text-white tracking-tighter uppercase italic mb-4">
          Syncing <span class="text-violet-500">Chordonomicon</span>
        </h3>
        <p class="text-slate-400 max-w-sm text-sm leading-relaxed mb-8">
          We are downloading the compressed Spectral Database (20MB). This only happens once.
        </p>
        <div class="w-64 h-1.5 bg-white/5 rounded-full overflow-hidden mb-2">
          <div
            class="h-full bg-violet-500 transition-all duration-300 ease-out"
            :style="{ width: `${importProgress}%` }"
          ></div>
        </div>
        <p class="text-[10px] font-mono text-violet-400 font-bold opacity-80">
          {{ Math.round( importProgress ) }}%
        </p>
      </div>
    </transition>
  </div>
</template>

<style scoped>
@reference "tailwindcss";

.glass-container {
  @apply rounded-lg bg-white/5 border border-white/5 backdrop-blur-xl;
}

.animate-in {
  animation: animate-in 0.5s ease-out forwards;
}

@keyframes animate-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
