<script setup lang="ts">
/**
 * TonnetzSidebar — Tabbed Inspector & Recommendations Sidebar
 *
 * Houses the three TonnetzModule right-panel tabs:
 *   - Current: Selected triad intervals and P/L/R Neo-Riemannian transforms
 *   - Ex. Moves: Hybrid chord suggestions from the song database
 *   - Songs: Matching harmonic paths with HarmonicDNA sparklines
 *
 * @module modules/tonnetz/components/TonnetzSidebar
 */

import { computed } from 'vue';
import type { ScoredSuggestion, SongEntry } from '@spectralsuite/core';
import HarmonicDNA from '../../../components/HarmonicDNA.vue';

const props = defineProps<{
  activeTab: 'selection' | 'suggestions' | 'songs';
  selectedTriad: string[];
  selectedTriadType: 'major' | 'minor';
  selectedRoot: string;
  transformAnimKey: number;
  suggestions: ScoredSuggestion[];
  isDatabaseReady: boolean;
  similarSongs: { song: SongEntry; score: number; matchedPath?: any[] }[];
  hasSpotifyDevRestriction: boolean;
  resolvedMetadata: Record<string, any>;
  activeComparisonPath: any[];
  currentPath: any[];
}>();

const emit = defineEmits<{
  ( e: 'update:activeTab', tab: 'selection' | 'suggestions' | 'songs' ): void;
  ( e: 'apply-p' ): void;
  ( e: 'apply-l' ): void;
  ( e: 'apply-r' ): void;
  ( e: 'select-note', note: string ): void;
  ( e: 'update:activeComparisonPath', path: any[] ): void;
}>();

/**
 * Gets a human-readable chord name from the triad.
 * e.g. ['C', 'E', 'G'] + 'major' → "C Major"
 *      ['A', 'C', 'E'] + 'minor' → "A minor"
 */
const chordDisplayName = computed( () => {
  if ( !props.selectedRoot ) return '';
  return `${props.selectedRoot} ${props.selectedTriadType === 'major' ? 'Major' : 'minor'}`;
} );

/**
 * Gets the interval names for educational display.
 * Shows what intervals make up the current triad.
 */
const intervalDisplay = computed( () => {
  if ( props.selectedTriad.length !== 3 ) return [];

  if ( props.selectedTriadType === 'major' ) {
    return [
      { note: props.selectedTriad[0], label: 'Root', color: 'text-indigo-400' },
      { note: props.selectedTriad[1], label: 'Major 3rd', color: 'text-emerald-400' },
      { note: props.selectedTriad[2], label: 'Perfect 5th', color: 'text-sky-400' }
    ];
  } else {
    return [
      { note: props.selectedTriad[0], label: 'Root', color: 'text-rose-400' },
      { note: props.selectedTriad[1], label: 'minor 3rd', color: 'text-amber-400' },
      { note: props.selectedTriad[2], label: 'Perfect 5th', color: 'text-sky-400' }
    ];
  }
} );
</script>

