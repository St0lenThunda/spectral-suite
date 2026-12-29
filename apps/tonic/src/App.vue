<script setup lang="ts">
import { ref, onMounted, computed, watch, defineAsyncComponent, h } from 'vue'
import { type Lesson } from './modules/academy/lessons';
import { ALL_TOOLS, DEFAULT_ENABLED_TOOLS } from './data/toolsRegistry';
import GlobalNav from './components/GlobalNav.vue';
import GlobalStatusBar from './components/GlobalStatusBar.vue';
import ToolManualOverlay from './components/ToolManualOverlay.vue';
import IntelligenceButton from './components/IntelligenceButton.vue';
import SettingsModal from './components/settings/SettingsModal.vue';
import ToastContainer from './components/ToastContainer.vue';
import { useAudioEngine, StorageService } from '@spectralsuite/core'
import { useDiagnosticToasts } from './composables/useDiagnosticToasts';
import { useNavLayout } from './composables/useNavLayout';
import { useActiveAudioSources } from './composables/useActiveAudioSources';
import { useAcademyStore } from './stores/useAcademyStore';

/**
 * LoadingSpinner — Rendered while any async module chunk is being fetched.
 * Defined as a render function so we don't need a separate .vue file.
 */
const LoadingSpinner = {
  render() {
    return h('div', {
      class: 'flex flex-col items-center justify-center py-32 space-y-6 w-full min-h-[50vh]'
    }, [
      h('div', { class: 'relative w-24 h-24' }, [
        h('div', { class: 'absolute inset-0 border-4 border-indigo-500/20 rounded-full' }),
        h('div', { class: 'absolute inset-0 border-4 border-indigo-400 rounded-full border-t-transparent animate-spin' })
      ]),
      h('p', {
        class: 'font-black tracking-[0.5em] text-[10px] uppercase text-indigo-400 animate-pulse'
      }, 'Initializing Module...')
    ])
  }
}

/** Wraps every module import with a shared loading spinner */
const asyncModule = (loader: () => Promise<any>) => defineAsyncComponent({
  loader,
  loadingComponent: LoadingSpinner,
  delay: 200
})

const AuraTuneModule = asyncModule(() => import('./modules/auratune/AuraTuneModule.vue'));
const ScaleSleuthModule = asyncModule(() => import('./modules/scalesleuth/ScaleSleuthModule.vue'));
const ChordCaptureModule = asyncModule(() => import('./modules/chordcapture/ChordCaptureModule.vue'));
const PocketEngineModule = asyncModule(() => import('./modules/pocketengine/PocketEngineModule.vue'));
const FrequencyFlowModule = asyncModule(() => import('./modules/frequencyflow/FrequencyFlowModule.vue'));
const TrackTracerModule = asyncModule(() => import('./modules/tracktracer/TrackTracerModule.vue'));
const HarmonicOrbitModule = asyncModule(() => import('./modules/harmonicorbit/HarmonicOrbitModule.vue'));
const TonnetzModule = asyncModule(() => import('./modules/tonnetz/TonnetzModule.vue'));
const ChordForgeModule = asyncModule(() => import('./modules/chordforge/ChordForgeModule.vue'));
const MelodyMirrorModule = asyncModule(() => import('./modules/melodymirror/MelodyMirrorModule.vue'));
const ResonanceLabModule = asyncModule(() => import('./modules/resonancelab/ResonanceLabModule.vue'));
const BendTrainerModule = asyncModule(() => import('./modules/bendtrainer/BendTrainerModule.vue'));
const AcademyModule = asyncModule(() => import('./modules/academy/AcademyModule.vue'));
const LessonRunner = asyncModule(() => import('./modules/academy/LessonRunner.vue'));
const AtlasModule = asyncModule(() => import('./modules/atlas/AtlasModule.vue'));

// Enable global diagnostic toast notifications
useDiagnosticToasts();

const { showNavs } = useNavLayout();

