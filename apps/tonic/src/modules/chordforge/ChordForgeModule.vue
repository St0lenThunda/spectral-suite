<script setup lang="ts">
/**
 * Chord Forge Module
 * 
 * An interactive fretboard tool for building chords by tapping notes.
 * Supports multiple instruments (guitar, bass) and alternate tunings.
 * 
 * @module modules/chordforge/ChordForgeModule.vue
 */

import { ref, computed, onActivated, onDeactivated } from 'vue';
import { useAudioEngine, Fretboard } from '@spectralsuite/core';
import IntelligenceButton from '../../components/IntelligenceButton.vue';
import LocalSettingsDrawer from '../../components/settings/LocalSettingsDrawer.vue';
import SettingsToggle from '../../components/settings/SettingsToggle.vue';
import EngineSettings from '../../components/settings/EngineSettings.vue';
import { useNavLayout } from '../../composables/useNavLayout';
import { INSTRUMENT_LABELS, TUNING_LABELS } from './tunings';
import { useChordForge } from './useChordForge';
import ForgeConfigPanel from './components/ForgeConfigPanel.vue';
import ForgeChordInfo from './components/ForgeChordInfo.vue';
import ForgeVoicingsPanel from './components/ForgeVoicingsPanel.vue';

const { showNavs } = useNavLayout();

const emit = defineEmits<{ ( e: 'back' ): void }>();
const { activate, deactivate, isInitialized } = useAudioEngine();

const showConfig = ref( true );
const isSettingsOpen = ref( false );

const drawerCategories = computed( () => [
  {
    id: 'General',
    label: 'General',
    description: 'View Options',
    icon: '👁️'
  },
  {
    id: 'Engine',
    label: 'Engine',
    description: 'Global Audio Processing',
    showIndicator: isInitialized.value
  }
] );

onActivated( () => activate() );
onDeactivated( () => deactivate() );

const {
  selectedInstrument,
  selectedTuning,
  stringState,
  availableTunings,
  selectedNotes,
  selectedPitchClasses,
  detectedChord,
  bassNote,
  activeVoicings,
  suggestedVoicings,
  fretboardHighlights,
  handleFretClick,
  handleNutClick,
  playChord,
  clearAll,
  shiftFrets,
  toggleVoicing
} = useChordForge();
</script>

