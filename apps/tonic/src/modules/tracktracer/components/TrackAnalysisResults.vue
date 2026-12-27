<script setup lang="ts">
import type { AnalysisResult } from '@spectralsuite/core';

const props = defineProps<{
  result: AnalysisResult;
  isPlaying: boolean;
  currentTime: number;
}>();

const emit = defineEmits<{
  ( e: 'toggle-playback' ): void;
  ( e: 'seek', time: number ): void;
  ( e: 'reset' ): void;
}>();

const formatDuration = ( seconds: number ) => {
  const mins = Math.floor( seconds / 60 );
  const secs = Math.floor( seconds % 60 );
  return `${mins}:${secs.toString().padStart( 2, '0' )}`;
};

// Camelot Wheel Mapping
const CAMELOT_MAP: Record<string, string> = {
  'C major': '8B', 'A minor': '8A',
  'G major': '9B', 'E minor': '9A',
  'D major': '10B', 'B minor': '10A',
  'A major': '11B', 'F# minor': '11A',
  'E major': '12B', 'C# minor': '12A',
  'B major': '1B', 'G# minor': '1A',
  'F# major': '2B', 'D# minor': '2A',
  'Db major': '3B', 'Bb minor': '3A',
  'Ab major': '4B', 'F minor': '4A',
  'Eb major': '5B', 'C minor': '5A',
  'Bb major': '6B', 'G minor': '6A',
  'F major': '7B', 'D minor': '7A',
};

const getCamelotCode = ( key: string ): string => {
  return CAMELOT_MAP[key] || '?';
};

const getCompatibleKeys = ( key: string ): string[] => {
  const camelot = CAMELOT_MAP[key];
  if ( !camelot ) return [];

  const num = parseInt( camelot.slice( 0, -1 ) );
  const letter = camelot.slice( -1 );

  const compatible: string[] = [];
  const samePos = `${num}${letter === 'A' ? 'B' : 'A'}`;
  const plus1 = `${num === 12 ? 1 : num + 1}${letter}`;
  const minus1 = `${num === 1 ? 12 : num - 1}${letter}`;

  for ( const [keyName, code] of Object.entries( CAMELOT_MAP ) ) {
    if ( code === samePos || code === plus1 || code === minus1 ) {
      compatible.push( `${keyName} (${code})` );
    }
  }
  return compatible.slice( 0, 4 );
};

const getEnergyProfile = ( energyMap: number[] ): { label: string, color: string } => {
  if ( !energyMap || energyMap.length === 0 ) return { label: 'Unknown', color: 'text-slate-400' };

  const avg = energyMap.reduce( ( a, b ) => a + b, 0 ) / energyMap.length;
  const max = Math.max( ...energyMap );
  const start = energyMap.slice( 0, Math.floor( energyMap.length * 0.2 ) );
  const end = energyMap.slice( Math.floor( energyMap.length * 0.8 ) );
  const startAvg = start.reduce( ( a, b ) => a + b, 0 ) / start.length;
  const endAvg = end.reduce( ( a, b ) => a + b, 0 ) / end.length;

  if ( avg > 0.6 && max > 0.9 ) return { label: 'High Energy', color: 'text-rose-400' };
  if ( avg < 0.3 ) return { label: 'Chill / Ambient', color: 'text-cyan-400' };
  if ( endAvg > startAvg * 1.5 ) return { label: 'Building', color: 'text-amber-400' };
  if ( startAvg > endAvg * 1.5 ) return { label: 'Fading', color: 'text-purple-400' };
  return { label: 'Balanced', color: 'text-emerald-400' };
};

const generateObservations = (): string[] => {
  const obs: string[] = [];

  if ( props.result.bpm < 90 ) obs.push( '• Slow tempo suggests ballad, ambient, or downtempo genre.' );
  else if ( props.result.bpm > 140 ) obs.push( '• Fast tempo indicates dance, drum & bass, or uptempo pop.' );
  else obs.push( '• Mid-tempo range is common for pop, hip-hop, and R&B.' );

  if ( props.result.key.includes( 'minor' ) ) obs.push( '• Minor key suggests emotional, melancholic, or introspective mood.' );
  else obs.push( '• Major key indicates uplifting, bright, or celebratory character.' );

  if ( props.result.sections.length > 4 ) obs.push( '• Complex arrangement with multiple distinct sections detected.' );
  else obs.push( '• Simple structure with minimal section changes.' );

  const energy = getEnergyProfile( props.result.energyMap );
  obs.push( `• Energy profile: ${energy.label} — suitable for ${energy.label === 'High Energy' ? 'peak-time DJ sets' : 'warm-up or cool-down'}. ` );

  return obs;
};

