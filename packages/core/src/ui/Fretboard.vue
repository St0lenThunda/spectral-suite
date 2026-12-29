<script setup lang="ts">
/**
 * Unified Fretboard Component
 * 
 * A high-precision, interactive SVG fretboard visualization.
 * Supports multiple instruments, alternate tunings, and multi-layered highlighting.
 * 
 * Features:
 * - Instrument modes: guitar (6 strings), bass (4 strings), bass5 (5 strings)
 * - Tuning presets: standard, dropD, openG, halfStepDown, dadgad
 * - Interactive mode for chord building (Chord Forge)
 * - Highlight mode for scales/theory (Scale Sleuth, Chord Capture)
 * - Compatibility layer for legacy note-based highlighting
 * 
 * @module ui/Fretboard.vue
 */

import {
  FRETBOARD_WIDTH,
  NUT_WIDTH,
  useFretboardLogic,
  type InstrumentType,
  type TuningPreset
} from './useFretboardLogic';

// ============================================================================
// PROPS DEFINITION
// ============================================================================

interface Props {
  // --- New Core / Chord Forge Props ---
  instrument?: InstrumentType;
  tuningPreset?: TuningPreset;
  frets?: number;
  selectedFrets?: Record<number, number | null>;
  interactive?: boolean;
  highlights?: Array<{ string: number; fret: number; color?: string }>;

  // --- Legacy Compatibility Props ---
  activeNotes?: string[];
  highlightNotes?: string[];
  highlightColor?: string;
  highlightColorMap?: Record<number, string>; // Chroma (0-11) -> Hex Color
  labels?: Record<string, string>;
  fretRange?: [number, number];
  zoomToRange?: boolean;
  playbackNote?: string;
  numFrets?: number;
}

const props = withDefaults( defineProps<Props>(), {
  instrument: 'guitar',
  tuningPreset: 'standard',
  selectedFrets: () => ( {} ),
  interactive: true,
  highlights: () => [],
  activeNotes: () => [],
  highlightNotes: () => [],
  labels: () => ( {} ),
  numFrets: undefined
} );

// ============================================================================
// EMITS DEFINITION
// ============================================================================

const emit = defineEmits<{
  ( e: 'fretClick', stringNum: number, fret: number ): void;
  ( e: 'nutClick', stringNum: number ): void;
}>();

const {
  currentTuning,
  fretCount,
  stringCount,
  getLabel,
  FRETBOARD_HEIGHT,
  fretMarkers,
  fretLabels,
  dynamicViewBox,
  getNoteAtFret,
  getHighlightStyle,
  getFretX,
  getStringY
} = useFretboardLogic( props );

// ============================================================================
// METHODS - INTERACTION
// ============================================================================

const handleFretAction = ( stringNum: number, fret: number ) => {
  if ( props.interactive ) {
    emit( 'fretClick', stringNum, fret );
  }
};

const handleNutAction = ( stringNum: number ) => {
  if ( props.interactive ) {
    emit( 'nutClick', stringNum );
  }
};
</script>