const currentModule = ref( 'dashboard' )
const activeLesson = ref<Lesson | null>( null )
const academyStore = useAcademyStore();
const { isInitialized, isOutputOnly, isLoopbackActive, activeConsumers, inputGain, setGain } = useAudioEngine()
const { activeSources, isToolProducingAudio } = useActiveAudioSources()
const currentTool = computed( () => ALL_TOOLS.find( t => t.id === currentModule.value ) || null )

// Modal State
const showSettingsModal = ref( false );
const settingsInitialTab = ref( 'platform' );
const openedTonnetzFromOrbit = ref( false );

const openSettings = ( tab: string = 'platform' ) => {
  settingsInitialTab.value = tab;
  showSettingsModal.value = true;
};

const enabledTools = ref<Record<string, boolean>>( { ...DEFAULT_ENABLED_TOOLS } )

// Persistence logic
onMounted( () => {
  const saved = StorageService.getJSON<Record<string, boolean>>( 'ENABLED_TOOLS' )
  if ( saved ) {
    enabledTools.value = { ...enabledTools.value, ...saved }
  }
} )

watch( enabledTools, ( val ) => {
  StorageService.setJSON( 'ENABLED_TOOLS', val )
}, { deep: true } )

const activeTools = computed( () => ALL_TOOLS.filter( t => enabledTools.value[t.id] ) )

const toggleTool = ( id: string ) => {
  enabledTools.value[id] = !enabledTools.value[id]

  if ( !enabledTools.value[id] && currentModule.value === id ) {
    currentModule.value = 'dashboard'
  }
}

const selectToolFromBar = ( toolId: string ) => {
  openedTonnetzFromOrbit.value = false;
  currentModule.value = toolId;
};
</script>

