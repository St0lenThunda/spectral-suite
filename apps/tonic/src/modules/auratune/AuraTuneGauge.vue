<script setup lang="ts">
import type { ReferenceString } from './useAuraTuneVisualizer';

defineProps<{
  isInitialized: boolean;
  engineError: string | null;
  currentNote: string | null;
  neighborNotes: { prev: string; next: string };
  needlePosition: number;
  gaugeRotation: number;
  targetHz: string;
  pitch: number | null;
  referenceStrings: ReferenceString[];
  showDiagnostics: boolean;
}>();

const emit = defineEmits<{
  ( e: 'init' ): void;
  ( e: 'play-reference', name: string, octave: number ): void;
}>();
</script>

<template>
  <div
    class="bg-slate-900/50 rounded-3xl p-4 sm:p-8 border border-white/5 relative overflow-hidden flex flex-col items-center justify-between min-h-[440px] sm:min-h-[500px]"
    :class="showDiagnostics ? 'lg:col-span-2' : 'lg:col-span-3'"
  >
    <!-- Top Bar: String Indicators -->
    <div class="w-full flex flex-wrap justify-center sm:justify-between gap-2 px-1 sm:px-4 mb-6 sm:mb-8 relative">
      <!-- Initialization Overlay -->
      <div
        v-if="!isInitialized"
        class="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/90 backdrop-blur-sm -m-4 rounded-xl"
      >
        <button
          @click="emit( 'init' )"
          class="px-8 py-3 bg-sky-500 hover:bg-sky-400 text-white font-black text-xs uppercase tracking-[0.2em] rounded-full transition-all shadow-[0_0_30px_rgba(14,165,233,0.3)] hover:shadow-[0_0_50px_rgba(14,165,233,0.5)] active:scale-95 flex items-center gap-3"
        >
          <div class="w-2 h-2 rounded-full bg-white animate-pulse"></div>
          Start Tuner
        </button>
      </div>

      <!-- Error Display -->
      <div
        v-if="engineError"
        class="absolute top-0 left-0 right-0 -mt-12 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-bold text-center uppercase tracking-widest rounded-lg"
      >
        {{ engineError }}
      </div>

      <button
        v-for="(string, index) in referenceStrings"
        :key="index"
        @click="emit( 'play-reference', string.name, string.octave )"
        :title="`Play ${string.name}${string.octave}`"
        class="w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center font-black text-lg sm:text-xl bg-[#2a2a2a] text-stone-600 border-2 border-stone-800 transition-all duration-300 cursor-pointer hover:bg-slate-700 hover:text-white"
        :class="{ 'text-white border-white bg-sky-500 shadow-[0_0_20px_rgba(255,255,255,0.5)] scale-110': isInitialized && currentNote && currentNote.startsWith(string.name) }"
      >
        {{ string.name }}
      </button>
    </div>

    <!-- Note Ruler -->
    <div class="w-full flex items-baseline justify-center gap-4 sm:gap-12 font-mono mb-6 sm:mb-8 relative z-10">
      <div class="text-2xl sm:text-4xl font-bold text-stone-700 opacity-50">{{ neighborNotes.prev || '--' }}</div>
      <div
        class="text-7xl sm:text-9xl font-black tracking-tighter"
        :class="Math.abs(needlePosition) < 5 && currentNote ? 'text-emerald-400 drop-shadow-[0_0_40px_rgba(52,211,153,0.6)]' : '#0ea5e9'"
        :style="{ color: Math.abs(needlePosition) < 5 && currentNote ? '' : '#0ea5e9' }"
      >
        {{ currentNote || '--' }}
      </div>
      <div class="text-2xl sm:text-4xl font-bold text-stone-700 opacity-50">{{ neighborNotes.next || '--' }}</div>
    </div>

    <!-- Analog Gauge (SVG) -->
    <div class="w-full max-w-[500px] aspect-[2/1] relative">
      <svg viewBox="0 0 300 150" class="w-full h-full overflow-visible">
        <path id="gauge-arc" d="M 30,140 A 120,120 0 0 1 270,140" fill="none" stroke="#333" stroke-width="2" />

        <g v-for="mtick in 40" :key="'m' + mtick">
          <rect
            x="149.5"
            y="22"
            width="1"
            height="6"
            fill="#0284c7"
            :transform="`rotate(${(-100 + (mtick * 5)) * (45 / 100)}, 150, 140)`"
          />
        </g>

        <g v-for="tick in [-100, -80, -60, -40, -20, 0, 20, 40, 60, 80, 100]" :key="tick">
          <rect
            x="148.5"
            y="20"
            width="3"
            height="12"
            :fill="tick === 0 ? '#34d399' : '#0ea5e9'"
            :transform="`rotate(${tick * (45 / 100)}, 150, 140)`"
          />
          <text
            v-if="[-100, -50, 50, 100].includes(tick)"
            x="150"
            y="10"
            text-anchor="middle"
            fill="#0ea5e9"
            class="text-[9px] font-mono font-bold"
            :transform="`rotate(${tick * (45 / 100)}, 150, 140)`"
          >
            {{ tick > 0 ? '+' : '' }}{{ tick }}c
          </text>

          <text
            v-if="tick === 0"
            x="150"
            y="10"
            text-anchor="middle"
            fill="#0ea5e9"
            class="text-[10px] font-mono font-bold tracking-tighter"
          >
            {{ targetHz }}
          </text>
        </g>

        <text
          x="150"
          y="100"
          font-size="28"
          font-weight="900"
          font-family="monospace"
          text-anchor="middle"
          :fill="Math.abs(needlePosition) < 5 && currentNote ? '#34d399' : '#0ea5e9'"
        >
          {{ pitch ? pitch.toFixed(1) : '---.-' }}<tspan font-size="14" fill="#0284c7" dx="2">Hz</tspan>
        </text>

        <g
          :transform="`rotate(${gaugeRotation}, 150, 140)`"
          class="transition-transform duration-75 ease-linear will-change-transform"
        >
          <line
            x1="150"
            y1="140"
            x2="150"
            y2="35"
            :stroke="Math.abs(needlePosition) < 5 && currentNote ? '#34d399' : '#0ea5e9'"
            stroke-width="4"
            stroke-linecap="round"
          />
          <circle
            cx="150"
            cy="35"
            r="3"
            :fill="Math.abs(needlePosition) < 5 && currentNote ? '#34d399' : '#0ea5e9'"
            :class="Math.abs(needlePosition) < 5 && currentNote ? 'filter drop-shadow-[0_0_15px_rgba(52,211,153,0.9)]' : 'filter drop-shadow-[0_0_8px_rgba(14,165,233,0.8)]'"
          />
          <circle
            cx="150"
            cy="140"
            r="10"
            fill="none"
            :stroke="Math.abs(needlePosition) < 5 && currentNote ? '#34d399' : '#0ea5e9'"
            stroke-width="4"
          />
        </g>
      </svg>
    </div>
  </div>
</template>
