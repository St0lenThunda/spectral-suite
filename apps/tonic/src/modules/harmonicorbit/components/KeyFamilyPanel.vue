<script setup lang="ts">
/**
 * KeyFamilyPanel — Diatonic Zoom & Key Family Anatomy Panel
 *
 * Displays the selected key's signature, staff notation triad preview,
 * fretboard explorer trigger, 7 diatonic family chords, mentor fact,
 * and embedded TonnetzPreview.
 *
 * @module modules/harmonicorbit/components/KeyFamilyPanel
 */

import { computed, onUnmounted, ref } from 'vue';
import { Note } from '@spectralsuite/core';
import TonnetzPreview from '../TonnetzPreview.vue';
import type { OrbitKeyEntry } from './OrbitWheel.vue';

export interface FamilyChordItem {
  degree: string;
  name: string;
  type: string;
  desc: string;
  color: string;
  bg: string;
  border: string;
}

const props = defineProps<{
  selectedKeyIdx: number | null;
  activeKeys: OrbitKeyEntry[];
  currentTriadNotes: string[];
  familyChords: FamilyChordItem[];
}>();

const emit = defineEmits<{
  ( e: 'open-guitar', chordName: string, chordType: string ): void;
  ( e: 'select-chord', chordName: string ): void;
}>();

const activeProgId = ref<string | null>( null );
let progTimers: ReturnType<typeof setTimeout>[] = [];

const clearProgressionTimers = () => {
  progTimers.forEach( clearTimeout );
  progTimers = [];
  activeProgId.value = null;
};

onUnmounted( clearProgressionTimers );

const getTriadChromas = ( chordName: string, type: string ): number[] => {
  const root = chordName.replace( /(?:dim|m)$/i, '' );
  const third = type === 'Major' ? 'M3' : 'm3';
  const fifth = type === 'Dim' ? 'd5' : 'P5';
  return [root, Note.transpose( root, third ), Note.transpose( root, fifth )]
    .map( n => Note.chroma( n ) )
    .filter( ( c ): c is number => c !== undefined );
};

const activeChromas = computed( () =>
  new Set(
    props.currentTriadNotes
      .map( n => Note.chroma( n ) )
      .filter( ( c ): c is number => c !== undefined )
  )
);

const getSharedNoteLabel = ( chord: FamilyChordItem ): string | null => {
  if ( activeChromas.value.size === 0 ) return null;
  const chromas = getTriadChromas( chord.name, chord.type );
  const shared = chromas.filter( c => activeChromas.value.has( c ) ).length;
  if ( shared === 3 ) return 'Active (3/3)';
  if ( shared > 0 ) return `${shared}/3 shared`;
  return '0/3 shared';
};

const neighborSummary = computed( () => {
  if ( props.selectedKeyIdx === null ) return null;
  const iv = props.activeKeys[( props.selectedKeyIdx + 11 ) % 12];
  const center = props.activeKeys[props.selectedKeyIdx];
  const v = props.activeKeys[( props.selectedKeyIdx + 1 ) % 12];
  if ( !iv || !center || !v ) return null;
  return { iv: iv.major, center: center.major, v: v.major, vi: center.vi, dim: center.dim };
} );

const PROGRESSION_RECIPES = [
  { id: 'pop', label: 'I → V → vi → IV', tag: 'Pop', degrees: ['I', 'V', 'vi', 'IV'] },
  { id: 'jazz', label: 'ii → V → I', tag: 'Jazz', degrees: ['ii', 'V', 'I'] },
  { id: 'classic', label: 'I → IV → V → I', tag: 'Rock', degrees: ['I', 'IV', 'V', 'I'] },
];

const playProgression = ( recipe: typeof PROGRESSION_RECIPES[number] ) => {
  clearProgressionTimers();
  activeProgId.value = recipe.id;

  const sequence = recipe.degrees
    .map( deg => props.familyChords.find( c => c.degree.toLowerCase() === deg.toLowerCase() ) )
    .filter( ( c ): c is FamilyChordItem => !!c );

  sequence.forEach( ( chord, stepIdx ) => {
    const t = setTimeout( () => {
      emit( 'select-chord', chord.name );
      if ( stepIdx === sequence.length - 1 ) {
        const endT = setTimeout( () => { activeProgId.value = null; }, 650 );
        progTimers.push( endT );
      }
    }, stepIdx * 650 );
    progTimers.push( t );
  } );
};
</script>

