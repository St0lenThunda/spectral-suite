<script setup lang="ts">
import { usePitch, useAudioEngine } from '@spectralsuite/core';
import { onMounted, onUnmounted, onActivated, onDeactivated, ref, computed, watch } from 'vue';
import IntelligenceButton from '../../components/IntelligenceButton.vue';
import EngineSettings from '../../components/settings/EngineSettings.vue';
import LocalSettingsDrawer from '../../components/settings/LocalSettingsDrawer.vue';
import SettingsToggle from '../../components/settings/SettingsToggle.vue';
import AuraTuneGauge from './AuraTuneGauge.vue';
import { useAuraTuneVisualizer } from './useAuraTuneVisualizer';

const {
  pitch,
  clarity,
  currentNote,
  cents,
  concertA,
  transposition,
  pitchHistory,
} = usePitch( {
  averagingWindowMs: 2500,
  dynamicsResetThreshold: 0.15 // Higher threshold to ignore volume "beating" during acoustic decay
} );

const { init, isInitialized, error: engineError, activate, deactivate } = useAudioEngine();

onMounted( () => {
  activate();
} );

onUnmounted( () => {
  deactivate();
} );

onActivated( () => {
  activate();
} );

onDeactivated( () => {
  deactivate();
} );

watch( isInitialized, ( newVal ) => {
  if ( newVal ) activate();
} );

const isSettingsOpen = ref( false );
const showDiagnostics = ref( true );
const showVibrato = ref( true );
const droneVolume = ref( 0 );
const isDroneActive = ref( false );

const drawerCategories = computed( () => [
  {
    id: 'General',
    label: 'General',
    description: 'Layout & Visibility',
    showIndicator: !showDiagnostics.value || !showVibrato.value
  },
  {
    id: 'Tuning',
    label: 'Tuning',
    description: 'Concert A, Transposition',
    showIndicator: concertA.value !== 440 || transposition.value !== 0
  },
  {
    id: 'Drone',
    label: 'Drone',
    description: 'Background Guide Pitch',
    showIndicator: isDroneActive.value
  },
  {
    id: 'Engine',
    label: 'Engine',
    description: 'Global Audio Processing',
    showIndicator: isInitialized.value
  }
] );

const emit = defineEmits<{
  ( e: 'back' ): void
}>();

const {
  needlePosition,
  animTime,
  toneQuality,
  toneQualityLabel,
  neighborNotes,
  gaugeRotation,
  targetHz,
  referenceStrings,
  playReferenceNote
} = useAuraTuneVisualizer( {
  cents,
  clarity,
  currentNote,
  concertA,
  isInitialized,
  isDroneActive,
  droneVolume
} );
</script>

