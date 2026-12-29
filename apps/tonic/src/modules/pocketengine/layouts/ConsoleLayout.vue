<script setup lang="ts">
/**
 * POCKET ENGINE STUDIO (V3 REFINED)
 * Architectural Pattern: Modular Orchestration with Interaction State
 * 
 * We use this layout to coordinate the 10/80/10 split.
 * 
 * NEW INTERACTION:
 * To make the UI feel "snappy" and professional, we've implemented
 * a click-to-dismiss behavior. If a sidebar tab is open (e.g., Sync or Ladder),
 * clicking anywhere on the central 80% HUD area will automatically close it.
 */
import { ref } from 'vue';
import { PlayButton } from '@spectralsuite/core';
import StudioHUD from '../components/StudioHUD.vue';
import LeftInteractionZone from '../components/LeftInteractionZone.vue';
import RightInteractionZone from '../components/RightInteractionZone.vue';

defineProps<{
  isPlaying: boolean
  tempo: number
  timingOffset: number
  stats: any
  subdivision: number
  polySubdivision: number
  isFlashEnabled: boolean
  isFlashing: boolean
  gapIntensity: number
  isSettingsOpen: boolean
  isLadderEnabled: boolean
  ladderIncrement: number
  ladderInterval: number
  ladderGoal: number
  stealthBarsOn: number
  stealthBarsOff: number
  isStealthEnabled: boolean
  accentPattern: number[]
  currentPulse: number
  grooveHistory: any[]
  pocketPosition: number
  pocketColor: string
  tendency: string
  avgOffset: number
  togglePlay: () => void
  updateTempo: (v: number) => void
  updateSubdivision: (v: number) => void
  updatePolyrhythm: (v: number) => void
  updateGapIntensity: (v: number) => void
  updateLadder: () => void
  updateStealth: () => void
  cycleAccent: (i: number) => void
  applyPattern: (type: 'downbeat' | 'backbeat' | 'jazz') => void
  reset: () => void
  onSettingsToggle: () => void
}>()

const emit = defineEmits(['back', 'update:isFlashEnabled', 'update:ladderIncrement', 'update:ladderInterval', 'update:ladderGoal', 'update:stealthBarsOn', 'update:stealthBarsOff'])

/**
 * UPLIFTED UI STATE
 * We move the 'openTabs' knowledge here so that this orchestrator 
 * can force-close them when the user clicks the central HUD.
 */
const leftTabs = ref({
  transport: true, // Default to open so user sees play button
  subdivision: false,
  rhythm: false
})

const rightTabs = ref({
  accents: false,
  stability: false,
  ladder: false,
  stealth: false
})

const activeMobilePanel = ref<'none' | 'div' | 'ply' | 'acc' | 'gap'>('none')

const toggleMobilePanel = (panel: 'div' | 'ply' | 'acc' | 'gap') => {
  activeMobilePanel.value = activeMobilePanel.value === panel ? 'none' : panel
}

/**
 * Dismisses all open side-tabs.
 * Called when the user clicks the central performance area (the HUD).
 */
const closeAllTabs = () => {
  // We reset all boolean flags to false
  Object.keys(leftTabs.value).forEach(k => leftTabs.value[k as keyof typeof leftTabs.value] = false);
  Object.keys(rightTabs.value).forEach(k => rightTabs.value[k as keyof typeof rightTabs.value] = false);
}
</script>

