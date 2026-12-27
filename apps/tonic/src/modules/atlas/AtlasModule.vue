<script setup lang="ts">
/**
 * AtlasModule - The "Project Atlas" Source Code Explorer & Tutorial.
 *
 * This module is a living, interactive technical manual for Spectral Suite.
 * It lets you explore the architecture, search for concepts, test your
 * knowledge with a quiz, and inspect the raw source code of any module.
 */
import { ref, computed, watch } from 'vue';
import { useAudioEngine } from '@spectralsuite/core';
import {
  sections,
  quizBank,
  importDictionary,
  tutorials
} from './atlasData';
import AtlasQuiz from './components/AtlasQuiz.vue';
import AtlasModuleExplorer from './components/AtlasModuleExplorer.vue';

const { isInitialized } = useAudioEngine();

const activeSection = ref( 'intro' );
const selectedModule = ref<string | null>( null );

// ============================================================
// FEATURE 1: LIVE STATS
// ============================================================
const allVueFileGlob = import.meta.glob( '../**/*.vue' );
const rawModules = import.meta.glob( '../**/*.vue', { query: '?raw', import: 'default' } );
const allTsFileGlob = import.meta.glob( '../**/*.ts' );

const moduleList = computed( () => {
  return Object.keys( allVueFileGlob )
    .map( path => {
      const parts = path.split( '/' );
      return parts[parts.length - 2];
    } )
    .filter( ( name, index, self ) => name && name !== 'atlas' && self.indexOf( name ) === index );
} );

const moduleCount = computed( () => moduleList.value.length );
const vueFileCount = computed( () => Object.keys( allVueFileGlob ).length );
const composableCount = computed( () =>
  Object.keys( allTsFileGlob ).filter( p => {
    const filename = p.split( '/' ).pop() ?? '';
    return filename.startsWith( 'use' );
  } ).length
);

// ============================================================
// FEATURE 2: CONCEPT SEARCH BAR
// ============================================================
const searchQuery = ref( '' );

const searchResults = computed( () => {
  const q = searchQuery.value.toLowerCase().trim();
  if ( !q || q.length < 2 ) return [];

  const results: { label: string; section: string; match: string; type: string }[] = [];

  for ( const [key, why] of Object.entries( importDictionary ) ) {
    if ( key.toLowerCase().includes( q ) || why.toLowerCase().includes( q ) ) {
      results.push( { label: key, section: 'intro', match: why, type: 'concept' } );
    }
  }

  for ( const [id, tut] of Object.entries( tutorials ) ) {
    if ( tut.title.toLowerCase().includes( q ) || tut.content.toLowerCase().includes( q ) ) {
      results.push( { label: tut.title, section: id, match: tut.content.slice( 0, 90 ) + '…', type: 'tutorial' } );
    }
  }

  return results;
} );

const navigateToResult = ( section: string ) => {
  activeSection.value = section;
  selectedModule.value = null;
  searchQuery.value = '';
};

// ============================================================
// FEATURE 3: MODULE DEPENDENCY QUIZ STATE
// ============================================================
const quizIndex = ref( 0 );
const selectedAnswer = ref<number | null>( null );
const score = ref( 0 );

const quizComplete = computed( () => quizIndex.value >= quizBank.length );
const currentQuestion = computed( () => quizBank[quizIndex.value] ?? null );

const submitAnswer = ( index: number ) => {
  if ( selectedAnswer.value !== null ) return;
  selectedAnswer.value = index;
  if ( currentQuestion.value && index === currentQuestion.value.correct ) {
    score.value++;
  }
};

const nextQuestion = () => {
  selectedAnswer.value = null;
  quizIndex.value++;
};

const resetQuiz = () => {
  quizIndex.value = 0;
  selectedAnswer.value = null;
  score.value = 0;
};

// ============================================================
// MODULE EXPLORER
// ============================================================
const currentSource = ref<string | null>( null );
const analyzedImports = ref<{ name: string; why: string }[]>( [] );

