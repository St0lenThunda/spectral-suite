<script setup lang="ts">
import { ref, onDeactivated } from 'vue';
import { TrackAnalyzer, type AnalysisResult, useAudioEngine } from '@spectralsuite/core';
import IntelligenceButton from '../../components/IntelligenceButton.vue';
import LocalSettingsDrawer from '../../components/settings/LocalSettingsDrawer.vue';
import SettingsTrigger from '../../components/settings/SettingsTrigger.vue';
import TrackInputPanel from './components/TrackInputPanel.vue';
import TrackAnalysisResults from './components/TrackAnalysisResults.vue';

const { activate, deactivate, getContext } = useAudioEngine();

// Ensure audio engine is awake for playback/recording
activate();

const urlInput = ref( "" );
const isAnalyzing = ref( false );
const result = ref<AnalysisResult | null>( null );
const error = ref<string | null>( null );
const showSpecimens = ref( false );
const isSettingsOpen = ref( false );

const categories = [
  { id: 'general', label: 'General', description: 'Module visibility and behavior' }
];

const videoMetadata = ref<{ title: string, thumbnail: string, duration: number, uploader: string } | null>( null );
const downloadProgress = ref( 0 );
const downloadTotal = ref( 0 );

const analyzeFile = async ( file: File ) => {
  isAnalyzing.value = true;
  error.value = null;
  result.value = null;

  try {
    if ( !useAudioEngine().isInitialized.value ) {
      await useAudioEngine().init();
    }
    result.value = await TrackAnalyzer.analyze( file );
  } catch ( err: any ) {
    error.value = "Forensic analysis failed: " + err.message;
  } finally {
    isAnalyzing.value = false;
  }
};

const analyzeUrl = async () => {
  if ( !urlInput.value ) return;

  isAnalyzing.value = true;
  error.value = null;
  result.value = null;
  videoMetadata.value = null;
  downloadProgress.value = 0;
  downloadTotal.value = 0;

  try {
    const targetUrl = urlInput.value;

    if ( !useAudioEngine().isInitialized.value ) {
      await useAudioEngine().init();
    }

    if ( targetUrl.includes( 'youtube.com' ) || targetUrl.includes( 'youtu.be' ) ) {
      let proxyBase = import.meta.env.VITE_FORENSIC_PROXY_URL || "http://127.0.0.1:8081";
      if ( !proxyBase.startsWith( 'http' ) ) {
        proxyBase = `https://${proxyBase}`;
      }

      try {
        const infoUrl = `${proxyBase}/info?url=${encodeURIComponent( targetUrl )}`;
        const infoResp = await fetch( infoUrl, { mode: 'cors' } );
        if ( infoResp.ok ) {
          videoMetadata.value = await infoResp.json();
        }
      } catch ( e ) {
        console.warn( "Metadata fetch failed, proceeding to download anyway", e );
      }

      const resolveUrl = `${proxyBase}/resolve?url=${encodeURIComponent( targetUrl )}`;
      console.log( 'Forensic Proxy Request:', resolveUrl );

      try {
        const resp = await fetch( resolveUrl, {
          mode: 'cors',
          credentials: 'omit',
          cache: 'no-store'
        } );

        if ( !resp.ok ) {
          const txt = await resp.text();
          throw new Error( `Proxy resolution failed (${resp.status}): ${txt}` );
        }

        const reader = resp.body?.getReader();
        const contentLength = +( resp.headers.get( 'Content-Length' ) || '0' );
        downloadTotal.value = contentLength;

        if ( !reader ) {
          const blob = await resp.blob();
          downloadProgress.value = blob.size;
          const proxyFile = new File( [blob], "youtube_stream.mp3", { type: "audio/mpeg" } );
          result.value = await TrackAnalyzer.analyze( proxyFile );
          return;
        }

        const chunks: Uint8Array[] = [];
        let receivedLength = 0;

        while ( true ) {
          const { done, value } = await reader.read();
          if ( done ) break;
          chunks.push( value );
          receivedLength += value.length;
          downloadProgress.value = receivedLength;
        }

        const blob = new Blob( chunks as BlobPart[], { type: "audio/mpeg" } );
        const proxyFile = new File( [blob], "youtube_stream.mp3", { type: "audio/mpeg" } );
        result.value = await TrackAnalyzer.analyze( proxyFile );
      } catch ( e: any ) {
        console.error( "Forensic Proxy Fetch Error:", e );
        throw new Error( "Forensic Proxy Error: " + e.message );
      }
    } else {
      result.value = await TrackAnalyzer.analyzeUrl( targetUrl );
    }
  } catch ( err: any ) {
    error.value = "URL analysis failed: " + err.message;
  } finally {
    isAnalyzing.value = false;
  }
};

