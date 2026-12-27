<script setup lang="ts">
import { ref, onMounted, onUnmounted, onActivated, onDeactivated, watch, nextTick } from 'vue';
import { useAudioEngine, INSTRUMENT_RANGES, generateEqSuggestions, getNoteFromFreq, type EQSuggestion } from '@spectralsuite/core';
import IntelligenceButton from '../../components/IntelligenceButton.vue';
import SettingsToggle from '../../components/settings/SettingsToggle.vue';
import ForensicControls from './components/ForensicControls.vue';
import EqSuggestionsPanel from './components/EqSuggestionsPanel.vue';
import FrequencyFlowSettings from './components/FrequencyFlowSettings.vue';
import SpectrogramWorker from '../../../../../packages/core/src/visualizers/spectrogram.worker.ts?worker';

const { init, isInitialized, getAnalyser, activate, deactivate } = useAudioEngine();

const isSettingsOpen = ref( false );
const oscCanvas = ref<HTMLCanvasElement | null>( null );
const specCanvas = ref<HTMLCanvasElement | null>( null );
const magCanvas = ref<HTMLCanvasElement | null>( null );

// Zero-Copy Web Worker State
let worker: Worker | null = null;

const hasSAB = typeof SharedArrayBuffer !== 'undefined';
const sabFreq = hasSAB ? new SharedArrayBuffer( 8192 ) : new ArrayBuffer( 8192 );
const sabTime = hasSAB ? new SharedArrayBuffer( 8192 * 4 ) : new ArrayBuffer( 8192 * 4 );
const freqView = new Uint8Array( sabFreq );
const timeView = new Float32Array( sabTime );

// Local buffers for Web Audio API (which explicitly rejects SharedArrayBuffers)
const localFreqView = new Uint8Array( 8192 );
const localTimeView = new Float32Array( 8192 );

let animId: number | null = null;

const fftSize = ref( 2048 );
const smoothing = ref( 0.85 );
const isFrozen = ref( false );
const scaleMode = ref<'linear' | 'log'>( 'log' );
const dominantFreq = ref( 0 );
const dominantNote = ref( "-" );

// 3D Controls
const hueShift = ref( 200 );
const verticalScale = ref( 1.5 );
const perspective = ref( 0.8 );

// Focus State for Layout Reflow
const activeFocus = ref<'magnitude' | 'waveform' | 'topology'>( 'topology' );

const debugFps = ref( 0 );
const debugInfo = ref( '' );

const resizeCanvases = () => {
  [
    { ref: magCanvas, id: 'mag' },
    { ref: oscCanvas, id: 'osc' },
    { ref: specCanvas, id: 'spec' }
  ].forEach( canvasData => {
    const canvas = canvasData.ref.value;
    if ( !canvas ) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max( 100, Math.floor( rect.width * dpr ) );
    const h = Math.max( 100, Math.floor( rect.height * dpr ) );

    if ( worker ) {
      worker.postMessage( {
        type: 'RESIZE',
        target: canvasData.id,
        width: w,
        height: h
      } );
    }
  } );
};

let observer: ResizeObserver | null = null;

watch( activeFocus, async () => {
  await nextTick();
  resizeCanvases();
} );

// Pro Features
const showInstrumentLabels = ref( true );
const showHarmonics = ref( false );

watch( [isFrozen, verticalScale, perspective, hueShift, scaleMode, showInstrumentLabels, showHarmonics, dominantFreq, fftSize], () => {
  if ( worker ) {
    worker.postMessage( {
      type: 'UPDATE_CONFIG',
      isFrozen: isFrozen.value,
      verticalScale: verticalScale.value,
      perspective: perspective.value,
      hueShift: hueShift.value,
      scaleMode: scaleMode.value,
      showInstrumentLabels: showInstrumentLabels.value,
      showHarmonics: showHarmonics.value,
      fundamentalFreq: dominantFreq.value,
      instrumentRanges: INSTRUMENT_RANGES,
      nyquist: getAnalyser()?.context.sampleRate ? getAnalyser()!.context.sampleRate / 2 : 22050,
      fftSize: fftSize.value,
      binCount: fftSize.value / 2
    } );
  }
}, { deep: true } );

const eqSuggestions = ref<EQSuggestion[]>( [] );

const emit = defineEmits( ['back'] );

