<script setup lang="ts">
/**
 * Harmonic Orbit Module
 *
 * An interactive, visual exploration of the Circle of Fifths and Fourths.
 * Designed to bridge the gap between abstract theory and tactile exploration.
 *
 * @module modules/harmonicorbit/HarmonicOrbitModule.vue
 */

import { ref, computed, watch, onActivated, onDeactivated, provide } from 'vue';
import {
  SynthEngine,
  Note,
  useAudioEngine,
  useHarmonicOrbit
} from '@spectralsuite/core';
import { useHarmonicOrbitGuitar } from './composables/useHarmonicOrbitGuitar';
import IntelligenceButton from '../../components/IntelligenceButton.vue';
import {
  HARMONIC_SELECTION_KEY,
  HARMONIC_NAVIGATE_KEY
} from '../../composables/harmonicKeys';
import LocalSettingsDrawer from '../../components/settings/LocalSettingsDrawer.vue';
import SettingsTrigger from '../../components/settings/SettingsTrigger.vue';
import EngineSettings from '../../components/settings/EngineSettings.vue';
import InstrumentBrowser from '../../components/settings/InstrumentBrowser.vue';
import GuitarChordPopover from './components/GuitarChordPopover.vue';
import OrbitWheel from './components/OrbitWheel.vue';
import KeyFamilyPanel from './components/KeyFamilyPanel.vue';

const { activate, deactivate, isInitialized } = useAudioEngine();

const {
  selectedKeyIdx,
  selectedType,
  isFifthsMode,
  activeKeys,
  setSelectedKeyIdx,
  setSelectedType
} = useHarmonicOrbit();

const isSettingsOpen = ref( false );
const showDegrees = ref( true );
const showGlow = ref( true );
const currentTriadNotes = ref<string[]>( [] );
const isGuitarPopoverOpen = ref( false );

const { toggleChord, clearToggledChords } = useHarmonicOrbitGuitar();

const openGuitarPopover = ( chordName: string, _chordType: string ) => {
  clearToggledChords();
  toggleChord( chordName, getSegmentStyle( chordName ).color );
  isGuitarPopoverOpen.value = true;
};

const getNeighborIdx = ( baseIdx: number, offset: number ) => {
  return ( baseIdx + offset + 12 ) % 12;
};