<template>
  <div class="h-full flex flex-col overflow-y-auto lg:overflow-hidden relative">
    <!-- 
       Header has been moved to the parent PocketEngineModule.vue 
       to ensure consistency across all layouts.
    -->

    <!-- MOBILE TRANSPORT & QUICK CONTROLS (< lg): Keeps StudioHUD full-width and unobstructed -->
    <div class="lg:hidden px-3 pt-2 pb-1 space-y-2 shrink-0">
      <div class="glass-card p-3 rounded-2xl border border-white/10 flex flex-wrap items-center gap-3">
        <PlayButton :is-playing="isPlaying" @click="togglePlay" size="sm" />
        <div class="flex-1 min-w-[140px]">
          <div class="flex items-center justify-between text-[10px] font-black uppercase tracking-widest mb-1">
            <span class="text-slate-400">Tempo</span>
            <span class="font-mono text-base text-orange-400">{{ tempo }} BPM</span>
          </div>
          <input
            type="range"
            min="40"
            max="300"
            :value="tempo"
            @input="updateTempo(parseInt(($event.target as HTMLInputElement).value))"
            aria-label="Tempo BPM"
            class="w-full h-2 accent-orange-500 touch-manipulation"
          />
        </div>
        <div class="flex items-center gap-1.5 w-full sm:w-auto justify-between sm:justify-end">
          <button
            type="button"
            @click="toggleMobilePanel('div')"
            class="min-h-11 min-w-11 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-colors touch-manipulation"
            :class="activeMobilePanel === 'div' ? 'bg-orange-500/20 border-orange-400 text-orange-300' : 'bg-slate-900/80 border-white/10 text-slate-300'"
          >DIV</button>
          <button
            type="button"
            @click="toggleMobilePanel('ply')"
            class="min-h-11 min-w-11 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-colors touch-manipulation"
            :class="activeMobilePanel === 'ply' ? 'bg-indigo-500/20 border-indigo-400 text-indigo-300' : 'bg-slate-900/80 border-white/10 text-slate-300'"
          >PLY</button>
          <button
            type="button"
            @click="toggleMobilePanel('acc')"
            class="min-h-11 min-w-11 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-colors touch-manipulation"
            :class="activeMobilePanel === 'acc' ? 'bg-rose-500/20 border-rose-400 text-rose-300' : 'bg-slate-900/80 border-white/10 text-slate-300'"
          >ACC</button>
          <button
            type="button"
            @click="toggleMobilePanel('gap')"
            class="min-h-11 min-w-11 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-colors touch-manipulation"
            :class="activeMobilePanel === 'gap' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-slate-900/80 border-white/10 text-slate-300'"
          >GAP</button>
        </div>
      </div>

      <!-- Expandable Mobile Quick Panel -->
      <div v-if="activeMobilePanel === 'div'" class="glass-card p-3 rounded-2xl border border-orange-500/30 grid grid-cols-4 gap-2">
        <button
          v-for="(label, s) in { 1: '1/4', 2: '1/8', 3: '1/12', 4: '1/16' }"
          :key="s"
          type="button"
          @click="updateSubdivision(Math.floor(Number(s)))"
          class="min-h-11 rounded-xl font-black text-xs border touch-manipulation"
          :class="subdivision === Math.floor(Number(s)) ? 'bg-orange-600 border-orange-400 text-white' : 'bg-slate-950/60 border-white/10 text-slate-400'"
        >{{ label }}</button>
      </div>

      <div v-if="activeMobilePanel === 'ply'" class="glass-card p-3 rounded-2xl border border-indigo-500/30 grid grid-cols-4 gap-2">
        <button
          v-for="val in [0, 3, 5, 7]"
          :key="val"
          type="button"
          @click="updatePolyrhythm(val)"
          class="min-h-11 rounded-xl font-black text-xs border touch-manipulation"
          :class="polySubdivision === val ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-950/60 border-white/10 text-slate-400'"
        >{{ val === 0 ? 'OFF' : `${val}:4` }}</button>
      </div>

      <div v-if="activeMobilePanel === 'acc'" class="glass-card p-3 rounded-2xl border border-rose-500/30 space-y-2">
        <div class="flex justify-between items-center">
          <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Accents</span>
          <div class="flex gap-2">
            <button type="button" @click="applyPattern('downbeat')" class="min-h-11 px-3 rounded-xl bg-slate-900 text-[10px] font-black text-slate-200 border border-white/10">STD</button>
            <button type="button" @click="applyPattern('jazz')" class="min-h-11 px-3 rounded-xl bg-slate-900 text-[10px] font-black text-slate-200 border border-white/10">JAZZ</button>
          </div>
        </div>
        <div class="grid grid-cols-4 gap-2">
          <button
            v-for="(level, idx) in accentPattern"
            :key="idx"
            type="button"
            @click="cycleAccent(idx)"
            class="min-h-11 rounded-xl flex items-center justify-center border touch-manipulation"
            :class="level === 3 ? 'bg-rose-500 border-rose-400' : level === 2 ? 'bg-slate-800 border-white/10' : 'bg-slate-950 opacity-50 border-white/5'"
          >
            <span class="w-1.5 rounded-full" :class="level === 3 ? 'h-4 bg-white' : level === 2 ? 'h-2.5 bg-slate-300' : 'h-1.5 bg-slate-600'"></span>
          </button>
        </div>
      </div>

      <div v-if="activeMobilePanel === 'gap'" class="glass-card p-3 rounded-2xl border border-emerald-500/30 space-y-2">
        <div class="flex justify-between items-center">
          <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Stability GAP</span>
          <span class="text-xs font-black text-emerald-400">{{ gapIntensity }}%</span>
        </div>
        <input
          type="range"
          min="0"
          max="90"
          step="5"
          :value="gapIntensity"
          @input="updateGapIntensity(parseInt(($event.target as HTMLInputElement).value))"
          aria-label="Stability Gap Intensity"
          class="w-full h-2 accent-emerald-500 touch-manipulation"
        />
      </div>
    </div>

    <div class="flex-1 flex px-2 sm:px-4 pb-4 lg:overflow-hidden relative">
      
      <!-- LEFT MODULE: Desktop 10% Interaction Zone -->
      <LeftInteractionZone 
        class="hidden lg:flex"
        v-bind="{ isPlaying, tempo, subdivision, polySubdivision, togglePlay, updateTempo, updateSubdivision, updatePolyrhythm }"
        v-model:tabs="leftTabs"
      />

      <!-- CENTER MODULE: Full-width on mobile, 80% Performance HUD on desktop -->
      <!-- Clicking this area will trigger closeAllTabs() -->
      <div 
        @click="closeAllTabs"
        class="flex-1 min-w-0 lg:w-[80%] flex flex-col relative overflow-visible lg:overflow-hidden cursor-default"
      >
        <StudioHUD 
          v-bind="{ timingOffset, pocketPosition, pocketColor, tendency, stats, grooveHistory, avgOffset, isFlashing }"
          @reset="reset"
        />
      </div>

      <!-- RIGHT MODULE: Desktop 10% Interaction Zone -->
      <RightInteractionZone 
        class="hidden lg:flex"
        v-bind="{ isFlashEnabled, gapIntensity, isLadderEnabled, ladderIncrement, ladderInterval, ladderGoal, stealthBarsOn, stealthBarsOff, isStealthEnabled, accentPattern }"
        v-model:tabs="rightTabs"
        :update-gap-intensity="updateGapIntensity"
        :update-ladder="updateLadder"
        :update-stealth="updateStealth"
        :cycle-accent="cycleAccent"
        :apply-pattern="applyPattern"
        @update:is-flash-enabled="$emit('update:isFlashEnabled', $event)"
        @update:ladder-increment="$emit('update:ladderIncrement', $event)"
        @update:ladder-interval="$emit('update:ladderInterval', $event)"
        @update:ladder-goal="$emit('update:ladderGoal', $event)"
        @update:stealth-bars-on="$emit('update:stealthBarsOn', $event)"
        @update:stealth-bars-off="$emit('update:stealthBarsOff', $event)"
      />
    </div>

    <!-- 
       LocalSettingsDrawer has been moved to the parent PocketEngineModule.vue 
    -->
  </div>
</template>

<style scoped>
/* Main layout is now purely a structural orchestrator */
</style>
