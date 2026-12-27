<script setup lang="ts">
import { ref, onDeactivated, onUnmounted } from 'vue';
import { useAudioRecorder } from '@spectralsuite/core';

defineProps<{
  isAnalyzing: boolean;
  showSpecimens: boolean;
  videoMetadata: { title: string; thumbnail: string; duration: number; uploader: string } | null;
  downloadProgress: number;
  downloadTotal: number;
}>();

const emit = defineEmits<{
  ( e: 'file-selected', file: File ): void;
  ( e: 'load-specimen', url: string ): void;
  ( e: 'error', message: string ): void;
}>();

const fileInput = ref<HTMLInputElement | null>( null );
const waveformCanvas = ref<HTMLCanvasElement | null>( null );
let waveformAnimId: number | null = null;

const SPECIMENS = [
  { name: "Viper (EDM)", type: "Quantized Pulse", url: "https://raw.githubusercontent.com/mdn/webaudio-examples/main/audio-analyser/viper.mp3" },
  { name: "Outfoxing", type: "Orchestral", url: "https://raw.githubusercontent.com/mdn/webaudio-examples/main/audio-basics/outfoxing.mp3" }
];

const {
  isListening,
  listeningDuration,
  startListening: startMic,
  stopListening: stopMic,
  getAnalyser: getMicAnalyser
} = useAudioRecorder();

let waveformBuffer: Uint8Array<ArrayBuffer> | null = null;

const drawWaveform = () => {
  const canvas = waveformCanvas.value;
  const analyser = getMicAnalyser();
  if ( !canvas || !analyser ) return;

  const ctx = canvas.getContext( '2d' );
  if ( !ctx ) return;

  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale( dpr, dpr );

  const bufferLength = analyser.frequencyBinCount;
  if ( !waveformBuffer || waveformBuffer.length !== bufferLength ) {
    waveformBuffer = new Uint8Array( bufferLength );
  }
  const dataArray = waveformBuffer;
  analyser.getByteTimeDomainData( dataArray );

  ctx.clearRect( 0, 0, rect.width, rect.height );
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#fb7185'; // Rose-400
  ctx.beginPath();

  const sliceWidth = rect.width * 1.0 / bufferLength;
  let x = 0;

  for ( let i = 0; i < bufferLength; i++ ) {
    const v = dataArray[i]! / 128.0;
    const y = v * ( rect.height / 2 );

    if ( i === 0 ) ctx.moveTo( x, y );
    else ctx.lineTo( x, y );

    x += sliceWidth;
  }

  ctx.lineTo( rect.width, rect.height / 2 );
  ctx.stroke();

  waveformAnimId = requestAnimationFrame( drawWaveform );
};

const stopWaveform = () => {
  if ( waveformAnimId ) {
    cancelAnimationFrame( waveformAnimId );
    waveformAnimId = null;
  }
};

const startListening = async () => {
  try {
    await startMic();
    setTimeout( drawWaveform, 100 );
  } catch ( err: any ) {
    emit( 'error', err.message );
  }
};

const stopListening = async () => {
  stopWaveform();
  try {
    const file = await stopMic();
    emit( 'file-selected', file );
  } catch ( err: any ) {
    emit( 'error', "Recording failed: " + err.message );
  }
};

const onFileChange = ( event: Event ) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if ( !file ) return;

  if ( !file.type.startsWith( 'audio/' ) ) {
    emit( 'error', "Invalid file type. Please upload audio." );
    return;
  }

  emit( 'file-selected', file );
};

const cleanupMic = () => {
  stopWaveform();
  if ( isListening.value ) {
    stopListening();
  }
};

onDeactivated( cleanupMic );
onUnmounted( cleanupMic );
</script>