<template>
  <div class="min-h-dvh pb-[env(safe-area-inset-bottom)] bg-spectral-950 text-slate-200 font-inter selection:bg-indigo-500/30 selection:text-white">
    <!-- Immersive Background -->
    <div class="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      <div class="absolute top-[-10%] left-[-10%] w-[800px] h-[800px] bg-indigo-500/10 blur-[120px] rounded-full"></div>
      <div class="absolute bottom-[-5%] right-[-5%] w-[600px] h-[600px] bg-sky-500/10 blur-[100px] rounded-full"></div>
    </div>

    <GlobalNav
      :show-navs="showNavs"
      :current-module="currentModule"
      :current-tool="currentTool"
      :academy-enabled="!!enabledTools.academy"
      :active-consumers="activeConsumers"
      :is-initialized="isInitialized"
      :is-output-only="isOutputOnly"
      :is-loopback-active="isLoopbackActive"
      :active-sources="activeSources"
      @navigate="( id: string ) => currentModule = id"
      @open-settings="openSettings"
    />

    <!-- App Content Wrapper -->
    <main class="relative z-10 pt-18 pb-20 md:pt-24 md:pb-32 max-w-7xl mx-auto px-2 sm:px-6">

      <!-- DASHBOARD VIEW -->
      <div
        v-if=" currentModule === 'dashboard' "
        class="animate-in fade-in slide-in-from-bottom-4 duration-1000"
      >
        <header class="mb-12">
          <div class="flex items-baseline gap-4 mb-3">
            <h2 class="text-4xl font-black tracking-tighter text-white uppercase italic">Tonic</h2>
            <div class="h-px flex-1 bg-linear-to-r from-indigo-500/50 to-transparent"></div>
          </div>
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <p class="text-slate-400 text-sm max-w-xl leading-relaxed italic">
              In music theory, the <span class="text-indigo-400 font-bold">Tonic</span> is the "home" note—the
              foundation of resolution and stability.
              This dashboard is your harmonic center: the home base from which you explore the spectrum and return to
              find balance.
            </p>
            <p class="text-slate-500 font-mono text-[10px] uppercase tracking-widest whitespace-nowrap">
              Active Modules: {{ activeTools.length }}
            </p>
          </div>
        </header>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div
            v-for=" tool in activeTools "
            :key="tool.id"
            class="group relative p-8 rounded-[2.5rem] bg-white/5 border border-white/5 backdrop-blur-xl transition-all duration-500 hover:bg-white/8 hover:border-white/10 hover:-translate-y-2 cursor-pointer overflow-hidden"
            @click="openedTonnetzFromOrbit = false; currentModule = tool.id"
          >
            <!-- Decorative Glow -->
            <div
              class="absolute -top-24 -right-24 w-48 h-48 bg-linear-to-br opacity-10 blur-3xl group-hover:opacity-30 transition-opacity"
              :class="tool.color"
            ></div>

            <!-- Dashboard Intelligence Link -->
            <div class="absolute top-6 right-6 z-20">
              <IntelligenceButton
                :toolId="tool.id"
                colorClass="text-white/40 group-hover:text-white/90"
                bgClass="bg-white/5 group-hover:bg-white/10"
                borderClass="border-white/5 group-hover:border-white/20"
                @click.stop
              />
            </div>

            <div class="relative z-10">
              <div class="text-4xl mb-6 transform group-hover:scale-110 transition-transform duration-500">
                {{ tool.icon }}
              </div>
              <h3 class="text-2xl font-black text-white mb-3 tracking-tight">{{ tool.name }}</h3>
              <p
                class="text-sm text-slate-400 leading-relaxed mb-8 opacity-80 group-hover:opacity-100 transition-opacity">
                {{ tool.description }}
              </p>
              <div
                class="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-indigo-400 group-hover:gap-4 transition-all"
              >
                Launch Module <span>→</span>
              </div>
            </div>
          </div>

          <!-- Empty Slot / Add Tool -->
          <div
            class="flex flex-col items-center justify-center p-8 rounded-[2.5rem] border border-dashed border-white/10 opacity-40 hover:opacity-100 hover:bg-white/5 transition-all cursor-pointer group"
            @click="openSettings( 'platform' )"
          >
            <div
              class="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center text-xl mb-4 group-hover:rotate-90 transition-transform"
            >＋</div>
            <p class="text-[10px] items-center font-black uppercase tracking-widest">Configure Modules</p>
          </div>
        </div>
      </div>

      <!-- MODULE VIEWS -->
      <AuraTuneModule
        v-if=" currentModule === 'auratune' && enabledTools.auratune "
        @back="currentModule = 'dashboard'"
        @open-settings="openSettings( 'engine' )"
      />
      <ScaleSleuthModule
        v-else-if=" currentModule === 'scalesleuth' && enabledTools.scalesleuth "
        @back="currentModule = 'dashboard'"
        @open-settings="openSettings( 'engine' )"
      />
      <ChordCaptureModule
        v-else-if=" currentModule === 'chordcapture' && enabledTools.chordcapture "
        @back="currentModule = 'dashboard'"
        @open-settings="openSettings( 'engine' )"
      />
      <PocketEngineModule
        v-else-if=" currentModule === 'pocketengine' && enabledTools.pocketengine "
        @back="currentModule = 'dashboard'"
      />
      <FrequencyFlowModule
        v-else-if=" currentModule === 'frequencyflow' && enabledTools.frequencyflow "
        @back="currentModule = 'dashboard'"
      />
      <TrackTracerModule
        v-else-if=" currentModule === 'tracktracer' && enabledTools.tracktracer "
        @back="currentModule = 'dashboard'"
      />
      <HarmonicOrbitModule
        v-else-if=" currentModule === 'harmonicorbit' && enabledTools.harmonicorbit "
        @back="currentModule = 'dashboard'"
        @navigate-tonnetz="openedTonnetzFromOrbit = true; currentModule = 'tonnetz'"
      />
      <TonnetzModule
        v-else-if=" currentModule === 'tonnetz' && enabledTools.tonnetz "
        :from-orbit="openedTonnetzFromOrbit"
        @back="openedTonnetzFromOrbit = false; currentModule = 'dashboard'"
        @back-to-orbit="openedTonnetzFromOrbit = false; currentModule = 'harmonicorbit'"
      />
      <ChordForgeModule
        v-else-if=" currentModule === 'chordforge' && enabledTools.chordforge "
        @back="currentModule = 'dashboard'"
      />
      <MelodyMirrorModule
        v-else-if=" currentModule === 'melodymirror' && enabledTools.melodymirror "
        @back="currentModule = 'dashboard'"
      />
      <ResonanceLabModule
        v-else-if=" currentModule === 'resonancelab' && enabledTools.resonancelab "
        @back="currentModule = 'dashboard'"
      />
      <BendTrainerModule
        v-else-if=" currentModule === 'bendtrainer' && enabledTools.bendtrainer "
        @back="currentModule = 'dashboard'"
      />
      <AcademyModule
        v-else-if=" currentModule === 'academy' "
        @start-lesson="( l: Lesson ) => activeLesson = l"
        @back="currentModule = 'dashboard'"
      />
      <AtlasModule v-else-if="currentModule === 'atlas' && enabledTools.atlas" @back="currentModule = 'dashboard'" />

      <div
        v-if=" currentModule !== 'dashboard' && currentModule !== 'academy' && !enabledTools[currentModule] "
        class="flex flex-col items-center justify-center py-20 animate-pulse"
      >
        <div class="w-20 h-20 border-4 border-dashed border-slate-700 rounded-3xl mb-6"></div>
        <p class="font-mono text-[10px] uppercase tracking-[0.5em] text-slate-600">Module Load Failure or Disabled</p>
        <button
          @click="currentModule = 'dashboard'"
          class="mt-8 text-indigo-400 font-bold uppercase tracking-widest text-[9px] hover:text-white transition-colors"
        >Return to Base</button>
      </div>

      <ToolManualOverlay />

      <!-- Global Settings Modal -->
      <SettingsModal
        :show="showSettingsModal"
        :initial-tab="settingsInitialTab"
        :tools="ALL_TOOLS"
        :enabled-state="enabledTools"
        :enabled-callback="toggleTool"
        @close="showSettingsModal = false"
      />

      <!-- Global Toast Notifications -->
      <ToastContainer />
    </main>

    <!-- ACADEMY OVERLAY (Persistent Lesson Runner) -->
    <transition
      enter-active-class="transform transition duration-500 ease-out"
      enter-from-class="-translate-x-full opacity-0"
      enter-to-class="translate-x-0 opacity-100"
      leave-active-class="transform transition duration-300 ease-in"
      leave-from-class="translate-x-0 opacity-100"
      leave-to-class="-translate-x-full opacity-0"
    >
      <div
        v-if=" activeLesson "
        class="fixed inset-0 pointer-events-none z-60"
      >
        <LessonRunner
          :lesson="activeLesson"
          :current-module="currentModule"
          @complete="academyStore.completeLesson(activeLesson.id); activeLesson = null; currentModule = 'academy'"
          @quit="activeLesson = null; currentModule = 'academy'"
          @tool-change="( toolId: string ) => currentModule = toolId"
        />
      </div>
    </transition>

    <GlobalStatusBar
      :show-navs="showNavs"
      :current-module="currentModule"
      :current-tool="currentTool"
      :active-tools="activeTools"
      :active-consumers="activeConsumers"
      :is-initialized="isInitialized"
      :input-gain="inputGain"
      :active-sources="activeSources"
      :is-tool-producing-audio="isToolProducingAudio"
      @navigate="( id: string ) => currentModule = id"
      @select-tool="selectToolFromBar"
      @update:input-gain="setGain"
    />
  </div>
</template>

<style>
@import "tailwindcss";

:root {
  color-scheme: dark;
}

body {
  margin: 0;
  background-color: var(--color-spectral-950);
  font-family: 'Inter', sans-serif;
}

.font-inter {
  font-family: 'Inter', sans-serif;
}

.no-scrollbar::-webkit-scrollbar {
  display: none;
}

.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

@font-face {
  font-family: 'Outfit';
  src: url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;900&display=swap');
}
</style>