const sourceLines = computed( () => {
  if ( !currentSource.value ) return [];
  return currentSource.value.split( '\n' );
} );

const analyzeModule = async ( name: string ) => {
  const path = Object.keys( rawModules ).find( p => p.includes( `/${name}/` ) );
  if ( !path ) return;

  const loader = rawModules[path];
  if ( loader ) {
    const raw = await ( loader() as Promise<string> );
    currentSource.value = raw;

    const importRegex = /import\s+{([^}]+)}\s+from\s+['"]([^'"]+)['"]/g;
    const matches = Array.from( raw.matchAll( importRegex ) );

    const uniqueImports = new Set<string>();
    matches.forEach( match => {
      const names = match[1]!.split( ',' ).map( n => n.trim().split( ' as ' )[0]!.trim() );
      names.forEach( n => uniqueImports.add( n ) );
    } );

    analyzedImports.value = Array.from( uniqueImports )
      .map( impName => ( {
        name: impName,
        why: importDictionary[impName] || 'A utility used by this module for its specific logic.'
      } ) )
      .sort( ( a, _b ) => a.why.includes( 'utility' ) ? 1 : -1 );
  }
};

watch( selectedModule, ( val ) => {
  if ( val ) analyzeModule( val );
} );
</script>

<template>
  <div class="atlas-module h-full flex flex-col bg-spectral-950 text-slate-200">

    <!-- HEADER -->
    <header class="p-8 border-b border-white/5 bg-black/20 flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-black tracking-tighter text-white uppercase italic">Project Atlas</h1>
        <p class="text-[10px] uppercase tracking-[0.4em] text-indigo-400 font-bold mt-1">Source Code Explorer & Technical Manual</p>
      </div>

      <div class="flex items-center gap-4">
        <div class="px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center gap-2">
          <div :class="['w-2 h-2 rounded-full animate-pulse', isInitialized ? 'bg-emerald-400' : 'bg-slate-500']"></div>
          <span class="text-[9px] font-black uppercase tracking-widest">{{ isInitialized ? 'Engine Live' : 'Engine Idle' }}</span>
        </div>
      </div>
    </header>

    <div class="flex-1 flex overflow-hidden">

      <!-- SIDEBAR -->
      <nav class="w-64 border-r border-white/5 bg-black/10 flex flex-col p-4 space-y-2 overflow-y-auto">

        <!-- Search Bar -->
        <div class="relative mb-2">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search concepts..."
            class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-slate-300 placeholder-slate-600 outline-none focus:border-indigo-500/50 focus:bg-white/8 transition-all"
          />
          <span class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 text-[10px]">⌕</span>

          <div
            v-if="searchResults.length > 0"
            class="absolute top-full left-0 right-0 mt-1 z-10 bg-spectral-900 border border-indigo-500/20 rounded-xl overflow-hidden shadow-2xl shadow-black/50"
          >
            <button
              v-for="result in searchResults"
              :key="result.label + result.section"
              @click="navigateToResult(result.section)"
              class="w-full p-3 text-left hover:bg-white/5 transition-colors border-b border-white/5 last:border-0"
            >
              <div class="flex items-center gap-2 mb-1">
                <span
                  :class="[
                    'text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded',
                    result.type === 'concept'
                      ? 'bg-indigo-500/20 text-indigo-400'
                      : 'bg-amber-500/20 text-amber-400'
                  ]"
                >{{ result.type }}</span>
                <span class="text-[11px] font-bold text-slate-300">{{ result.label }}</span>
              </div>
              <p class="text-[9px] text-slate-500 leading-relaxed line-clamp-2">{{ result.match }}</p>
            </button>
          </div>
        </div>

        <!-- Section Navigation Buttons -->
        <button
          v-for="section in sections"
          :key="section.id"
          @click="activeSection = section.id; selectedModule = null"
          class="w-full p-3 rounded-xl flex items-center gap-4 transition-all text-left group"
          :class="activeSection === section.id ? 'bg-indigo-500/20 text-white shadow-[0_0_20px_rgba(99,102,241,0.1)]' : 'hover:bg-white/5 text-slate-400'"
        >
          <span class="w-8 h-8 flex items-center justify-center rounded-lg bg-black/20 font-black text-[10px] group-hover:scale-110 transition-transform">
            {{ section.icon }}
          </span>
          <span class="text-[11px] font-bold uppercase tracking-widest">{{ section.label }}</span>

          <span
            v-if="section.id === 'quiz' && quizComplete"
            class="ml-auto text-[9px] font-black px-2 py-0.5 rounded-full"
            :class="score >= 6 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'"
          >
            {{ score }}/{{ quizBank.length }}
          </span>
        </button>

        <!-- Module List -->
        <div class="mt-8 pt-6 border-t border-white/5">
          <span class="text-[8px] font-black uppercase tracking-[0.3em] text-slate-500 px-4">The Modules</span>
          <div class="mt-4 space-y-1">
            <button
              v-for="mod in moduleList"
              :key="mod"
              @click="activeSection = 'modules'; selectedModule = mod ?? null"
              class="w-full px-4 py-2 rounded-lg text-left text-[10px] font-bold uppercase tracking-wider transition-all"
              :class="selectedModule === mod ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'"
            >
              {{ mod }}
            </button>
          </div>
        </div>
      </nav>

      <!-- MAIN CONTENT AREA -->
      <main class="flex-1 overflow-y-auto p-12 bg-pattern custom-scrollbar">
        <transition name="fade" mode="out-in">
          <div :key="activeSection + (selectedModule || '')" class="max-w-3xl mx-auto">

            <!-- SECTION: INTRO -->
            <div v-if="activeSection === 'intro'" class="space-y-8">
              <div class="p-10 rounded-3xl bg-indigo-500/5 border border-indigo-500/10 relative overflow-hidden group">
                <div class="absolute -top-24 -right-24 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl transition-all group-hover:bg-indigo-500/20"></div>
                <h2 class="text-4xl font-black text-white tracking-tighter">Learn the Physics of Code.</h2>
                <p class="text-slate-400 mt-4 leading-relaxed text-lg">
                  Spectral Suite is more than just a music app—it's an education in modern architecture.
                  This "Project Atlas" module breaks down <strong>why</strong> we made certain technical decisions
                  and <strong>how</strong> the different parts talk to each other.
                </p>

                <div class="mt-8 flex gap-4 flex-wrap">
                  <div class="p-4 rounded-2xl bg-black/40 border border-white/5 flex flex-col gap-1">
                    <span class="text-white font-black text-xl leading-none count-up">{{ moduleCount }}</span>
                    <span class="text-[8px] uppercase tracking-widest text-slate-500">Modules</span>
                  </div>
                  <div class="p-4 rounded-2xl bg-black/40 border border-white/5 flex flex-col gap-1">
                    <span class="text-white font-black text-xl leading-none count-up">{{ composableCount }}</span>
                    <span class="text-[8px] uppercase tracking-widest text-slate-500">Composables</span>
                  </div>
                  <div class="p-4 rounded-2xl bg-black/40 border border-indigo-500/20 flex flex-col gap-1">
                    <span class="text-indigo-400 font-black text-xl leading-none count-up">{{ vueFileCount }}</span>
                    <span class="text-[8px] uppercase tracking-widest text-slate-500">Vue Files</span>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  v-for="(explanation, key) in importDictionary"
                  :key="key"
                  class="p-5 rounded-2xl bg-white/5 border border-white/5 hover:border-indigo-500/30 transition-colors group"
                >
                  <h4 class="text-indigo-400 font-black text-[10px] uppercase tracking-widest">{{ key }}</h4>
                  <p class="text-slate-400 text-xs mt-2 leading-relaxed opacity-80 group-hover:opacity-100 transition-opacity">
                    {{ explanation }}
                  </p>
                </div>
              </div>
            </div>

            <!-- SECTION: TUTORIALS -->
            <div v-else-if="tutorials[activeSection]" class="space-y-8">
              <header>
                <h2 class="text-4xl font-black text-white tracking-tighter">{{ tutorials[activeSection]!.title }}</h2>
                <p class="text-indigo-400 font-bold uppercase text-[10px] tracking-widest mt-2">
                  {{ tutorials[activeSection]!.subtitle }}
                </p>
              </header>

              <div class="p-8 rounded-3xl bg-black/20 border border-white/5 text-slate-300 leading-relaxed">
                {{ tutorials[activeSection]!.content }}
              </div>

              <div class="space-y-4">
                <h3 class="text-xs font-black uppercase text-slate-500 tracking-[0.3em]">Code Concept</h3>
                <div
                  v-for="example in tutorials[activeSection]!.examples"
                  :key="example.label"
                  class="p-6 rounded-2xl bg-spectral-900 border border-indigo-500/20 space-y-4"
                >
                  <div class="flex items-center justify-between">
                    <span class="px-2 py-1 bg-indigo-500/20 rounded text-[9px] font-black text-indigo-300 uppercase italic">{{ example.label }}</span>
                    <div v-if="example.file" class="flex items-center gap-2">
                      <span class="text-[8px] font-mono text-slate-500 opacity-50">{{ example.file.split('/').pop() }}</span>
                      <span class="text-[8px] font-bold text-indigo-400 bg-indigo-400/10 px-1.5 py-0.5 rounded leading-none">L:{{ example.line }}</span>
                    </div>
                  </div>
                  <pre class="text-emerald-400 font-mono text-sm bg-black/40 p-4 rounded-xl overflow-x-auto border border-white/5"><code>{{ example.code }}</code></pre>
                  <p class="text-slate-400 text-xs italic">{{ example.explanation }}</p>
                </div>
              </div>
            </div>

            <!-- SECTION: QUIZ -->
            <AtlasQuiz
              v-else-if="activeSection === 'quiz'"
              :quiz-index="quizIndex"
              :selected-answer="selectedAnswer"
              :score="score"
              @submit="submitAnswer"
              @next="nextQuestion"
              @reset="resetQuiz"
            />

            <!-- SECTION: MODULE EXPLORER -->
            <AtlasModuleExplorer
              v-else-if="activeSection === 'modules' && selectedModule"
              :selected-module="selectedModule"
              :analyzed-imports="analyzedImports"
              :source-lines="sourceLines"
              :current-source="currentSource"
            />

            <!-- Modules landing -->
            <div v-else-if="activeSection === 'modules'" class="py-20 flex flex-col items-center justify-center opacity-30">
              <div class="w-12 h-12 rounded-full border-2 border-dashed border-slate-600 animate-spin mb-4"></div>
              <p class="text-[10px] font-black uppercase tracking-[0.5em]">Select a module from the sidebar</p>
            </div>

            <!-- Fallback spinner -->
            <div v-else class="py-20 flex flex-col items-center justify-center opacity-30">
              <div class="w-12 h-12 rounded-full border-2 border-dashed border-slate-600 animate-spin mb-4"></div>
              <p class="text-[10px] font-black uppercase tracking-[0.5em]">Compiling Manual…</p>
            </div>

          </div>
        </transition>
      </main>
    </div>
  </div>
</template>

<style scoped>
.bg-pattern {
  background-image: radial-gradient(circle at 2px 2px, rgba(255, 255, 255, 0.05) 1px, transparent 0);
  background-size: 40px 40px;
}

.fade-enter-active, .fade-leave-active {
  transition: all 0.3s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.1);
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 2px;
}

@keyframes countUp {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

.count-up {
  animation: countUp 0.6s ease-out both;
}
</style>