<template>
  <div class="lg:col-span-4 flex flex-col h-full">
    <!-- Unified Tabbed Sidebar -->
    <div class="glass-container p-0 overflow-hidden flex flex-col min-h-[600px]">
      <!-- Tab Headers -->
      <div class="flex border-b border-white/5 bg-white/5">
        <button
          @click="emit( 'update:activeTab', 'selection' )"
          class="flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-colors hover:bg-white/5"
          :class="activeTab === 'selection' ? 'text-indigo-400 bg-white/5 border-b-2 border-indigo-500' : 'text-slate-500'"
        >
          Current
        </button>
        <button
          @click="emit( 'update:activeTab', 'suggestions' )"
          class="flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-colors hover:bg-white/5"
          :class="activeTab === 'suggestions' ? 'text-violet-400 bg-white/5 border-b-2 border-violet-500' : 'text-slate-500'"
        >
          Ex. Moves
        </button>
        <button
          @click="emit( 'update:activeTab', 'songs' )"
          class="flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-colors hover:bg-white/5"
          :class="activeTab === 'songs' ? 'text-emerald-400 bg-white/5 border-b-2 border-emerald-500' : 'text-slate-500'"
        >
          Songs
        </button>
      </div>

      <!-- Tab Content -->
      <div class="p-6 flex-1 flex flex-col relative">

        <!-- SELECTION TAB -->
        <div
          v-if=" activeTab === 'selection' "
          class="flex-1 flex flex-col animate-in fade-in slide-in-from-left-4 duration-300"
        >
          <div
            v-if=" selectedTriad.length === 3 "
            class="space-y-6"
            :key="transformAnimKey"
          >
            <!-- Chord Name -->
            <div>
              <p class="text-[13px] font-black text-violet-400 uppercase tracking-[0.4em] mb-3">
                Selected Triad
              </p>
              <h3 class="text-4xl font-black text-white italic tracking-tighter">
                {{ chordDisplayName }}
              </h3>
              <p class="text-[10px] text-slate-500 uppercase tracking-widest mt-2">
                {{ selectedTriadType === 'major' ? '▲ Major (upward triangle)' : '▼ Minor (downward triangle)' }}
              </p>
            </div>

            <!-- Interval Breakdown -->
            <div class="space-y-2">
              <h4 class="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                Intervals
              </h4>
              <div
                v-for=" ( interval, i ) in intervalDisplay "
                :key="i"
                class="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5"
              >
                <div
                  class="w-8 h-8 rounded-lg bg-black/30 flex items-center justify-center font-black text-[15px]"
                  :class="interval.color"
                >
                  {{ interval.note }}
                </div>
                <span class="text-xs font-bold text-slate-400">{{ interval.label }}</span>
              </div>
            </div>

            <!-- Neo-Riemannian Transform Buttons -->
            <div class="space-y-3 pt-4 border-t border-white/5">
              <h4 class="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                Transforms
              </h4>
              <div class="grid grid-cols-3 gap-2">
                <!-- P (Parallel) -->
                <button
                  @click="emit( 'apply-p' )"
                  class="transform-btn group p-4 rounded-2xl border transition-all text-center bg-indigo-500/5 border-indigo-500/20 hover:bg-indigo-500/15 hover:border-indigo-500/40 active:scale-95"
                >
                  <span
                    class="block text-2xl font-black text-indigo-400 mb-1 group-hover:scale-110 transition-transform"
                  >P</span>
                  <span class="text-[9px] font-bold text-slate-500">Parallel</span>
                </button>

                <!-- L (Leading-tone) -->
                <button
                  @click="emit( 'apply-l' )"
                  class="transform-btn group p-4 rounded-2xl border transition-all text-center bg-emerald-500/5 border-emerald-500/20 hover:bg-emerald-500/15 hover:border-emerald-500/40 active:scale-95"
                >
                  <span
                    class="block text-2xl font-black text-emerald-400 mb-1 group-hover:scale-110 transition-transform"
                  >L</span>
                  <span class="text-[9px] font-bold text-slate-500">Leading</span>
                </button>

                <!-- R (Relative) -->
                <button
                  @click="emit( 'apply-r' )"
                  class="transform-btn group p-4 rounded-2xl border transition-all text-center bg-rose-500/5 border-rose-500/20 hover:bg-rose-500/15 hover:border-rose-500/40 active:scale-95"
                >
                  <span
                    class="block text-2xl font-black text-rose-400 mb-1 group-hover:scale-110 transition-transform"
                  >R</span>
                  <span class="text-[9px] font-bold text-slate-500">Relative</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Empty State -->
          <div
            v-else
            class="flex-1 flex flex-col items-center justify-center opacity-20 text-center py-12"
          >
            <div
              class="w-20 h-20 rounded-full border border-dashed border-white/20 mb-6 flex items-center justify-center text-4xl"
            >
              🔺
            </div>
            <p class="font-black uppercase tracking-widest text-[10px] text-white">Explore the Lattice</p>
            <p class="text-xs text-slate-500 px-10 mt-2 italic">
              Click any node to build a triad and explore harmonic relationships on the Tonnetz.
            </p>
          </div>
        </div>

        <!-- SUGGESTIONS TAB -->
        <div
          v-else-if=" activeTab === 'suggestions' "
          class="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300"
        >
          <div class="flex items-center justify-between mb-2">
            <p class="text-[10px] text-slate-500 uppercase tracking-widest">
              Next Moves
            </p>
            <div
              v-if=" !isDatabaseReady "
              class="text-[8px] text-amber-500 animate-pulse font-black uppercase"
            >
              Loading Database...
            </div>
          </div>

          <div
            v-if=" suggestions.length > 0 "
            class="grid grid-cols-1 sm:grid-cols-2 gap-2"
          >
            <button
              v-for=" s in suggestions "
              :key="s.chord"
              @click="emit( 'select-note', s.chord.replace( /m$/, '' ) )"
              class="p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-violet-500/10 hover:border-violet-500/30 transition-all text-left group"
            >
              <div class="flex justify-between items-center mb-1">
                <span class="text-sm font-black text-white">{{ s.chord }}</span>
                <span class="text-[9px] font-mono text-slate-500">
                  {{ Math.round( s.score * 100 ) }}%
                </span>
              </div>
              <div class="text-[8px] uppercase tracking-tighter text-slate-500 group-hover:text-violet-400">
                {{ s.reason }}
              </div>
            </button>
          </div>
          <div
            v-else
            class="py-8 text-center opacity-30"
          >
            <p class="text-[9px] uppercase tracking-widest">Select a chord to see best-fit paths</p>
          </div>
        </div>

        <!-- SIMILAR SONGS TAB -->
        <div
          v-else-if=" activeTab === 'songs' "
          class="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300"
        >
          <div class="flex items-center justify-between mb-2">
            <p class="text-[10px] text-slate-500 uppercase tracking-widest">
              Matches Pattern
            </p>
            <div
              v-if=" hasSpotifyDevRestriction "
              class="group relative"
            >
              <span
                class="text-[10px] bg-amber-500/20 text-amber-500 px-2 py-0.5 rounded-full cursor-help font-black tracking-tighter"
              >DEV MODE LIMIT</span>
              <div
                class="absolute right-0 bottom-full mb-2 w-48 p-3 rounded-xl bg-slate-900 border border-white/10 text-[9px] text-slate-400 leading-relaxed shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50"
              >
                Spotify restricts major label metadata (Beatles, etc.) for apps in Development Mode. Only
                whitelisted
                test users can see these.
              </div>
            </div>
          </div>

          <div
            v-if=" similarSongs.length > 0 "
            class="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar"
          >
            <div
              v-for=" item in similarSongs "
              :key="item.song.id"
              @click="emit( 'update:activeComparisonPath', activeComparisonPath === (item.matchedPath ?? []) ? [] : (item.matchedPath ?? []) )"
              class="p-3 rounded-xl bg-spectral-900/50 border flex gap-4 items-center group transition-all hover:bg-white/5 cursor-pointer"
              :class="activeComparisonPath === item.matchedPath ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-white/5'"
            >
              <!-- Album Art -->
              <div
                v-if=" item.song.spotifyId && resolvedMetadata[item.song.spotifyId] "
                class="w-12 h-12 shrink-0 rounded-lg overflow-hidden bg-black/40 border border-white/10"
              >
                <img
                  :src="resolvedMetadata[item.song.spotifyId].artwork"
                  class="w-full h-full object-cover"
                >
              </div>
              <div
                v-else
                class="w-12 h-12 shrink-0 rounded-lg bg-white/5 flex items-center justify-center text-xs opacity-20"
              >
                🎵
              </div>

              <div class="flex-1 min-w-0">
                <template v-if=" item.song.spotifyId && resolvedMetadata[item.song.spotifyId] ">
                  <p class="text-xs font-bold text-white truncate">{{ resolvedMetadata[item.song.spotifyId].title }}
                  </p>
                  <p class="text-[10px] text-indigo-400 truncate">{{ resolvedMetadata[item.song.spotifyId].artist }}
                  </p>
                </template>
                <template v-else>
                  <p class="text-xs font-bold text-white mb-0.5">Song #{{ item.song.id }}</p>
                </template>

                <!-- Harmonic DNA Sparkline -->
                <div class="mt-2 flex items-center gap-2">
                  <HarmonicDNA
                    :path="item.matchedPath ?? []"
                    :width="60"
                    :height="15"
                    :color="activeComparisonPath === item.matchedPath ? '#10b981' : '#64748b'"
                    :glow="activeComparisonPath === item.matchedPath"
                  />
                  <span
                    class="text-[8px] font-black uppercase tracking-tighter text-slate-500 group-hover:text-emerald-400 transition-colors"
                  >
                    {{ activeComparisonPath === item.matchedPath ? 'Plotted' : 'Plot DNA' }}
                  </span>
                </div>

                <div class="flex items-center gap-2 mt-1">
                  <p class="text-[8px] text-slate-500 uppercase tracking-widest">{{ item.song.genre }} •
                    {{ item.song.decade }}
                  </p>
                  <a
                    v-if=" item.song.spotifyId "
                    :href="`https://open.spotify.com/track/${item.song.spotifyId}`"
                    target="_blank"
                    class="text-[10px] grayscale hover:grayscale-0 opacity-50 hover:opacity-100 transition-all"
                    title="Open in Spotify"
                    @click.stop
                  >
                    Spotify ↗
                  </a>
                </div>
              </div>
              <!-- Score Badge -->
              <div class="text-[10px] font-mono font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-md">
                {{ Math.round( item.score * 100 ) }}%
              </div>
            </div>
          </div>
          <div
            v-else
            class="py-8 text-center opacity-30"
          >
            <p class="text-[9px] uppercase tracking-widest">
              {{ currentPath.length < 2 ? 'Play 2+ chords to find matches' : 'No similar songs found' }}
            </p>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<style scoped>
@reference "tailwindcss";

.glass-container {
  @apply rounded-lg bg-white/5 border border-white/5 backdrop-blur-xl;
}

.transform-btn {
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.transform-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.3);
}

.transform-btn:active {
  transform: scale(0.95) translateY(0);
}
</style>