<template>
  <div class="lg:col-span-5 space-y-6">
    <div class="glass-container p-8 min-h-[400px] flex flex-col">
      <div
        v-if=" selectedKeyIdx !== null && activeKeys[selectedKeyIdx] "
        class="space-y-8 animate-in slide-in-from-right-4 duration-500"
      >
        <!-- Anatomy Header -->
        <div class="flex flex-col sm:flex-row justify-between items-start gap-6">
          <div>
            <p class="text-[13px] font-black text-indigo-400 uppercase tracking-[0.4em] mb-4">Key Family</p>
            <div class="flex items-center gap-3 mb-2">
              <h3 class="text-5xl font-black text-slate-100 italic tracking-tighter">
                {{ activeKeys[selectedKeyIdx]!.major }}
              </h3>
              <!-- Key Signature Badge -->
              <div
                class="px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center gap-1"
              >
                <span class="text-2xl font-black text-indigo-400">
                  {{ activeKeys[selectedKeyIdx]!.signature === '0' ? '♮' : activeKeys[selectedKeyIdx]!.signature }}
                </span>
                <span class="text-[10px] font-black text-slate-500 uppercase">
                  {{ activeKeys[selectedKeyIdx]!.signature === '0' ? 'Natural' :
                    activeKeys[selectedKeyIdx]!.signature.includes( '♯' ) ? 'Sharp' + ( activeKeys[selectedKeyIdx]!.signature.charAt( 0 ) !== '1' ? 's' : '' ) :
                      'Flat' + ( activeKeys[selectedKeyIdx]!.signature.charAt( 0 ) !== '1' ? 's' : '' ) }}
                </span>
              </div>
            </div>
            <p class="text-[14px] text-slate-500 leading-relaxed italic">
              Notes and chords belonging to the house of {{ activeKeys[selectedKeyIdx]!.major }} Major.
            </p>
          </div>

          <!-- Musical Staff Notation SVG -->
          <div class="flex flex-col items-center gap-3">
            <div
              class="w-36 h-24 bg-white/5 rounded-2xl border border-white/10 relative overflow-hidden flex items-center justify-center"
            >
              <svg
                viewBox="0 0 100 60"
                class="w-full h-full stroke-white/20"
              >
                <line x1="10" y1="15" x2="90" y2="15" stroke-width="0.8" />
                <line x1="10" y1="25" x2="90" y2="25" stroke-width="0.8" />
                <line x1="10" y1="35" x2="90" y2="35" stroke-width="0.8" />
                <line x1="10" y1="45" x2="90" y2="45" stroke-width="0.8" />
                <line x1="10" y1="55" x2="90" y2="55" stroke-width="0.8" />

                <text
                  x="10"
                  y="50"
                  class="fill-indigo-400 font-serif text-5xl select-none"
                >∮</text>

                <circle cx="45" cy="45" r="5" class="fill-white stroke-none" />
                <circle cx="60" cy="35" r="5" class="fill-white stroke-none opacity-80" />
                <circle cx="75" cy="25" r="5" class="fill-white stroke-none opacity-60" />
              </svg>
            </div>
            <p
              class="text-[15px] font-black tracking-[0.3em] text-indigo-400 uppercase bg-indigo-500/5 px-3 py-1 rounded-full border border-indigo-500/10 mb-2">
              {{ currentTriadNotes.join( ' - ' ) || '???' }}
            </p>
            <button
              @click="emit( 'open-guitar', activeKeys[selectedKeyIdx]!.major, 'Major' )"
              class="w-full mt-2 py-2 px-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400 text-[9px] font-black uppercase tracking-widest hover:bg-amber-500/20 hover:border-amber-500/50 transition-all flex items-center justify-center gap-2"
            >
              <span class="text-[12px]">🎸</span> Fretboard Explorer
            </button>
          </div>
        </div>

        <!-- Why These 7 Chords Lit Up + Ring Role Legend -->
        <div
          v-if=" neighborSummary "
          class="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3"
        >
          <p class="text-[11px] font-black uppercase tracking-widest text-indigo-300">
            Why These 7 Chords Lit Up
          </p>
          <p class="text-xs text-slate-300 leading-relaxed">
            Every chord in <strong class="text-white">{{ neighborSummary.center }}</strong> sits inside a 3-slice cluster:
            <strong class="text-cyan-300">{{ neighborSummary.iv }} (IV)</strong>,
            <strong class="text-indigo-300">{{ neighborSummary.center }} (I)</strong>, and
            <strong class="text-sky-300">{{ neighborSummary.v }} (V)</strong>.
            Each inner minor wedge shares 2 of 3 notes with its outer Major neighbor, while
            <strong class="text-fuchsia-300">{{ neighborSummary.dim }} (vii°)</strong> adds leading-tone pull back home.
          </p>
          <div class="flex flex-wrap gap-1.5 text-[10px] font-bold">
            <span class="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/20">
              Outer: Major Pillars
            </span>
            <span class="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/20">
              Middle: Relative Minors (2/3 shared)
            </span>
            <span class="px-2 py-0.5 rounded-full bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/20">
              Inner: Dim Tension
            </span>
          </div>
        </div>

        <!-- 1-Click Progression Recipes -->
        <div class="space-y-2">
          <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">
            Play Lit-Up Progressions
          </p>
          <div class="flex flex-wrap gap-2">
            <button
              v-for=" recipe in PROGRESSION_RECIPES "
              :key="recipe.id"
              type="button"
              @click="playProgression( recipe )"
              class="px-3 py-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              :class="activeProgId === recipe.id
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'"
            >
              <span>▶</span>
              <span>{{ recipe.label }}</span>
              <span class="text-[9px] uppercase tracking-wider text-slate-500">{{ recipe.tag }}</span>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div
            v-for=" chord in familyChords "
            :key="chord.degree"
            class="p-4 rounded-2xl border transition-all group flex flex-col items-start gap-2"
            :class="[chord.bg, chord.border, 'hover:brightness-125 hover:scale-[1.02] cursor-pointer']"
            @click="emit( 'select-chord', chord.name )"
          >
            <div class="flex items-center justify-between w-full">
              <div
                class="w-8 h-8 rounded-lg bg-black/20 flex items-center justify-center font-black text-[13px]"
                :class="chord.color"
              >
                {{ chord.degree }}
              </div>
              <div
                class="text-[10px] font-black uppercase"
                :class="chord.color"
              >
                {{ chord.type }}
              </div>
            </div>
            <div class="w-full">
              <div class="flex items-center justify-between gap-2">
                <p class="text-[16px] font-black text-slate-100 italic leading-tight">{{ chord.name }}</p>
                <span
                  v-if=" getSharedNoteLabel( chord ) "
                  class="text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/30 text-slate-300"
                >
                  {{ getSharedNoteLabel( chord ) }}
                </span>
              </div>
              <p class="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">{{ chord.desc }}</p>
            </div>
          </div>
        </div>

        <div class="p-6 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 flex gap-4">
          <span class="text-2xl mt-1">💡</span>
          <div>
            <h5 class="text-[13px] font-black text-indigo-300 uppercase tracking-widest mb-1">Mentor Fact</h5>
            <p class="text-[14px] text-slate-400 leading-relaxed">
              {{ activeKeys[selectedKeyIdx]!.fact }}
            </p>
          </div>
        </div>

        <!-- Tonnetz Mini Preview Accordion -->
        <TonnetzPreview />
      </div>

      <!-- Empty State -->
      <div
        v-else
        class="flex-1 flex flex-col items-center justify-center opacity-20 text-center"
      >
        <div
          class="w-20 h-20 rounded-full border border-dashed border-white/20 mb-6 flex items-center justify-center text-4xl"
        >
          🔭</div>
        <p class="font-black uppercase tracking-widest text-[10px] text-white">Deploy Scanner</p>
        <p class="text-xs text-slate-500 px-10 mt-2 italic mb-6">Select a key segment in the orbit to analyze its
          harmonic structure.</p>

        <div class="px-8 mt-4 border-t border-white/5 pt-8">
          <p class="text-[10px] text-slate-500 leading-relaxed max-w-[200px] mx-auto">
            Think of this wheel like a **Musical Clock**! Move right for bright "Sharps" and left for dreamy
            "Flats".
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@reference "tailwindcss";

.glass-container {
  @apply rounded-[3rem] bg-white/5 border border-white/5 backdrop-blur-xl;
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
