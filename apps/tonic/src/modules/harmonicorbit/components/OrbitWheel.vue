<script setup lang="ts">
/**
 * OrbitWheel — Interactive Circle of Fifths / Fourths SVG Wheel
 *
 * Renders the 3-ring harmonic wheel (Outer Major, Middle Minor ii/iii/vi,
 * Inner Diminished) plus degree indicators and center selection display.
 *
 * @module modules/harmonicorbit/components/OrbitWheel
 */

import { ref } from 'vue';

export interface OrbitKeyEntry {
  note: string;
  major: string;
  ii: string;
  iii: string;
  vi: string;
  dim: string;
  signature: string;
  fact: string;
}

export interface SegmentStyle {
  fill: string;
  stroke: string;
  isFamily: boolean;
  isSelected: boolean;
  color: string;
  fillOpacity: number;
  textOpacity: number;
}

defineProps<{
  activeKeys: OrbitKeyEntry[];
  selectedKeyIdx: number | null;
  selectedType: 'major' | 'minor' | 'dim' | 'ii' | 'iii' | 'vi';
  showDegrees: boolean;
  showGlow: boolean;
  getSegmentStyle: ( chordName: string ) => SegmentStyle;
}>();

const emit = defineEmits<{
  ( e: 'select', idx: number, type: 'major' | 'minor' | 'dim' | 'ii' | 'iii' | 'vi' ): void;
}>();

const hoveredKeyIdx = ref<number | null>( null );

const getNeighborIdx = ( baseIdx: number, offset: number ) => {
  return ( baseIdx + offset + 12 ) % 12;
};

const arcPath = (
  idx: number,
  innerR: number,
  outerR: number,
  startDegOffset: number,
  endDegOffset: number
) => {
  const a1 = ( idx * 30 + startDegOffset ) * Math.PI / 180;
  const a2 = ( idx * 30 + endDegOffset ) * Math.PI / 180;
  const x1i = 375 + innerR * Math.cos( a1 );
  const y1i = 375 + innerR * Math.sin( a1 );
  const x1o = 375 + outerR * Math.cos( a1 );
  const y1o = 375 + outerR * Math.sin( a1 );
  const x2o = 375 + outerR * Math.cos( a2 );
  const y2o = 375 + outerR * Math.sin( a2 );
  const x2i = 375 + innerR * Math.cos( a2 );
  const y2i = 375 + innerR * Math.sin( a2 );
  return `M ${x1i} ${y1i} L ${x1o} ${y1o} A ${outerR} ${outerR} 0 0 1 ${x2o} ${y2o} L ${x2i} ${y2i} A ${innerR} ${innerR} 0 0 0 ${x1i} ${y1i} Z`;
};

const polarX = ( idx: number, r: number, degOffset: number ) =>
  375 + r * Math.cos( ( idx * 30 + degOffset ) * Math.PI / 180 );

const polarY = ( idx: number, r: number, degOffset: number ) =>
  375 + r * Math.sin( ( idx * 30 + degOffset ) * Math.PI / 180 );
</script>