<template>
  <!-- Primary Action Area -->
  <div
    v-if=" !isAnalyzing "
    class="lg:col-span-12 space-y-8"
  >
    <!-- Input Methods Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <!-- Listen Mode (Rose Theme) -->
      <div
        v-if=" !isListening "
        class="relative group cursor-pointer h-48 rounded-[2.5rem] bg-rose-500/5 border border-rose-500/20 backdrop-blur-xl hover:border-rose-500/50 transition-all flex flex-col items-center justify-center p-8 overflow-hidden"
        @click="startListening"
      >
        <div class="flex flex-col items-center">
          <div class="text-3xl mb-3 group-hover:scale-110 transition-transform">🎤</div>
          <h3 class="text-lg font-bold text-rose-400 mb-1 uppercase tracking-tight">Listen Mode</h3>
          <p class="text-slate-500 text-[9px] font-mono uppercase tracking-[0.2em]">Record from Microphone</p>
        </div>
      </div>

      <!-- Listening State with Audio Level Visualizer -->
      <div
        v-else
        class="relative h-48 rounded-[2.5rem] bg-rose-500/10 border border-rose-500/50 backdrop-blur-xl flex flex-col items-center justify-center p-6 overflow-hidden"
      >
        <div class="relative w-full h-24 mb-4 bg-rose-500/10 rounded-xl overflow-hidden">
          <canvas
            ref="waveformCanvas"
            class="w-full h-full"
          ></canvas>
        </div>

        <div class="flex items-center gap-4 mb-3">
          <div class="w-3 h-3 rounded-full bg-rose-500 animate-pulse"></div>
          <h3 class="text-lg font-bold text-rose-400 uppercase tracking-tight">Listening</h3>
          <span
            class="text-white font-mono text-lg font-black"
          >{{ Math.floor( listeningDuration / 60 ) }}:{{ ( listeningDuration % 60 ).toString().padStart( 2, '0' ) }}</span>
        </div>

        <button
          @click="stopListening"
          class="px-6 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black uppercase tracking-widest text-[10px] transition-all active:scale-95"
        >
          Stop & Analyze
        </button>
      </div>

      <!-- File Upload (Blue Theme) -->
      <div
        class="relative group cursor-pointer h-48 rounded-[2.5rem] bg-blue-500/5 border border-blue-500/20 backdrop-blur-xl border-dashed hover:border-blue-500/50 transition-all flex flex-col items-center justify-center p-8 overflow-hidden"
        @click="fileInput?.click()"
      >
        <input
          type="file"
          ref="fileInput"
          class="hidden"
          accept="audio/*"
          @change="onFileChange"
        >
        <div class="flex flex-col items-center">
          <div class="text-3xl mb-3 group-hover:scale-110 transition-transform">📁</div>
          <h3 class="text-lg font-bold text-blue-400 mb-1 uppercase tracking-tight">Upload File</h3>
          <p class="text-slate-500 text-[9px] font-mono uppercase tracking-[0.2em]">MP3, WAV, FLAC, etc.</p>
        </div>
      </div>
    </div>

    <!-- URL & Gallery Section (Cyan Theme) -->
    <div class="flex flex-col md:flex-row gap-6 items-stretch">
      <div
        v-if=" showSpecimens "
        class="glass-container flex-1 animate-in fade-in slide-in-from-bottom-4 duration-500"
      >
        <div class="p-8">
          <h3 class="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500 mb-6 text-center">Sonic Specimens Gallery</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              v-for=" specimen in SPECIMENS "
              :key="specimen.name"
              @click="emit( 'load-specimen', specimen.url )"
              class="group p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-blue-500/30 hover:bg-blue-500/5 transition-all text-left"
            >
              <p
                class="text-[10px] font-black text-white uppercase tracking-tight group-hover:text-blue-400 transition-colors"
              >{{ specimen.name }}</p>
              <p class="text-[8px] font-mono text-slate-500 uppercase tracking-widest mt-1">{{ specimen.type }}</p>
            </button>
          </div>
          <p class="text-[8px] text-slate-600 font-mono uppercase tracking-widest mt-6 text-center italic">
            Pre-selected samples for verifying forensic algorithms.
          </p>
        </div>
      </div>
    </div>
  </div>

  <!-- Analysis Loader -->
  <div
    v-else
    class="lg:col-span-12"
  >
    <div
      class="h-64 rounded-[3rem] bg-white/5 border border-white/5 backdrop-blur-xl flex flex-col items-center justify-center p-12 overflow-hidden relative"
    >
      <div
        v-if=" videoMetadata "
        class="absolute inset-0 z-0 opacity-20 bg-cover bg-center blur-md"
        :style="{ backgroundImage: `url(${videoMetadata.thumbnail})` }"
      ></div>

      <div class="z-10 flex flex-col items-center w-full max-w-md">
        <div
          v-if=" videoMetadata "
          class="mb-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-700"
        >
          <h4 class="text-white font-black text-lg uppercase italic tracking-tight mb-1 drop-shadow-lg">
            {{ videoMetadata.title }}</h4>
          <p class="text-blue-300 font-mono text-xs uppercase tracking-widest">{{ videoMetadata.uploader }} •
            {{ Math.floor( videoMetadata.duration / 60 ) }}:{{ ( videoMetadata.duration % 60 ).toString().padStart( 2, '0' ) }}
          </p>
        </div>
        <div
          v-else
          class="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-6"
        ></div>

        <div
          v-if=" downloadProgress > 0 "
          class="w-full bg-black/50 h-2 rounded-full overflow-hidden mb-2 backdrop-blur-md border border-white/10"
        >
          <div
            class="h-full bg-blue-500 transition-all duration-200"
            :style="{ width: downloadTotal ? ( downloadProgress / downloadTotal * 100 ) + '%' : '100%', opacity: downloadTotal ? 1 : 0.5 }"
          ></div>
        </div>

        <p class="text-blue-400 font-bold uppercase tracking-widest text-xs animate-pulse drop-shadow-md">
          {{ videoMetadata ? 'Deconstructing Signal...' : 'Establishing Link...' }}
          <span
            v-if=" downloadProgress > 0 "
            class="ml-2 font-mono text-white opacity-70"
          >{{ ( downloadProgress / 1024 / 1024 ).toFixed( 1 ) }} MB</span>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
@reference "tailwindcss";

.glass-container {
  @apply rounded-[3rem] bg-white/5 border border-white/5 backdrop-blur-xl;
}
</style>