<template>
  <div class="fretboard-container overflow-x-auto p-4 bg-slate-950 rounded-2xl border border-slate-800">
    <svg
      :viewBox="dynamicViewBox"
      class="w-full min-w-[600px] mx-auto transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] touch-manipulation"
      preserveAspectRatio="xMidYMid meet"
    >
      <!-- Wood Texture Background -->
      <rect
        :x="NUT_WIDTH"
        y="0"
        :width="FRETBOARD_WIDTH - NUT_WIDTH"
        :height="FRETBOARD_HEIGHT"
        fill="url(#fretboardGrain)"
        rx="4"
      />

      <defs>
        <linearGradient
          id="fretboardGrain"
          x1="0%"
          y1="0%"
          x2="0%"
          y2="100%"
        >
          <stop
            offset="0%"
            stop-color="#2d2218"
          />
          <stop
            offset="50%"
            stop-color="#1a140f"
          />
          <stop
            offset="100%"
            stop-color="#2d2218"
          />
        </linearGradient>

        <filter
          id="glow-amber"
          x="-50%"
          y="-50%"
          width="200%"
          height="200%"
        >
          <feGaussianBlur
            stdDeviation="3"
            result="blur"
          />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter
          id="glow-sky"
          x="-50%"
          y="-50%"
          width="200%"
          height="200%"
        >
          <feGaussianBlur
            stdDeviation="3"
            result="blur"
          />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <!-- Nut -->
      <rect
        x="0"
        y="0"
        :width="NUT_WIDTH"
        :height="FRETBOARD_HEIGHT"
        fill="#f5f5f5"
        rx="2"
      />

      <!-- Range Indicator (Area Highlight) -->
      <rect
        v-if=" props.fretRange "
        :x="getFretX( props.fretRange[0] ) - ( ( FRETBOARD_WIDTH - NUT_WIDTH ) / fretCount ) / 2"
        y="0"
        :width="( ( FRETBOARD_WIDTH - NUT_WIDTH ) / fretCount ) * ( props.fretRange[1] - props.fretRange[0] + 1 )"
        :height="FRETBOARD_HEIGHT"
        fill="rgba(99, 102, 241, 0.1)"
        stroke="rgba(99, 102, 241, 0.3)"
        stroke-width="2"
        rx="8"
        class="pointer-events-none transition-all duration-300"
      />

      <!-- Fret Wires -->
      <line
        v-for=" fret in fretCount "
        :key="`wire-${fret}`"
        :x1="NUT_WIDTH + ( fret * ( ( FRETBOARD_WIDTH - NUT_WIDTH ) / fretCount ) )"
        y1="0"
        :x2="NUT_WIDTH + ( fret * ( ( FRETBOARD_WIDTH - NUT_WIDTH ) / fretCount ) )"
        :y2="FRETBOARD_HEIGHT"
        stroke="#71717a"
        stroke-width="2"
      />

      <!-- Fret Markers -->
      <circle
        v-for=" fret in fretMarkers.filter( f => f !== 12 && f !== 24 ) "
        :key="`marker-${fret}`"
        :cx="getFretX( fret )"
        :cy="FRETBOARD_HEIGHT / 2"
        r="6"
        fill="rgba(255,255,255,0.1)"
      />

      <!-- Double Dots -->
      <template
        v-for=" fret in [12, 24].filter( f => f <= fretCount ) "
        :key="`dbl-${fret}`"
      >
        <circle
          :cx="getFretX( fret )"
          :cy="FRETBOARD_HEIGHT / 2 - 25"
          r="6"
          fill="rgba(255,255,255,0.1)"
        />
        <circle
          :cx="getFretX( fret )"
          :cy="FRETBOARD_HEIGHT / 2 + 25"
          r="6"
          fill="rgba(255,255,255,0.1)"
        />
      </template>

      <!-- Strings (Back) -->
      <line
        v-for=" ( string, idx ) in currentTuning "
        :key="`s-back-${string.string}`"
        x1="0"
        :y1="getStringY( string.string )"
        :x2="FRETBOARD_WIDTH"
        :y2="getStringY( string.string )"
        :stroke="idx > ( stringCount / 2 ) ? '#fbbf24' : '#a1a1aa'"
        :stroke-width="1 + ( idx * 0.4 )"
        opacity="0.3"
      />

      <!-- Note Positions & Interaction Zones -->
      <g
        v-for=" string in currentTuning "
        :key="`notes-${string.string}`"
      >
        <!-- Nut Interaction & Highlight -->
        <g
          @click="handleNutAction( string.string )"
          class="cursor-pointer"
        >
          <!-- Highlight Circle for Open String -->
          <circle
            v-if=" getHighlightStyle( string.string, 0 ) "
            :cx="NUT_WIDTH / 2"
            :cy="getStringY( string.string )"
            r="10"
            class="stroke-2 transition-all duration-300"
            :class="getHighlightStyle( string.string, 0 )?.classes"
            :style="getHighlightStyle( string.string, 0 )?.style"
          />
          <!-- X/O or Note Name if highlighted -->
          <text
            :x="NUT_WIDTH / 2"
            :y="getStringY( string.string ) + 5"
            text-anchor="middle"
            class="text-[14px] font-black select-none transition-colors"
            :fill="getHighlightStyle( string.string, 0 )
              ? '#ffffff'
              : ( selectedFrets[string.string] === null || selectedFrets[string.string] === undefined ? '#ef4444' : '#22c55e' )"
          >
            {{ getHighlightStyle( string.string, 0 )
              ? getLabel( getNoteAtFret( string.string, 0 ) )
              : ( selectedFrets[string.string] === null || selectedFrets[string.string] === undefined ? 'X' : 'O' ) }}
          </text>
        </g>

        <!-- Frets -->
        <g
          v-for=" fret in fretCount "
          :key="`f-${string.string}-${fret}`"
        >
          <!-- Interaction Hitbox -->
          <rect
            :x="NUT_WIDTH + ( ( fret - 1 ) * ( ( FRETBOARD_WIDTH - NUT_WIDTH ) / fretCount ) )"
            :y="getStringY( string.string ) - 15"
            :width="( FRETBOARD_WIDTH - NUT_WIDTH ) / fretCount"
            height="30"
            fill="transparent"
            class="cursor-pointer hover:fill-white/5 transition-colors"
            @click="handleFretAction( string.string, fret )"
          />

          <!-- Note Visual (Legacy Highlights or Selected Dots) -->
          <template v-if=" selectedFrets[string.string] === fret || getHighlightStyle( string.string, fret ) ">
            <circle
              :cx="getFretX( fret )"
              :cy="getStringY( string.string )"
              r="10"
              class="stroke-2 transition-all duration-300"
              :class="getHighlightStyle( string.string, fret )?.classes || 'fill-indigo-500 stroke-indigo-300'"
              :style="getHighlightStyle( string.string, fret )?.style"
            />
            <text
              :x="getFretX( fret )"
              :y="getStringY( string.string ) + 4"
              text-anchor="middle"
              class="text-[10px] font-black fill-white select-none pointer-events-none"
            >
              {{ getLabel( getNoteAtFret( string.string, fret ) ) }}
            </text>
          </template>
        </g>
      </g>

      <!-- Fret Numbers (Bottom) -->
      <text
        v-for=" fret in fretLabels "
        :key="`fnum-${fret}`"
        :x="getFretX( fret )"
        :y="FRETBOARD_HEIGHT - 5"
        text-anchor="middle"
        class="text-[9px] font-bold fill-slate-500 select-none"
      >
        {{ fret }}
      </text>

      <!-- String Labels (Right) -->
      <text
        v-for=" string in currentTuning "
        :key="`slabl-${string.string}`"
        :x="FRETBOARD_WIDTH - 15"
        :y="getStringY( string.string ) + 4"
        text-anchor="middle"
        class="text-[10px] font-black fill-slate-600 select-none"
      >
        {{ string.label }}
      </text>
    </svg>
  </div>
</template>

<style scoped>
.fretboard-container::-webkit-scrollbar {
  height: 6px;
}
.fretboard-container::-webkit-scrollbar-track {
  background: transparent;
}
.fretboard-container::-webkit-scrollbar-thumb {
  background: #334155;
  border-radius: 10px;
}
</style>