const getFamilyChords = ( idx: number, type: 'major' | 'minor' | 'dim' | 'ii' | 'iii' | 'vi' = 'major' ) => {
  const keys = activeKeys.value;
  const self = keys[idx]!;
  const ccw = keys[getNeighborIdx( idx, -1 )]!;
  const cw = keys[getNeighborIdx( idx, 1 )]!;

  if ( type === 'major' || type === 'dim' || type === 'ii' || type === 'iii' || type === 'vi' ) {
    return [
      { degree: 'I', name: `${self.major}`, type: 'Major', desc: 'The Tonic (Home)', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
      { degree: 'ii', name: `${self.ii}`, type: 'Minor', desc: 'The Super-Tonic', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
      { degree: 'iii', name: `${self.iii}`, type: 'Minor', desc: 'The Mediant', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20' },
      { degree: 'IV', name: `${ccw.major}`, type: 'Major', desc: 'The Sub-Dominant', color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20' },
      { degree: 'V', name: `${cw.major}`, type: 'Major', desc: 'The Dominant', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
      { degree: 'vi', name: `${self.vi}`, type: 'Minor', desc: 'The Relative Minor', color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/20' },
      { degree: 'vii°', name: `${self.dim}`, type: 'Dim', desc: 'The Leading Tone', color: 'text-fuchsia-400', bg: 'bg-fuchsia-500/10', border: 'border-fuchsia-500/20' }
    ];
  } else {
    return [
      { degree: 'i', name: `${self.vi}`, type: 'Minor', desc: 'The Tonic (Home)', color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/20' },
      { degree: 'ii°', name: `${self.dim}`, type: 'Dim', desc: 'The Super-Tonic', color: 'text-fuchsia-400', bg: 'bg-fuchsia-500/10', border: 'border-fuchsia-500/20' },
      { degree: 'III', name: `${self.major}`, type: 'Major', desc: 'The Mediant', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
      { degree: 'iv', name: `${self.ii}`, type: 'Minor', desc: 'The Sub-Dominant', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
      { degree: 'v', name: `${self.iii}`, type: 'Minor', desc: 'The Dominant', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20' },
      { degree: 'VI', name: `${ccw.major}`, type: 'Major', desc: 'The Sub-Mediant', color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20' },
      { degree: 'VII', name: `${cw.major}`, type: 'Major', desc: 'The Sub-Tonic', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' }
    ];
  }
};

const drawerCategories = computed( () => [
  {
    id: 'general',
    label: 'General',
    description: 'Orbit Display & Theory',
    showIndicator: !isFifthsMode.value || showDegrees.value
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

const getSegmentStyle = ( chordName: string ) => {
  const isTarget = selectedKeyIdx.value !== null && (
    ( selectedType.value === 'major' && activeKeys.value[selectedKeyIdx.value]?.major === chordName ) ||
    ( selectedType.value === 'minor' && activeKeys.value[selectedKeyIdx.value]?.vi === chordName ) ||
    ( selectedType.value === 'dim' && activeKeys.value[selectedKeyIdx.value]?.dim === chordName )
  );

  const defaultStyle = {
    fill: 'rgba(255,255,255,0.03)',
    stroke: 'rgba(255,255,255,0.2)',
    isFamily: false,
    isSelected: false,
    color: '#ffffff',
    fillOpacity: 1,
    textOpacity: 0.95
  };

  if ( selectedKeyIdx.value === null ) return defaultStyle;

  const family = getFamilyChords( selectedKeyIdx.value, selectedType.value );
  const normalize = ( n: string ) => n.toLowerCase().replace( ' major', '' ).replace( ' minor', '' ).replace( 'm', '' ).replace( 'dim', '' ).trim();
  const matchingChord = family.find( c => normalize( c.name ) === normalize( chordName ) );

  if ( matchingChord ) {
    const colorMap: Record<string, string> = {
      'text-indigo-400': '#818cf8',
      'text-emerald-400': '#10b981',
      'text-orange-400': '#f59e0b',
      'text-cyan-400': '#06b6d4',
      'text-blue-400': '#3b82f6',
      'text-rose-400': '#f43f5e',
      'text-fuchsia-400': '#a855f7'
    };
    const color = colorMap[matchingChord.color] || '#ffffff';

    if ( isTarget ) {
      return { fill: `${color}66`, stroke: color, isFamily: true, isSelected: true, color, fillOpacity: 1, textOpacity: 1 };
    } else {
      return { fill: `${color}25`, stroke: `${color}99`, isFamily: true, isSelected: false, color, fillOpacity: 0.8, textOpacity: 1 };
    }
  }

  return { ...defaultStyle, fillOpacity: 0.4 };
};

const playTriad = ( note: string, type: 'major' | 'minor' | 'dim' ) => {
  const synth = SynthEngine.getInstance();
  const root = note.replace( /(?:dim|m)$/i, '' );

  const f1 = Note.freq( `${root}3` );
  let n2Name, n3Name;

  if ( type === 'major' ) {
    n2Name = Note.transpose( root, 'M3' );
    n3Name = Note.transpose( root, 'P5' );
  } else if ( type === 'minor' ) {
    n2Name = Note.transpose( root, 'm3' );
    n3Name = Note.transpose( root, 'P5' );
  } else {
    n2Name = Note.transpose( root, 'm3' );
    n3Name = Note.transpose( root, 'd5' );
  }

  currentTriadNotes.value = [root, n2Name, n3Name];

  let f2 = Note.freq( `${n2Name}3` );
  let f3 = Note.freq( `${n3Name}3` );

  // Keep 3rd and 5th in ascending root position above the root
  if ( f1 && f2 && f2 < f1 ) f2 *= 2;
  if ( f1 && f3 && f3 < f1 ) f3 *= 2;

  const noteVol = 0.2; // ~0.35 / sqrt(3) for clean triad blending
  if ( f1 ) synth.playNote( f1, 550, noteVol );
  setTimeout( () => { if ( f2 ) synth.playNote( f2, 550, noteVol ); }, 45 );
  setTimeout( () => { if ( f3 ) synth.playNote( f3, 550, noteVol ); }, 90 );
};

const handleSelection = ( idx: number, type: 'major' | 'minor' | 'dim' | 'ii' | 'iii' | 'vi' ) => {
  const key = activeKeys.value[idx]!;
  setSelectedKeyIdx( idx );
  setSelectedType( type );

  let label = '';
  if ( type === 'major' ) label = key.major;
  else if ( type === 'ii' ) label = key.ii;
  else if ( type === 'iii' ) label = key.iii;
  else if ( type === 'vi' || type === 'minor' ) label = key.vi;
  else label = key.dim;

  const playType = ( type === 'ii' || type === 'iii' || type === 'vi' ) ? 'minor' : type;
  playTriad( label, playType );
};

const selectChordByName = ( chordName: string ) => {
  const keys = activeKeys.value;

  for ( let i = 0; i < keys.length; i++ ) {
    const key = keys[i]!;
    if ( key.major === chordName ) { handleSelection( i, 'major' ); return; }
    if ( key.ii === chordName ) { handleSelection( i, 'ii' ); return; }
    if ( key.iii === chordName ) { handleSelection( i, 'iii' ); return; }
    if ( key.vi === chordName ) { handleSelection( i, 'vi' ); return; }
    if ( key.dim === chordName ) { handleSelection( i, 'dim' ); return; }
  }
};

const emit = defineEmits( ['back', 'navigate-tonnetz'] );

const currentFamilyChords = computed( () => {
  if ( selectedKeyIdx.value === null ) return [];
  return getFamilyChords( selectedKeyIdx.value, selectedType.value );
} );

const currentFamilyParams = computed( () => {
  return currentFamilyChords.value.map( c => ( {
    ...c,
    hexColor: getSegmentStyle( c.name ).color
  } ) );
} );

watch( [selectedKeyIdx, selectedType], () => {
  clearToggledChords();
} );

provide( HARMONIC_SELECTION_KEY, {
  selectedKeyIdx,
  selectedType,
  activeKeys,
  currentTriadNotes
} );

provide( HARMONIC_NAVIGATE_KEY, {
  navigateToTonnetz: () => emit( 'navigate-tonnetz' )
} );

onActivated( () => activate() );
onDeactivated( () => deactivate() );
</script>

<template>
  <div class="space-y-8 max-w-5xl mx-auto px-3 sm:px-6">

    <!-- Module Header -->
    <header class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div class="min-w-0">
        <button
          @click="emit( 'back' )"
          class="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-white transition-colors mb-4 flex items-center gap-2"
        >
          <span>←</span> Back to Tonic
        </button>
        <h2 class="text-4xl font-black text-white italic tracking-tighter uppercase">Harmonic <span
            class="text-indigo-500"
          >Orbit</span> <span class="text-indigo-400 text-lg">Lab</span></h2>
        <p class="text-slate-500 text-xs font-mono uppercase tracking-widest mt-1">Holographic Relationship Mapping &
          Diatonic Zoom
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2 sm:gap-3">
        <IntelligenceButton
          toolId="harmonicorbit"
          label="Learn & How-To"
          colorClass="text-sky-500"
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
            <h4 class="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Theory Mode</h4>

            <button
              @click="isFifthsMode = !isFifthsMode"
              class="w-full flex flex-col items-start p-4 rounded-xl border transition-all text-left group"
              :class="!isFifthsMode ? 'bg-indigo-500/10 border-indigo-500/50' : 'bg-slate-900/50 border-white/5 hover:bg-slate-800'"
            >
              <div class="flex items-center justify-between w-full mb-2">
                <span
                  class="text-xs font-black uppercase tracking-widest transition-colors"
                  :class="!isFifthsMode ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-400'"
                >{{ isFifthsMode ? 'Circle of Fifths' : 'Circle of Fourths' }}</span>
                <div
                  class="w-8 h-4 rounded-full relative transition-colors"
                  :class="!isFifthsMode ? 'bg-indigo-500' : 'bg-slate-700'"
                >
                  <div
                    class="absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform"
                    :class="!isFifthsMode ? 'translate-x-4' : 'translate-x-0'"
                  ></div>
                </div>
              </div>
              <p class="text-[11px] text-slate-500 leading-relaxed group-hover:text-slate-400 transition-colors">
                Choose the direction of the musical clock (Fifths or Fourths).
              </p>
            </button>

            <button
              @click="showDegrees = !showDegrees"
              class="w-full flex flex-col items-start p-4 rounded-xl border transition-all text-left group"
              :class="showDegrees ? 'bg-sky-500/10 border-sky-500/50' : 'bg-slate-900/50 border-white/5 hover:bg-slate-800'"
            >
              <div class="flex items-center justify-between w-full mb-2">
                <span
                  class="text-xs font-black uppercase tracking-widest transition-colors"
                  :class="showDegrees ? 'text-sky-400' : 'text-slate-500 group-hover:text-slate-400'"
                >Display Degrees</span>
                <div
                  class="w-8 h-4 rounded-full relative transition-colors"
                  :class="showDegrees ? 'bg-sky-500' : 'bg-slate-700'"
                >
                  <div
                    class="absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform"
                    :class="showDegrees ? 'translate-x-4' : 'translate-x-0'"
                  ></div>
                </div>
              </div>
              <p class="text-[11px] text-slate-500 leading-relaxed group-hover:text-slate-400 transition-colors">
                Show the "Family Numbers" (I, IV, V) to see how the keys are related.
              </p>
            </button>
          </div>

          <div class="space-y-4 pt-6 border-t border-white/5">
            <h4 class="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Visuals</h4>
            <button
              @click="showGlow = !showGlow"
              class="w-full flex flex-col items-start p-4 rounded-xl border transition-all text-left group"
              :class="showGlow ? 'bg-rose-500/10 border-rose-500/50' : 'bg-slate-900/50 border-white/5 hover:bg-slate-800'"
            >
              <div class="flex items-center justify-between w-full mb-2">
                <span
                  class="text-xs font-black uppercase tracking-widest transition-colors"
                  :class="showGlow ? 'text-rose-400' : 'text-slate-500 group-hover:text-slate-400'"
                >Plasma Glow</span>
                <div
                  class="w-8 h-4 rounded-full relative transition-colors"
                  :class="showGlow ? 'bg-rose-500' : 'bg-slate-700'"
                >
                  <div
                    class="absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform"
                    :class="showGlow ? 'translate-x-4' : 'translate-x-0'"
                  ></div>
                </div>
              </div>
              <p class="text-[11px] text-slate-500 leading-relaxed group-hover:text-slate-400 transition-colors">
                Enable intensity gradients and harmonic neighbor bloom effects.
              </p>
            </button>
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

    <!-- Main Lab View -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      <OrbitWheel
        :active-keys="activeKeys"
        :selected-key-idx="selectedKeyIdx"
        :selected-type="selectedType"
        :show-degrees="showDegrees"
        :show-glow="showGlow"
        :get-segment-style="getSegmentStyle"
        @select="handleSelection"
      />

      <KeyFamilyPanel
        :selected-key-idx="selectedKeyIdx"
        :active-keys="activeKeys"
        :current-triad-notes="currentTriadNotes"
        :family-chords="currentFamilyChords"
        @open-guitar="openGuitarPopover"
        @select-chord="selectChordByName"
      />
    </div>

    <!-- Floating Fretboard Explorer -->
    <GuitarChordPopover
      :is-open="isGuitarPopoverOpen"
      :family-chords="currentFamilyParams"
      @close="isGuitarPopoverOpen = false"
    />
  </div>
</template>

<style scoped>
@reference "tailwindcss";

.origin-center {
  transform-origin: center;
}

.perspective-500 {
  perspective: 500px;
}
</style>