const tick = () => {
  if ( isFrozen.value || !isInitialized.value ) {
    animId = requestAnimationFrame( tick );
    return;
  }

  const analyser = getAnalyser();
  if ( analyser ) {
    debugFps.value++;

    analyser.getFloatTimeDomainData( localTimeView as any );
    analyser.getByteFrequencyData( localFreqView as any );

    if ( hasSAB ) {
      freqView.set( localFreqView );
      timeView.set( localTimeView );
    } else if ( worker ) {
      worker.postMessage( {
        type: 'SYNC_BUFFERS',
        freqArray: localFreqView.slice( 0 ),
        timeArray: localTimeView.slice( 0 )
      } );
    }

    if ( debugFps.value % 30 === 0 ) {
      debugInfo.value = `SAB:${hasSAB} | Wrk:${!!worker} | W[${magCanvas.value?.width}x${magCanvas.value?.height}] | BinCount: ${analyser.frequencyBinCount} | Tick: ${debugFps.value}`;
    }

    if ( Math.random() > 0.95 ) {
      const bufferLength = analyser.frequencyBinCount;
      let maxVal = -1;
      let maxIndex = -1;

      for ( let i = 0; i < bufferLength; i++ ) {
        const val = localFreqView[i] ?? 0;
        if ( val > maxVal ) {
          maxVal = val;
          maxIndex = i;
        }
      }

      if ( maxVal > 100 ) {
        const nyquist = analyser.context.sampleRate / 2;
        const freq = maxIndex * ( nyquist / bufferLength );
        dominantFreq.value = Math.round( freq );
        dominantNote.value = getNoteFromFreq( freq );
        eqSuggestions.value = generateEqSuggestions( localFreqView.subarray( 0, bufferLength ), nyquist );
      }
    }
  }

  animId = requestAnimationFrame( tick );
};

const updateEngine = () => {
  const analyser = getAnalyser();
  if ( analyser ) {
    analyser.fftSize = fftSize.value;
    analyser.smoothingTimeConstant = smoothing.value;
  }
};

const toggleFreeze = () => {
  isFrozen.value = !isFrozen.value;
};

const exportSpectrum = ( format: 'png' | 'json' ) => {
  if ( !magCanvas.value ) return;

  if ( format === 'png' ) {
    alert( "PNG Export is disabled in Pro mode due to OffscreenCanvas hardware acceleration. Please use your OS screen capture utility instead." );
    return;
  } else {
    const analyser = getAnalyser();
    if ( analyser ) {
      analyser.getByteFrequencyData( freqView as any );
      const json = JSON.stringify( Array.from( ( freqView as any ).slice( 0, analyser.frequencyBinCount ) ) );
      const blob = new Blob( [json], { type: 'application/json' } );
      const url = URL.createObjectURL( blob );

      const link = document.createElement( 'a' );
      link.download = `spectral-data-${Date.now()}.json`;
      link.href = url;
      link.click();
    }
  }
};

const setupVis = () => {
  const analyser = getAnalyser();
  if ( !analyser ) return;

  if ( !worker ) {
    worker = new SpectrogramWorker();
  }

  if ( oscCanvas.value && !oscCanvas.value.dataset.transferred ) {
    const offOsc = oscCanvas.value.transferControlToOffscreen();
    oscCanvas.value.dataset.transferred = 'true';
    const offSpec = specCanvas.value!.transferControlToOffscreen();
    specCanvas.value!.dataset.transferred = 'true';
    const offMag = magCanvas.value!.transferControlToOffscreen();
    magCanvas.value!.dataset.transferred = 'true';

    worker.postMessage( {
      type: 'INIT',
      oscCanvas: offOsc,
      specCanvas: offSpec,
      magCanvas: offMag,
      sabFreq,
      sabTime,
      nyquist: analyser.context.sampleRate / 2
    }, [offOsc, offSpec, offMag] );

    if ( !observer ) {
      observer = new ResizeObserver( () => {
        resizeCanvases();
      } );
      [oscCanvas.value, specCanvas.value, magCanvas.value].forEach( c => {
        if ( c ) observer!.observe( c );
      } );
    }
  }

  setTimeout( resizeCanvases, 50 );
};

watch( isInitialized, async ( val ) => {
  if ( val ) {
    activate();
    await nextTick();
    setupVis();
  }
} );

const startLoop = () => {
  activate();
  if ( isInitialized.value ) setupVis();
  if ( !animId ) tick();
};