const loadSpecimen = ( url: string ) => {
  stopPlayback( true );
  result.value = null;
  urlInput.value = url;
  analyzeUrl();
};

const isPlaying = ref( false );
const currentTime = ref( 0 );
let playbackSource: AudioBufferSourceNode | null = null;
let playStartTime = 0;
let offsetTime = 0;
let progressInterval: number | null = null;

const togglePlayback = () => {
  if ( !result.value || !result.value.buffer ) return;
  if ( isPlaying.value ) {
    stopPlayback();
  } else {
    startPlayback();
  }
};

const startPlayback = ( offset = offsetTime ) => {
  if ( !result.value || !result.value.buffer ) return;

  const ctx = getContext();
  if ( !ctx ) return;
  if ( ctx.state === 'suspended' ) ctx.resume();

  playbackSource = ctx.createBufferSource();
  playbackSource.buffer = result.value.buffer;
  playbackSource.connect( ctx.destination );

  playStartTime = ctx.currentTime;
  offsetTime = offset;

  playbackSource.start( 0, offset );
  isPlaying.value = true;

  playbackSource.onended = () => {
    if ( isPlaying.value && currentTime.value >= ( result.value?.duration || 0 ) ) {
      stopPlayback( true );
    }
  };

  progressInterval = requestAnimationFrame( updateProgress );
};

const stopPlayback = ( reset = false ) => {
  if ( playbackSource ) {
    try {
      playbackSource.stop();
    } catch ( e ) { }
    playbackSource.disconnect();
    playbackSource = null;
  }

  if ( progressInterval ) {
    cancelAnimationFrame( progressInterval );
    progressInterval = null;
  }

  if ( reset ) {
    offsetTime = 0;
    currentTime.value = 0;
  } else {
    offsetTime = currentTime.value;
  }

  isPlaying.value = false;
};

const updateProgress = () => {
  if ( !isPlaying.value || !result.value ) return;
  const ctx = getContext();
  if ( !ctx ) return;
  currentTime.value = offsetTime + ( ctx.currentTime - playStartTime );

  if ( currentTime.value < result.value.duration ) {
    progressInterval = requestAnimationFrame( updateProgress );
  }
};

const seekToTime = ( seekTime: number ) => {
  if ( !result.value ) return;
  const wasPlaying = isPlaying.value;
  stopPlayback();
  offsetTime = seekTime;
  currentTime.value = seekTime;

  if ( wasPlaying ) {
    startPlayback( seekTime );
  }
};

const resetFindings = () => {
  stopPlayback( true );
  result.value = null;
};

onDeactivated( () => {
  deactivate();
  stopPlayback( true );
} );

const emit = defineEmits( ['back'] );
</script>