const exportAnalysis = () => {
  const analysis = {
    fileName: props.result.fileName,
    bpm: props.result.bpm,
    key: props.result.key,
    camelot: getCamelotCode( props.result.key ),
    compatibleKeys: getCompatibleKeys( props.result.key ),
    duration: props.result.duration,
    durationFormatted: formatDuration( props.result.duration ),
    energyProfile: getEnergyProfile( props.result.energyMap ).label,
    sections: props.result.sections,
    observations: generateObservations(),
    exportedAt: new Date().toISOString()
  };

  const blob = new Blob( [JSON.stringify( analysis, null, 2 )], { type: 'application/json' } );
  const link = document.createElement( 'a' );
  link.download = `tracktracer-${props.result.fileName.replace( /[^a-z0-9]/gi, '_' )}.json`;
  link.href = URL.createObjectURL( blob );
  link.click();
};

const handleSeek = ( event: MouseEvent ) => {
  const container = event.currentTarget as HTMLElement;
  const rect = container.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const percent = x / rect.width;
  emit( 'seek', percent * props.result.duration );
};
</script>

<template>
  <div class="lg:col-span-4 space-y-6">
    <div class="p-8 rounded-[2.5rem] bg-white/5 border border-white/5 backdrop-blur-xl flex flex-col gap-6">
      <div>
        <p class="text-[8px] font-black text-slate-500 uppercase tracking-[0.4em] mb-2">Subject Metadata</p>
        <h4 class="text-white font-black uppercase italic truncate">{{ result.fileName }}</h4>
      </div>

      <div class="h-px bg-white/5"></div>

      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <span class="text-[10px] text-slate-500 uppercase tracking-widest">Tempo</span>
          <span class="text-xl font-black text-blue-400 italic">{{ result.bpm }} BPM</span>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-[10px] text-slate-500 uppercase tracking-widest">Musical Key</span>
          <div class="text-right">
            <span class="text-lg font-black text-cyan-400 italic">{{ result.key }}</span>
            <span class="ml-2 text-sm font-black text-amber-400">{{ getCamelotCode( result.key ) }}</span>
          </div>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-[10px] text-slate-500 uppercase tracking-widest">Energy</span>
          <span
            :class="getEnergyProfile( result.energyMap ).color"
            class="text-sm font-black italic"
          >{{ getEnergyProfile( result.energyMap ).label }}</span>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-[10px] text-slate-500 uppercase tracking-widest">Runtime</span>
          <span class="text-base font-mono font-bold text-white">{{ formatDuration( result.duration ) }}</span>
        </div>
      </div>

      <!-- Compatible Keys (Pro Feature) -->
      <div class="pt-4 border-t border-white/5">
        <p class="text-[8px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-3">Harmonic Mix Keys</p>
        <div class="flex flex-wrap gap-2">
          <span
            v-for=" compatKey in getCompatibleKeys( result.key ) "
            :key="compatKey"
            class="text-[9px] px-2 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-300"
          >{{ compatKey }}</span>
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <button
          @click="emit( 'toggle-playback' )"
          class="w-full py-4 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95"
          :class="isPlaying ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-blue-600 text-white'"
        >
          <span class="text-xl">{{ isPlaying ? '⏸' : '▶' }}</span>
          <span
            class="font-black uppercase tracking-widest text-[10px]"
          >{{ isPlaying ? 'Pause Analysis Stream' : 'Deploy Audio Playback' }}</span>
        </button>

        <button
          @click="emit( 'reset' )"
          class="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 text-[9px] font-black uppercase tracking-widest text-slate-400 transition-all hover:text-white"
        >
          Destroy Findings & Reset
        </button>

        <button
          @click="exportAnalysis"
          class="w-full py-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-[9px] font-black uppercase tracking-widest text-emerald-400 transition-all flex items-center justify-center gap-2"
        >
          <span>💾</span> Export Analysis (JSON)
        </button>
      </div>
    </div>
  </div>

  <div class="lg:col-span-8 flex flex-col gap-6">
    <div
      class="p-10 rounded-[2.5rem] bg-white/5 border border-white/5 backdrop-blur-xl h-auto min-h-64 relative overflow-hidden flex flex-col"
    >
      <!-- Song Sections Labels -->
      <div class="flex h-6 mb-2 border-b border-white/5 items-center">
        <div
          v-for=" ( section, sIdx ) in result.sections "
          :key="'s-label-' + sIdx"
          class="h-full border-l border-white/5 px-2 flex items-center"
          :style="{ width: ( ( section.end - section.start ) / result.duration * 100 ) + '%' }"
        >
          <span
            class="text-[7px] font-black text-blue-500 uppercase tracking-widest whitespace-nowrap"
          >{{ section.label }}</span>
        </div>
      </div>

      <p class="text-[8px] font-black text-slate-500 uppercase tracking-[0.4em] mb-4">Waveform Blueprint (Energy Map)</p>
      <div
        class="flex-1 flex items-end gap-px relative cursor-crosshair group/blueprint"
        @click="handleSeek"
      >
        <div
          v-for=" ( point, idx ) in result.energyMap "
          :key="idx"
          class="flex-1 bg-linear-to-t from-blue-600/50 to-cyan-400 rounded-t-sm transition-all duration-1000 z-10"
          :style="{ height: ( point * 95 ) + '%', opacity: 0.3 + ( point * 0.7 ) }"
        ></div>

        <!-- Playback Progress Indicator -->
        <div
          v-if=" result.duration > 0 "
          class="absolute top-0 bottom-0 w-0.5 bg-white z-20 pointer-events-none shadow-[0_0_15px_rgba(255,255,255,0.8)]"
          :style="{ left: ( currentTime / result.duration * 100 ) + '%' }"
        >
          <div class="absolute -top-1 -left-1 w-2.5 h-2.5 bg-white rounded-full"></div>
        </div>

        <!-- Time Markers -->
        <div class="absolute -bottom-6 w-full flex justify-between px-1 text-[7px] font-mono text-slate-600">
          <span>0:00</span>
          <span>{{ formatDuration( result.duration * 0.25 ) }}</span>
          <span>{{ formatDuration( result.duration * 0.5 ) }}</span>
          <span>{{ formatDuration( result.duration * 0.75 ) }}</span>
          <span>{{ formatDuration( result.duration ) }}</span>
        </div>
      </div>

      <!-- CHORD TIMELINE -->
      <div
        class="h-12 mt-8 relative w-full bg-slate-900/50 border border-white/5 rounded-lg flex items-center overflow-hidden mb-2"
      >
        <div
          v-for=" ( chord, cIdx ) in result.chords "
          :key="'chord-' + cIdx"
          class="absolute top-0 bottom-0 border-l border-white/5 flex items-center justify-center overflow-hidden transition-all duration-200"
          :class="currentTime >= chord.start && currentTime < chord.end ? 'bg-indigo-600 text-white z-20 shadow-lg' : 'text-slate-600 hover:bg-white/5 hover:text-slate-400'"
          :style="{
            left: ( chord.start / result.duration * 100 ) + '%',
            width: ( ( chord.end - chord.start ) / result.duration * 100 ) + '%'
          }"
        >
          <span
            class="text-[8px] font-bold font-mono truncate px-0.5 tracking-tighter"
            :title="chord.symbol"
          >{{ chord.symbol }}</span>
        </div>

        <!-- Playhead (Synced) -->
        <div
          v-if=" result.duration > 0 "
          class="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-30 pointer-events-none shadow-[0_0_10px_rgba(244,63,94,0.8)]"
          :style="{ left: ( currentTime / result.duration * 100 ) + '%' }"
        ></div>
      </div>
    </div>

    <div class="p-10 rounded-[2.5rem] bg-white/5 border border-white/5 backdrop-blur-xl">
      <h4 class="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500 mb-6">Expert Observations <span
          class="text-indigo-400"
        >(Pro AI)</span></h4>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] text-slate-400 leading-relaxed italic">
        <p
          v-for=" ( obs, i ) in generateObservations() "
          :key="i"
        >{{ obs }}</p>
      </div>
    </div>
  </div>
</template>