const stopLoop = () => {
  if ( animId ) cancelAnimationFrame( animId );
  animId = null;
  deactivate();
  if ( observer ) {
    observer.disconnect();
    observer = null;
  }
};

onMounted( startLoop );
onActivated( startLoop );

onUnmounted( stopLoop );
onDeactivated( stopLoop );
</script>

<template>
  <div class="space-y-6">
    <header class="flex justify-between items-end mb-4">
      <div>
        <button
          @click="emit( 'back' )"
          class="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 hover:text-white transition-colors mb-4 flex items-center gap-2"
        >
          <span>←</span> Back to Tonic
        </button>
        <h2 class="text-3xl font-black text-white italic uppercase tracking-tighter">Frequency <span
            class="text-sky-400"
          >Flow</span> <span
            class="text-indigo-400 text-lg"
          >Pro</span></h2>
        <p class="text-slate-500 text-[10px] font-mono uppercase tracking-[0.2em] mt-1">Real-time spectral analysis and
          waveform diagnostics.</p>
      </div>

      <div class="flex items-center gap-4">
        <SettingsToggle
          :is-open="isSettingsOpen"
          @click="isSettingsOpen = !isSettingsOpen"
        />
        <IntelligenceButton
          toolId="frequencyflow"
          label="Learn & How-To"
          colorClass="text-sky-400"
          bgClass="bg-sky-500/10"
          borderClass="border-sky-500/20"
        />
      </div>
    </header>

    <FrequencyFlowSettings
      :is-open="isSettingsOpen"
      :is-initialized="isInitialized"
      v-model:vertical-scale="verticalScale"
      v-model:perspective="perspective"
      v-model:hue-shift="hueShift"
      @close="isSettingsOpen = false"
      @export="exportSpectrum"
    />

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 auto-rows-max">
      <!-- Interactive Spectrum Analyzer (Magnitude) -->
      <div
        :class="activeFocus === 'magnitude' 
          ? 'lg:col-span-3 h-[36rem] order-1' 
          : 'lg:col-span-1 h-72 order-2'"
        class="bg-slate-800/40 rounded-[2.5rem] p-8 border border-white/5 backdrop-blur-xl relative transition-all duration-500 ease-out overflow-hidden"
      >
        <div class="flex justify-between items-center mb-6">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.3em] text-slate-500">Spectral Magnitude</span>
            <p class="text-[8px] text-slate-600 font-mono uppercase mt-1">Magnitude vs Frequency Analysis</p>
          </div>
          <div class="flex gap-1 bg-white/5 p-1 rounded-lg border border-white/5 shrink-0">
            <button
              v-if="activeFocus !== 'magnitude'"
              @click="activeFocus = 'magnitude'"
              class="px-3 py-1 bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/40 text-[10px] font-black uppercase tracking-widest rounded-md transition-all flex items-center gap-2"
              title="Maximize Magnitude Spectrum"
            >
              <span>⛶</span> Full
            </button>
            <button
              @click="scaleMode = 'log'"
              :class="scaleMode === 'log' ? 'bg-sky-500/20 text-sky-400' : 'text-slate-500 hover:text-slate-300'"
              class="px-3 py-1 text-[8px] font-black uppercase tracking-widest rounded-md transition-all"
            >Log</button>
            <button
              @click="scaleMode = 'linear'"
              :class="scaleMode === 'linear' ? 'bg-sky-500/20 text-sky-400' : 'text-slate-500 hover:text-slate-300'"
              class="px-3 py-1 text-[8px] font-black uppercase tracking-widest rounded-md transition-all"
            >Lin</button>
          </div>
          <!-- Pro Toggles -->
          <div class="flex gap-1 bg-white/5 p-1 rounded-lg border border-white/5 ml-2">
            <button
              @click="showInstrumentLabels = !showInstrumentLabels"
              :class="showInstrumentLabels ? 'bg-purple-500/20 text-purple-400' : 'text-slate-500 hover:text-slate-300'"
              class="px-3 py-1 text-[8px] font-black uppercase tracking-widest rounded-md transition-all"
              title="Show Instrument Frequency Ranges"
            >🎸 Ranges</button>
            <button
              @click="showHarmonics = !showHarmonics"
              :class="showHarmonics ? 'bg-amber-500/20 text-amber-400' : 'text-slate-500 hover:text-slate-300'"
              class="px-3 py-1 text-[8px] font-black uppercase tracking-widest rounded-md transition-all"
              title="Show Harmonic Series of Detected Note"
            >🎵 Harmonics</button>
          </div>
        </div>

        <div class="relative flex-1" :class="activeFocus === 'magnitude' ? 'h-[28rem]' : 'h-40'">
          <canvas
            ref="magCanvas"
            class="w-full h-full"
          ></canvas>

          <div
            class="absolute -bottom-8 left-0 w-full flex justify-between px-2 text-[8px] font-mono text-slate-600 uppercase tracking-widest"
          >
            <span>20Hz</span>
            <span v-if=" scaleMode === 'log' ">100Hz</span>
            <span v-if=" scaleMode === 'log' ">500Hz</span>
            <span>1kHz</span>
            <span v-if=" scaleMode === 'log' ">5kHz</span>
            <span v-if=" scaleMode === 'log' ">10kHz</span>
            <span>20kHz</span>
          </div>
        </div>
      </div>

      <ForensicControls
        :fft-size="fftSize"
        :smoothing="smoothing"
        :is-frozen="isFrozen"
        @update:fft-size="( val: number ) => { fftSize = val; updateEngine(); }"
        @update:smoothing="( val: number ) => { smoothing = val; updateEngine(); }"
        @toggle-freeze="toggleFreeze"
      />

      <!-- Waveform (Time Domain) -->
      <div
        :class="activeFocus === 'waveform' 
          ? 'lg:col-span-3 h-[36rem] order-1' 
          : 'lg:col-span-1 h-72 order-2'"
        class="bg-slate-800/40 rounded-4xl p-8 border border-white/5 backdrop-blur-xl transition-all duration-500 ease-out overflow-hidden relative group"
      >
        <div class="flex justify-between items-start mb-6">
          <span class="text-[10px] uppercase font-bold tracking-[0.3em] text-slate-500">Time Domain (Waveform)</span>
          <button
            v-if="activeFocus !== 'waveform'"
            @click="activeFocus = 'waveform'"
            class="px-3 py-1 bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/40 text-[10px] font-black uppercase tracking-widest rounded-md transition-all flex items-center gap-2 opacity-0 group-hover:opacity-100"
            title="Maximize Waveform"
          >
            <span>⛶</span> Full
          </button>
        </div>

        <canvas
          ref="oscCanvas"
          class="w-full"
          :class="activeFocus === 'waveform' ? 'h-[28rem]' : 'h-40'"
        ></canvas>
      </div>

      <!-- 3D Stage (Spectral Topology) -->
      <div
        :class="activeFocus === 'topology' 
          ? 'lg:col-span-3 h-[21rem] order-1' 
          : 'lg:col-span-1 h-72 order-2'"
        class="bg-black rounded-[2.5rem] p-4 border border-white/5 relative overflow-hidden group shadow-2xl transition-all duration-500 ease-out"
      >
        <button
          v-if="activeFocus !== 'topology'"
          @click="activeFocus = 'topology'"
          class="absolute top-8 right-8 z-50 px-3 py-1 bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/40 text-[10px] font-black uppercase tracking-widest rounded-md transition-all flex items-center gap-2 opacity-0 group-hover:opacity-100"
          title="Maximize Topology"
        >
          <span>⛶</span> Full
        </button>

        <canvas
          ref="specCanvas"
          class="w-full h-full opacity-100"
        ></canvas>
      </div>

      <EqSuggestionsPanel
        :dominant-note="dominantNote"
        :dominant-freq="dominantFreq"
        :eq-suggestions="eqSuggestions"
      />
    </div>

    <!-- Initialization Overlay -->
    <div
      v-if="!isInitialized"
      class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/95 backdrop-blur-md"
    >
      <button
        @click="init()"
        class="px-10 py-5 bg-sky-500/20 border border-sky-500/30 rounded-3xl text-sky-400 font-black uppercase tracking-widest text-sm hover:bg-sky-500/30 hover:border-sky-500/50 transition-all shadow-[0_0_40px_rgba(14,165,233,0.2)] hover:shadow-[0_0_60px_rgba(14,165,233,0.4)] flex items-center gap-4"
      >
        <div class="w-3 h-3 rounded-full bg-white animate-pulse"></div>
        Enable Microphone
      </button>
      <p class="text-slate-500 text-[10px] font-mono uppercase tracking-widest mt-6">
        Frequency Flow requires live audio analysis
      </p>
    </div>
  </div>
</template>