<template>
  <div class="space-y-8 max-w-5xl mx-auto">
    <header class="flex justify-between items-end">
      <div>
        <button
          @click="emit( 'back' )"
          class="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-white transition-colors mb-4 flex items-center gap-2"
        >
          <span>←</span> Back to Tonic
        </button>
        <h2 class="text-4xl font-black text-white italic tracking-tighter uppercase">Track<span
            class="text-blue-500">Tracer</span> <span class="text-indigo-400 text-lg">Pro</span></h2>
        <p class="text-slate-500 text-xs font-mono uppercase tracking-widest mt-1">Song Deconstruction & Forensic Lab
        </p>
      </div>
      <div class="flex items-center gap-3">
        <IntelligenceButton
          toolId="tracktracer"
          label="Learn & How-To"
          colorClass="text-cyan-400"
          bgClass="bg-cyan-500/10"
          borderClass="border-cyan-500/20"
        />

        <SettingsTrigger @click="isSettingsOpen = true" />

        <div
          v-if=" result "
          class="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest"
        >
          Scan Complete
        </div>
      </div>
    </header>

    <!-- Settings Drawer -->
    <LocalSettingsDrawer
      :is-open="isSettingsOpen"
      :categories="categories"
      @close="isSettingsOpen = false"
    >
      <template #general>
        <div class="space-y-6">
          <div class="space-y-2">
            <h4 class="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Visibility</h4>
            <button
              @click="showSpecimens = !showSpecimens"
              class="w-full flex flex-col items-start p-4 rounded-xl border transition-all text-left group"
              :class="showSpecimens ? 'bg-sky-500/10 border-sky-500/50' : 'bg-slate-900/50 border-white/5 hover:bg-slate-800'"
            >
              <div class="flex items-center justify-between w-full mb-2">
                <span
                  class="text-xs font-black uppercase tracking-widest transition-colors"
                  :class="showSpecimens ? 'text-sky-400' : 'text-slate-500 group-hover:text-slate-400'"
                >Specimen Gallery</span>
                <div
                  class="w-8 h-4 rounded-full relative transition-colors"
                  :class="showSpecimens ? 'bg-sky-500' : 'bg-slate-700'"
                >
                  <div
                    class="absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform"
                    :class="showSpecimens ? 'translate-x-4' : 'translate-x-0'"
                  ></div>
                </div>
              </div>
              <p class="text-[11px] text-slate-500 leading-relaxed group-hover:text-slate-400 transition-colors">
                Show pre-loaded audio files for testing and algorithm verification.
              </p>
            </button>
          </div>

          <div class="space-y-4 pt-6 border-t border-white/5">
            <h4 class="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Forensic Remote</h4>

            <div class="opacity-50 cursor-not-allowed">
              <div
                class="w-full flex flex-col items-start p-4 rounded-xl border bg-slate-900/50 border-white/5 text-left"
              >
                <div class="flex items-center justify-between w-full mb-2">
                  <span class="text-xs font-black uppercase tracking-widest text-slate-500">Remote URL Analysis</span>
                  <div class="w-8 h-4 rounded-full relative bg-slate-800">
                    <div class="absolute top-0.5 left-0.5 w-3 h-3 bg-slate-600 rounded-full"></div>
                  </div>
                </div>
                <p class="text-[11px] text-slate-600 leading-relaxed">
                  Analyze audio from YouTube or external URLs. (Currently Disabled)
                </p>
              </div>
            </div>

            <div
              class="p-6 rounded-2xl bg-amber-500/5 border border-amber-500/10 text-[11px] text-amber-500/80 italic leading-relaxed flex gap-3"
            >
              <span class="text-lg leading-none">⚠️</span>
              <p>Remote analysis is currently undergoing maintenance to improve bot detection resilience. Use local file
                uploads for the most reliable results.</p>
            </div>
          </div>
        </div>
      </template>
    </LocalSettingsDrawer>

    <!-- Lab Interface -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <TrackInputPanel
        v-if=" !result "
        :is-analyzing="isAnalyzing"
        :show-specimens="showSpecimens"
        :video-metadata="videoMetadata"
        :download-progress="downloadProgress"
        :download-total="downloadTotal"
        @file-selected="analyzeFile"
        @load-specimen="loadSpecimen"
        @error="( msg: string ) => error = msg"
      />

      <TrackAnalysisResults
        v-else
        :result="result"
        :is-playing="isPlaying"
        :current-time="currentTime"
        @toggle-playback="togglePlayback"
        @seek="seekToTime"
        @reset="resetFindings"
      />
    </div>
  </div>
</template>