<template>
  <div class="min-h-dvh bg-spectral-950 text-white">
    <header
      class="sticky top-0 z-20 bg-spectral-950/80 backdrop-blur-xl border-b border-white/5 transition-transform duration-500 ease-out will-change-transform"
      :class="showNavs ? 'translate-y-0' : '-translate-y-full'"
    >
      <div class="container mx-auto px-4 sm:px-6 py-3 sm:py-4 flex flex-wrap justify-between items-center gap-3">
        <div class="flex items-center gap-3 sm:gap-4 min-w-0">
          <button
            @click="emit( 'back' )"
            class="w-11 h-11 sm:w-10 sm:h-10 shrink-0 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all"
          >
            ←
          </button>
          <div class="min-w-0">
            <h1 class="text-xl sm:text-2xl font-black text-white italic tracking-tighter flex items-center gap-2">
              <span class="text-amber-500">⚒️</span> Chord <span class="text-amber-500 underline decoration-orange-500/50">Forge</span>
            </h1>
            <p class="text-[10px] text-slate-500 font-medium uppercase tracking-widest truncate">
              {{ INSTRUMENT_LABELS[selectedInstrument] }} • {{ TUNING_LABELS[selectedTuning] || selectedTuning }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-3 sm:gap-4 shrink-0">
          <SettingsToggle :isOpen="isSettingsOpen" @click="isSettingsOpen = !isSettingsOpen" />
          <IntelligenceButton
            toolId="chordforge"
            label="Learn & How-To"
            colorClass="text-fuchsia-400"
            bgClass="bg-fuchsia-500/10"
            borderClass="border-fuchsia-500/20"
          />
        </div>
      </div>
    </header>

    <LocalSettingsDrawer
      :isOpen="isSettingsOpen"
      :categories="drawerCategories"
      @close="isSettingsOpen = false"
    >
      <template #General>
        <div class="p-6 space-y-6">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-white font-bold text-base">Show Configurations</h3>
              <p class="text-xs text-slate-500 uppercase tracking-widest font-mono">Visible Panel</p>
            </div>
            <button
              @click="showConfig = !showConfig"
              class="w-12 h-6 rounded-full transition-colors relative"
              :class="showConfig ? 'bg-amber-500' : 'bg-slate-700'"
            >
              <div
                class="w-4 h-4 rounded-full bg-white absolute top-1 transition-all"
                :class="showConfig ? 'left-7' : 'left-1'"
              ></div>
            </button>
          </div>
          <div class="p-4 rounded-xl bg-white/5 border border-white/5 text-xs text-slate-400 leading-relaxed">
            <p>
              Show the instrument and tuning selection panel. Hide it to maximize the fretboard scanning area.
            </p>
          </div>
        </div>
      </template>

      <template #Engine>
        <div class="p-4">
          <EngineSettings />
        </div>
      </template>
    </LocalSettingsDrawer>

    <main class="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div class="grid lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <ForgeConfigPanel
          v-if="showConfig"
          v-model:selected-instrument="selectedInstrument"
          v-model:selected-tuning="selectedTuning"
          :available-tunings="availableTunings"
        />

        <div
          class="space-y-6 min-w-0 transition-all duration-300"
          :class="showConfig ? 'lg:col-span-9' : 'lg:col-span-12'"
        >
          <ForgeChordInfo
            :detected-chord="detectedChord"
            :selected-pitch-classes="selectedPitchClasses"
            :bass-note="bassNote"
            :selected-notes-count="selectedNotes.length"
          />

          <div class="glass-container p-4 sm:p-6">
            <div class="mb-6 text-center">
              <div v-if="detectedChord" class="animate-in fade-in">
                <span class="text-[10px] font-black text-amber-400 uppercase tracking-[0.3em] block mb-1">
                  Detected Chord
                </span>
                <h2 class="text-4xl sm:text-5xl font-black text-white italic tracking-tighter">
                  {{ detectedChord }}
                </h2>
                <p class="text-sm text-slate-500 mt-2">
                  Notes: {{ selectedPitchClasses.join( ' • ' ) }}
                </p>
              </div>
              <div v-else class="opacity-50">
                <span class="text-2xl">🎸</span>
                <p class="text-sm text-slate-500 mt-2">Tap frets to build a chord</p>
              </div>
            </div>

            <Fretboard
              :instrument="selectedInstrument"
              :tuning-preset="selectedTuning"
              :selected-frets="stringState"
              :interactive="true"
              :highlights="fretboardHighlights"
              @fret-click="handleFretClick"
              @nut-click="handleNutClick"
            />

            <div class="flex flex-wrap justify-center gap-3 md:gap-4 mt-6">
              <button
                @click="playChord"
                :disabled="selectedNotes.length === 0"
                class="min-h-11 px-8 py-3 rounded-full bg-amber-600 text-white font-black uppercase tracking-widest text-sm hover:bg-amber-500 disabled:opacity-30 disabled:cursor-not-allowed transition-all transform active:scale-95"
              >
                🎸 Strum
              </button>
              <button
                @click="clearAll"
                class="min-h-11 px-6 py-3 rounded-full bg-white/5 border border-white/10 text-slate-400 font-black uppercase tracking-widest text-sm hover:bg-white/10 hover:text-white transition-all"
              >
                Clear
              </button>

              <div class="flex items-center gap-2 bg-white/5 p-1 rounded-full border border-white/10 sm:ml-4">
                <button
                  @click="shiftFrets( -1 )"
                  class="w-11 h-11 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-slate-400 hover:bg-white/10 hover:text-white transition-all font-black"
                  title="Shift Frets Down"
                >
                  -1
                </button>
                <span class="text-[9px] font-black text-slate-500 uppercase tracking-widest px-2">Shift</span>
                <button
                  @click="shiftFrets( 1 )"
                  class="w-11 h-11 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-slate-400 hover:bg-white/10 hover:text-white transition-all font-black"
                  title="Shift Frets Up"
                >
                  +1
                </button>
              </div>
            </div>

            <ForgeVoicingsPanel
              v-if="detectedChord"
              :suggested-voicings="suggestedVoicings"
              :active-voicings="activeVoicings"
              :pitch-class-count="selectedPitchClasses.length"
              @toggle-voicing="toggleVoicing"
            />
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
@reference "tailwindcss";

.glass-container {
  @apply bg-white/2 backdrop-blur-xl border border-white/10 rounded-3xl;
}
</style>