<template>
  <div class="p-6">
    <header class="mb-4 flex justify-between items-end">
      <div>
        <button
          @click="emit( 'back' )"
          class="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-white transition-colors mb-4 flex items-center gap-2"
        >
          <span>←</span> Back to Tonic
        </button>
        <h2 class="text-3xl font-black text-white italic uppercase tracking-tighter">AuraTune <span
            class="text-sky-500"
          >Pro</span></h2>
        <p class="text-slate-500 text-[10px] font-mono uppercase tracking-[0.2em] mt-1">Intonation & Stability Suite</p>
      </div>
      <div class="flex items-center gap-4">
        <SettingsToggle
          :is-open="isSettingsOpen"
          @click="isSettingsOpen = !isSettingsOpen"
        />
        <IntelligenceButton
          toolId="auratune"
          label="Learn & How-To"
          colorClass="text-sky-400"
          bgClass="bg-sky-500/10"
          borderClass="border-sky-500/20"
        />
      </div>
    </header>

    <LocalSettingsDrawer
      :is-open="isSettingsOpen"
      :categories="drawerCategories"
      @close="isSettingsOpen = false"
    >
      <template #General>
        <div class="space-y-4">
          <div>
            <button
              @click="showDiagnostics = !showDiagnostics"
              class="w-full px-4 py-3 rounded-xl font-black text-xs border transition-all text-left uppercase tracking-widest flex items-center justify-between"
              :class="showDiagnostics ? 'bg-sky-500/10 border-sky-400/30 text-sky-400' : 'bg-slate-900 border-white/5 text-slate-500'"
            >
              <span>Show Diagnostic Data</span>
              <div
                class="w-2 h-2 rounded-full"
                :class="showDiagnostics ? 'bg-sky-400' : 'bg-slate-700'"
              ></div>
            </button>
            <p class="text-[11px] text-slate-500 mt-2 leading-relaxed px-1">
              Display panels for Tone Quality and Calibration data. Useful for analyzing signal health.
            </p>
          </div>

          <div>
            <button
              @click="showVibrato = !showVibrato"
              class="w-full px-4 py-3 rounded-xl font-black text-xs border transition-all text-left uppercase tracking-widest flex items-center justify-between"
              :class="showVibrato ? 'bg-indigo-500/10 border-indigo-400/30 text-indigo-400' : 'bg-slate-900 border-white/5 text-slate-500'"
            >
              <span>Show Vibrato Graph</span>
              <div
                class="w-2 h-2 rounded-full"
                :class="showVibrato ? 'bg-indigo-400' : 'bg-slate-700'"
              ></div>
            </button>
            <p class="text-[11px] text-slate-500 mt-2 leading-relaxed px-1">
              Real-time plot of pitch fluctuation over time. Helps visualize stability and modulation width.
            </p>
          </div>
        </div>
      </template>

      <template #Tuning>
        <div class="space-y-8">
          <div class="space-y-4">
            <div class="flex justify-between">
              <label class="text-xs font-black uppercase tracking-widest text-slate-500">Concert A (Reference)</label>
              <span class="text-xs font-black text-white">{{ concertA }}Hz</span>
            </div>
            <input
              type="range"
              min="390"
              max="490"
              v-model.number="concertA"
              class="w-full h-1 bg-slate-700 rounded-full appearance-none cursor-pointer"
              aria-label="Concert A Frequency"
            />
            <p class="text-[11px] text-slate-500 leading-relaxed">
              Sets the frequency of A4. Standard is 440Hz. 432Hz or other scientific tunings can be set here.
            </p>
          </div>

          <div class="space-y-4">
            <label class="text-xs font-black uppercase tracking-widest text-slate-500 block">Transposition</label>
            <div class="flex gap-2">
              <button
                v-for="( label, val ) in { 0: 'C', '-2': 'Bb', '-9': 'Eb', '-7': 'F' }"
                :key="val"
                @click="transposition = Number( val )"
                class="flex-1 py-1.5 rounded-lg font-black text-xs border transition-all"
                :class="transposition === Number( val ) ? 'bg-sky-500/20 border-sky-500/50 text-sky-400' : 'bg-slate-900 border-white/5 text-slate-500'"
              >
                {{ label }}
              </button>
            </div>
            <p class="text-[11px] text-slate-500 leading-relaxed">
              Shift the detected note display for transposing instruments (e.g., Bb Trumpet, Eb Sax).
            </p>
          </div>
        </div>
      </template>

      <template #Drone>
        <div class="max-w-md mx-auto space-y-6">
          <div>
            <div class="flex justify-between items-center mb-4">
              <label class="text-xs font-black uppercase tracking-widest text-slate-500">Drone Guide</label>
              <button
                @click="isDroneActive = !isDroneActive"
                class="px-4 py-2 rounded-xl text-xs font-black transition-all"
                :class="isDroneActive ? 'bg-emerald-500 text-white' : 'bg-slate-900 text-slate-500'"
              >
                {{ isDroneActive ? 'ENABLED' : 'MUTED' }}
              </button>
            </div>
            <p class="text-[11px] text-slate-500 leading-relaxed">
              Plays a continuous reference tone matching the currently detected note. Excellent for intonation training.
            </p>
          </div>

          <div class="space-y-3">
            <div class="flex justify-between text-xs font-black uppercase text-slate-600">
              <span>Playback Volume</span>
              <span>{{ Math.round( droneVolume * 100 ) }}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              v-model.number="droneVolume"
              class="w-full h-1 bg-slate-700 rounded-full appearance-none cursor-pointer"
              aria-label="Drone Volume"
            />
          </div>
        </div>
      </template>

      <template #Engine>
        <div class="space-y-6">
          <EngineSettings />
        </div>
      </template>
    </LocalSettingsDrawer>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <AuraTuneGauge
        :is-initialized="isInitialized"
        :engine-error="engineError"
        :current-note="currentNote"
        :neighbor-notes="neighborNotes"
        :needle-position="needlePosition"
        :gauge-rotation="gaugeRotation"
        :target-hz="targetHz"
        :pitch="pitch"
        :reference-strings="referenceStrings"
        :show-diagnostics="showDiagnostics"
        @init="init"
        @play-reference="playReferenceNote"
      />

      <!-- Stats Card -->
      <Transition name="fade-scale">
        <div
          v-if="showDiagnostics"
          class="bg-slate-800/50 rounded-3xl p-6 border border-slate-700 backdrop-blur-xl"
        >
          <h3 class="text-sm font-black uppercase tracking-widest text-slate-500 mb-6 italic">Diagnostic Data</h3>
          <div class="space-y-4">
            <div
              class="bg-slate-900/50 p-6 rounded-2xl border border-white/5 group hover:bg-slate-900/80 transition-all"
            >
              <span class="text-[10px] text-slate-500 uppercase font-black tracking-widest">Tone Quality</span>
              <div class="flex items-end justify-between mt-2">
                <div class="text-3xl font-black text-white italic">{{ toneQuality }}%</div>
                <div class="text-[10px] font-black text-emerald-400 uppercase mb-1">{{ toneQualityLabel }}</div>
              </div>
              <div class="h-1 bg-slate-800 rounded-full mt-4 overflow-hidden">
                <div
                  class="h-full bg-indigo-500 transition-all duration-500"
                  :style="{ width: `${toneQuality}%` }"
                ></div>
              </div>
            </div>

            <div class="bg-slate-900/50 p-6 rounded-2xl border border-white/5">
              <span class="text-[10px] text-slate-500 uppercase font-black tracking-widest">Calibration</span>
              <div class="text-xl font-black text-white mt-1">A4 = {{ concertA }}Hz</div>
              <p class="text-[9px] text-slate-600 mt-2">Adjust in settings for historical or scientific tuning.</p>
            </div>
          </div>
        </div>
      </Transition>

      <!-- Vibrato Diagnostic Graph (Grid Footer) -->
      <Transition name="fade-scale">
        <div
          v-if="showVibrato"
          class="lg:col-span-3 p-6 rounded-3xl bg-slate-900/50 border border-stone-800 w-full backdrop-blur-xl"
        >
          <label class="text-[9px] font-black uppercase tracking-widest text-sky-500 block mb-4 opacity-50">Pitch History (Vibrato)</label>
          <div class="h-32 w-full relative group">
            <svg
              class="w-full h-full overflow-hidden rounded-xl"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <line
                x1="0"
                y1="50"
                x2="100"
                y2="50"
                stroke="#333"
                stroke-width="1"
                stroke-dasharray="2 2"
              />
              <polyline
                fill="none"
                stroke="#0ea5e9"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                :points="pitchHistory.length > 1 ? pitchHistory.map( h => `${100 - ( ( ( animTime - h.time ) / 3000 ) * 100 )},${50 - ( Math.max(-150, Math.min(150, h.cents)) * 0.3 )}` ).join( ' ' ) : ''"
              />
            </svg>
            <div class="absolute inset-0 bg-gradient-to-r from-slate-900 via-transparent to-transparent pointer-events-none"></div>
          </div>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.glass-card {
  backdrop-filter: blur(24px);
  border: 1px solid rgba(255, 255, 255, 0.05);
  background-color: rgba(255, 255, 255, 0.02);
  transition: all 0.3s ease;
}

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

input[type="range"]::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 9999px;
  background-color: #0ea5e9;
  cursor: pointer;
  box-shadow: 0 10px 15px -3px rgba(14, 165, 233, 0.5);
}

input[type="range"]::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 9999px;
  background-color: #0ea5e9;
  cursor: pointer;
  box-shadow: 0 10px 15px -3px rgba(14, 165, 233, 0.5);
}

.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.fade-scale-enter-from,
.fade-scale-leave-to {
  opacity: 0;
  transform: scale(0.95);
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