<template>
  <div class="lg:col-span-7 flex justify-center py-6 relative lg:sticky lg:top-24">
    <svg
      viewBox="0 0 750 750"
      class="w-full max-w-[650px] transform transition-transform duration-500 touch-manipulation"
    >
      <!-- Key Segments: idx * 30 - 90 puts 'C' (idx 0) at top center -->
      <g
        v-for=" ( key, idx ) in activeKeys "
        :key="key.note"
        class="group/segment"
      >
        <!-- 1. Outer Ring (Major) -->
        <path
          :d="arcPath( idx, 260, 340, -105, -75 )"
          class="transition-all duration-300 cursor-pointer pointer-events-auto"
          :style="{
            fill: getSegmentStyle( key.major ).fill,
            stroke: getSegmentStyle( key.major ).stroke,
            opacity: getSegmentStyle( key.major ).fillOpacity
          }"
          @mouseenter="hoveredKeyIdx = idx"
          @mouseleave="hoveredKeyIdx = null"
          @click="emit( 'select', idx, 'major' )"
        />
        <text
          :x="polarX( idx, 300, -90 )"
          :y="polarY( idx, 300, -90 )"
          class="text-[25px] font-black select-none pointer-events-none transition-all duration-300"
          text-anchor="middle"
          dominant-baseline="middle"
          :style="{
            fill: getSegmentStyle( key.major ).isFamily ? getSegmentStyle( key.major ).stroke : 'rgba(255,255,255,0.95)',
            fontSize: selectedKeyIdx === idx && selectedType === 'major' ? '35px' : '28px',
            opacity: getSegmentStyle( key.major ).textOpacity
          }"
        >
          {{ key.major }}
        </text>

        <!-- 2. Middle Ring (Minor: ii, iii, vi) -->
        <g>
          <path
            :d="arcPath( idx, 165, 260, -105, -95 )"
            class="transition-all duration-300 cursor-pointer pointer-events-auto"
            :style="{
              fill: getSegmentStyle( key.ii ).fill,
              stroke: getSegmentStyle( key.ii ).stroke,
              opacity: getSegmentStyle( key.ii ).fillOpacity
            }"
            @click="emit( 'select', idx, 'ii' )"
          />
          <text
            :x="polarX( idx, 215, -100 )"
            :y="polarY( idx, 215, -100 )"
            class="text-[13px] font-bold select-none pointer-events-none"
            :fill="getSegmentStyle( key.ii ).isFamily ? getSegmentStyle( key.ii ).stroke : 'rgba(255,255,255,0.85)'"
            text-anchor="middle"
            dominant-baseline="middle"
          >
            {{ key.ii }}
          </text>

          <path
            :d="arcPath( idx, 165, 260, -95, -85 )"
            class="transition-all duration-300 cursor-pointer pointer-events-auto"
            :style="{
              fill: getSegmentStyle( key.iii ).fill,
              stroke: getSegmentStyle( key.iii ).stroke,
              opacity: getSegmentStyle( key.iii ).fillOpacity
            }"
            @click="emit( 'select', idx, 'iii' )"
          />
          <text
            :x="polarX( idx, 215, -90 )"
            :y="polarY( idx, 215, -90 )"
            class="text-[13px] font-bold select-none pointer-events-none"
            :fill="getSegmentStyle( key.iii ).isFamily ? getSegmentStyle( key.iii ).stroke : 'rgba(255,255,255,0.85)'"
            text-anchor="middle"
            dominant-baseline="middle"
          >
            {{ key.iii }}
          </text>

          <path
            :d="arcPath( idx, 165, 260, -85, -75 )"
            class="transition-all duration-300 cursor-pointer pointer-events-auto"
            :style="{
              fill: getSegmentStyle( key.vi ).fill,
              stroke: getSegmentStyle( key.vi ).stroke,
              opacity: getSegmentStyle( key.vi ).fillOpacity
            }"
            @click="emit( 'select', idx, 'vi' )"
          />
          <text
            :x="polarX( idx, 215, -80 )"
            :y="polarY( idx, 215, -80 )"
            class="text-[13px] font-bold select-none pointer-events-none"
            :fill="getSegmentStyle( key.vi ).isFamily ? getSegmentStyle( key.vi ).stroke : 'rgba(255,255,255,0.85)'"
            text-anchor="middle"
            dominant-baseline="middle"
          >
            {{ key.vi }}
          </text>
        </g>

        <!-- 3. Inner Ring (Diminished) -->
        <path
          :d="arcPath( idx, 90, 165, -105, -75 )"
          class="transition-all duration-300 cursor-pointer pointer-events-auto"
          :style="{
            fill: getSegmentStyle( key.dim ).fill,
            stroke: getSegmentStyle( key.dim ).stroke,
            opacity: getSegmentStyle( key.dim ).fillOpacity
          }"
          @click="emit( 'select', idx, 'dim' )"
        />
        <text
          :x="polarX( idx, 130, -90 )"
          :y="polarY( idx, 130, -90 )"
          class="text-[15px] font-bold select-none pointer-events-none"
          text-anchor="middle"
          dominant-baseline="middle"
          :style="{
            fill: getSegmentStyle( key.dim ).isFamily ? getSegmentStyle( key.dim ).stroke : 'rgba(255,255,255,0.85)'
          }"
        >
          {{ key.dim }}
        </text>

        <!-- Degree Indicator (IV / V) -->
        <text
          v-if=" showDegrees && selectedKeyIdx !== null && ( idx === getNeighborIdx( selectedKeyIdx, -1 ) || idx === getNeighborIdx( selectedKeyIdx, 1 ) ) "
          :x="polarX( idx, 365, -90 )"
          :y="polarY( idx, 365, -90 )"
          class="text-[15px] font-black uppercase tracking-widest pointer-events-none fill-indigo-400 animate-pulse"
          text-anchor="middle"
          dominant-baseline="middle"
        >
          {{ idx === getNeighborIdx( selectedKeyIdx!, -1 ) ? 'IV' : 'V' }}
        </text>
      </g>

      <!-- Central Core Glow -->
      <circle
        cx="375"
        cy="375"
        r="85"
        class="fill-spectral-950 stroke-white/5 pointer-events-none"
        stroke-width="1"
      />
      <defs>
        <radialGradient id="centerGlow">
          <stop offset="0%" stop-color="rgba(99, 102, 241, 0.2)" />
          <stop offset="100%" stop-color="transparent" />
        </radialGradient>
      </defs>
      <circle
        v-if=" showGlow "
        cx="375"
        cy="375"
        r="85"
        fill="url(#centerGlow)"
        class="animate-pulse pointer-events-none"
      />
    </svg>

    <!-- Center Selection Display -->
    <div class="absolute inset-0 flex items-center justify-center pointer-events-none pt-4">
      <div
        v-if=" selectedKeyIdx !== null && activeKeys[selectedKeyIdx] "
        class="text-center animate-in fade-in zoom-in duration-500"
      >
        <span class="text-indigo-400 text-[9px] font-black uppercase tracking-[0.3em] block mb-1">Center</span>
        <h4 class="text-3xl font-black text-white italic tracking-tighter">
          {{
            selectedType === 'major' ? activeKeys[selectedKeyIdx]!.major :
              selectedType === 'ii' ? activeKeys[selectedKeyIdx]!.ii :
                selectedType === 'iii' ? activeKeys[selectedKeyIdx]!.iii :
                  selectedType === 'vi' ? activeKeys[selectedKeyIdx]!.vi :
                    selectedType === 'minor' ? activeKeys[selectedKeyIdx]!.vi :
                      activeKeys[selectedKeyIdx]!.dim
          }}
        </h4>
      </div>
      <div
        v-else
        class="text-center opacity-30"
      >
        <span class="text-2xl">🎡</span>
        <p class="text-[8px] text-white font-black uppercase tracking-widest mt-2">Explore</p>
      </div>
    </div>
  </div>
</template>
