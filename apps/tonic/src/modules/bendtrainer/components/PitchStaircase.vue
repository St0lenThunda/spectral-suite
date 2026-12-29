<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, onActivated, onDeactivated } from 'vue';

export interface StairStep {
  cents: number;
  label: string;
  isTarget: boolean;
  isBluesZone: boolean;
}

const props = defineProps<{
  stairSteps: StairStep[];
  bendCents: number;
  isOnTarget: boolean;
  isInBluesZone: boolean;
  startingNote: string | null | undefined;
  showLegend: boolean;
}>();

const emit = defineEmits<{
  ( e: 'open-fretboard' ): void;
}>();

// ============================================================================
// STAIRCASE SVG CONSTANTS (Pre-computed layout)
// ============================================================================

const STAIRCASE_WIDTH = 320;
const STEP_HEIGHT = 48;
const STAIRCASE_PADDING = 24;
const CURSOR_RADIUS = 10;
const TREAD_H = 16;
const FRONT_H = STEP_HEIGHT - TREAD_H;

/** Total SVG height: steps stacked + padding top/bottom */
const staircaseHeight = computed( () => {
  const steps = props.stairSteps.length > 0 ? props.stairSteps.length : 8;
  return ( steps * STEP_HEIGHT ) + ( STAIRCASE_PADDING * 2 );
} );

/**
 * Converts a cents value to a Y position in the staircase SVG.
 * 0 cents = bottom, maxCents = top.
 */
const centsToY = ( cents: number ): number => {
  const steps = props.stairSteps.length > 0 ? props.stairSteps.length : 8;
  const maxCents = steps * 50;
  const clampedCents = Math.max( -50, Math.min( maxCents + 50, cents ) );
  const fraction = maxCents === 0 ? 0 : clampedCents / maxCents;
  return STAIRCASE_PADDING + ( steps * STEP_HEIGHT ) * ( 1 - fraction );
};

const getStepWidth = ( idx: number, total: number ): number => {
  const BASE_WIDTH = STAIRCASE_WIDTH - 40;
  const MIN_WIDTH = 120;
  if ( total <= 1 ) return BASE_WIDTH;
  const reductionPerStep = ( BASE_WIDTH - MIN_WIDTH ) / Math.max( 1, total - 1 );
  return BASE_WIDTH - ( idx * reductionPerStep );
};

const getStepX = ( idx: number, total: number ): number => {
  return ( STAIRCASE_WIDTH - getStepWidth( idx, total ) ) / 2;
};

const getTreadPoints = ( idx: number, total: number ): string => {
  const w_curr = getStepWidth( idx, total );
  const w_next = getStepWidth( idx + 1, total );
  const x_curr = getStepX( idx, total );
  const x_next = getStepX( idx + 1, total );
  const y_top = STAIRCASE_PADDING + ( total - 1 - idx ) * STEP_HEIGHT;

  return `${x_curr},${y_top + TREAD_H} ` +
         `${x_curr + w_curr},${y_top + TREAD_H} ` +
         `${x_next + w_next},${y_top} ` +
         `${x_next},${y_top}`;
};

// ── Cursor Spring Physics ─────────────────────────────────────────
let cursorY = centsToY( 0 );
let cursorVelocity = 0;
const CURSOR_TENSION = 0.12;
const CURSOR_FRICTION = 0.78;
let rafId: number | null = null;

const cursorDotEl = ref<SVGCircleElement | null>( null );
const cursorTextEl = ref<SVGTextElement | null>( null );

const cursorColor = computed( () => {
  if ( props.isOnTarget ) return '#22c55e';
  if ( props.isInBluesZone ) return '#f59e0b';
  return '#e2e8f0';
} );

const startingNoteDisplay = computed( () => {
  if ( !props.startingNote ) return '—';
  return props.startingNote;
} );

const bendCentsDisplay = computed( () => {
  if ( props.bendCents <= 0 ) return '0c';
  return `+${Math.round( props.bendCents )}c`;
} );

const startAnimation = () => {
  if ( rafId !== null ) return;
  const animate = () => {
    const targetY = centsToY( props.bendCents );

    if ( Number.isNaN( cursorY ) ) {
      cursorY = targetY;
      cursorVelocity = 0;
    }

    const delta = targetY - cursorY;
    cursorVelocity = ( cursorVelocity + delta * CURSOR_TENSION ) * CURSOR_FRICTION;
    cursorY += cursorVelocity;

    if ( cursorDotEl.value && cursorTextEl.value ) {
      cursorDotEl.value.setAttribute( 'cy', cursorY.toString() );
      cursorDotEl.value.setAttribute( 'fill', cursorColor.value );

      const filterUrl = props.isOnTarget ? 'url(#glow-green)' : props.isInBluesZone ? 'url(#glow-bend-cyan)' : '';
      if ( filterUrl ) {
        cursorDotEl.value.setAttribute( 'filter', filterUrl );
      } else {
        cursorDotEl.value.removeAttribute( 'filter' );
      }

      cursorTextEl.value.setAttribute( 'y', ( cursorY + 4 ).toString() );
      cursorTextEl.value.textContent = bendCentsDisplay.value;
      cursorTextEl.value.setAttribute( 'fill', cursorColor.value );
    }

    rafId = requestAnimationFrame( animate );
  };
  animate();
};

const stopAnimation = () => {
  if ( rafId !== null ) {
    cancelAnimationFrame( rafId );
    rafId = null;
  }
};

onMounted( startAnimation );
onActivated( startAnimation );
onUnmounted( stopAnimation );
onDeactivated( stopAnimation );
</script>

<template>
  <div
    @click="emit( 'open-fretboard' )"
    class="relative p-6 rounded-3xl bg-white/5 border border-white/5 backdrop-blur-xl overflow-hidden min-h-[500px] flex items-center"
  >
    <!-- COLOR LEGEND OVERLAY -->
    <transition name="popover">
      <div
        v-if="showLegend"
        class="absolute bottom-6 left-6 p-4 rounded-xl bg-slate-900/80 border border-white/10 backdrop-blur-md z-10 pointer-events-none"
      >
        <p class="text-[9px] font-black uppercase tracking-[0.3em] text-slate-500 mb-2">Color Legend</p>
        <div class="space-y-2">
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded shadow-sm bg-amber-500/20 border border-amber-500/60"></div>
            <span class="text-[9px] font-bold text-slate-400 font-mono tracking-tight">Focus Target</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded shadow-sm bg-cyan-500/20 border border-cyan-500/60"></div>
            <span class="text-[9px] font-bold text-slate-400 font-mono tracking-tight">Blues Bend (¼)</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded shadow-sm bg-white/5 border border-white/10"></div>
            <span class="text-[9px] font-bold text-slate-400 font-mono tracking-tight">Half Step (½)</span>
          </div>
        </div>
      </div>
    </transition>

    <!-- Decorative glow behind the staircase -->
    <div
      class="absolute -top-20 -left-20 w-60 h-60 bg-amber-500/10 blur-[80px] rounded-full pointer-events-none"
    ></div>

    <svg
      :viewBox="`0 0 ${STAIRCASE_WIDTH} ${staircaseHeight}`"
      class="w-full max-w-sm mx-auto touch-manipulation"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <filter
          id="glow-green"
          x="-50%"
          y="-50%"
          width="200%"
          height="200%"
        >
          <feGaussianBlur
            stdDeviation="4"
            result="blur"
          />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter
          id="glow-bend-cyan"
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

      <!-- STAIR STEPS (rendered bottom-up) -->
      <g
        v-for=" ( step, idx ) in stairSteps "
        :key="step.cents"
      >
        <polygon
          :points="getTreadPoints(idx, stairSteps.length)"
          :fill="step.isTarget
            ? 'rgba(245, 158, 11, 0.25)'
            : step.isBluesZone
              ? 'rgba(34, 211, 238, 0.15)'
              : 'rgba(255, 255, 255, 0.08)'"
          :stroke="step.isTarget
            ? 'rgba(245, 158, 11, 0.4)'
            : step.isBluesZone
              ? 'rgba(34, 211, 238, 0.5)'
              : 'rgba(255, 255, 255, 0.05)'"
          stroke-width="1"
          class="transition-all duration-300 backdrop-blur-sm"
        />

        <rect
          :x="getStepX(idx, stairSteps.length)"
          :y="STAIRCASE_PADDING + ( stairSteps.length - 1 - idx ) * STEP_HEIGHT + TREAD_H"
          :width="getStepWidth(idx, stairSteps.length)"
          :height="FRONT_H"
          :rx="4"
          :fill="step.isTarget
            ? 'rgba(245, 158, 11, 0.15)'
            : step.isBluesZone
              ? 'rgba(34, 211, 238, 0.1)'
              : 'rgba(0, 0, 0, 0.4)'"
          :stroke="step.isTarget
            ? 'rgba(245, 158, 11, 0.6)'
            : step.isBluesZone
              ? 'rgba(34, 211, 238, 0.8)'
              : 'rgba(255, 255, 255, 0.1)'"
          stroke-width="1.5"
          class="transition-all duration-300 backdrop-blur-md"
        />

        <text
          v-if=" step.isBluesZone "
          :x="STAIRCASE_WIDTH - 20"
          :y="STAIRCASE_PADDING + ( stairSteps.length - 1 - idx ) * STEP_HEIGHT + TREAD_H + FRONT_H / 2 + 3"
          text-anchor="end"
          class="text-[8px] font-black select-none tracking-tighter"
          fill="rgba(34, 211, 238, 1)"
        >¼ BEND</text>

        <rect
          v-if=" step.isTarget "
          :x="getStepX(idx, stairSteps.length)"
          :y="STAIRCASE_PADDING + ( stairSteps.length - 1 - idx ) * STEP_HEIGHT + TREAD_H"
          :width="getStepWidth(idx, stairSteps.length)"
          :height="FRONT_H"
          :rx="4"
          fill="none"
          stroke="rgba(245, 158, 11, 0.8)"
          stroke-width="2"
          class="animate-pulse"
        />

        <text
          :x="STAIRCASE_WIDTH / 2"
          :y="STAIRCASE_PADDING + ( stairSteps.length - 1 - idx ) * STEP_HEIGHT + TREAD_H + FRONT_H / 2 + 4"
          text-anchor="middle"
          class="text-[12px] font-black select-none tracking-tight"
          :fill="step.isTarget ? 'rgba(255, 255, 255, 0.9)' : 'rgba(226, 232, 240, 0.5)'"
          :style="step.isTarget ? 'text-shadow: 0 0 8px rgba(245,158,11,0.5)' : ''"
        >{{ step.label }}</text>
      </g>

      <!-- ZERO LINE -->
      <line
        :x1="getStepX(0, stairSteps.length)"
        :y1="centsToY( 0 )"
        :x2="getStepX(0, stairSteps.length) + getStepWidth(0, stairSteps.length)"
        :y2="centsToY( 0 )"
        stroke="rgba(226, 232, 240, 0.15)"
        stroke-width="1"
        stroke-dasharray="4 4"
      />
      <text
        v-if=" startingNote "
        :x="STAIRCASE_WIDTH / 2"
        :y="centsToY( 0 ) + 16"
        text-anchor="middle"
        class="text-[10px] font-bold select-none"
        fill="rgba(226, 232, 240, 0.3)"
      >{{ startingNoteDisplay }} (open)</text>

      <!-- INSTRUCTION: Shown when no note is selected -->
      <g v-if=" !startingNote ">
        <text
          :x="STAIRCASE_WIDTH / 2"
          :y="staircaseHeight / 2 - 10"
          text-anchor="middle"
          class="text-[14px] font-black fill-amber-500/50 uppercase tracking-[0.2em]"
        >No Note Anchor</text>
        <text
          :x="STAIRCASE_WIDTH / 2"
          :y="staircaseHeight / 2 + 10"
          text-anchor="middle"
          class="text-[9px] font-bold fill-slate-500 uppercase tracking-widest"
        >Tap "Note Anchor" to start</text>
      </g>

      <!-- SMOOTH CURSOR -->
      <circle
        ref="cursorDotEl"
        :cx="STAIRCASE_WIDTH / 2"
        :r="CURSOR_RADIUS"
        class="transition-colors duration-150"
      />

      <!-- Cursor cents readout -->
      <text
        ref="cursorTextEl"
        :x="STAIRCASE_WIDTH / 2 + CURSOR_RADIUS + 8"
        class="text-[10px] font-mono font-bold select-none"
      ></text>
    </svg>
  </div>
</template>

<style scoped>
@keyframes pulse-border {
  0%,
  100% {
    opacity: 0.6;
  }
  50% {
    opacity: 1;
  }
}

.popover-enter-active,
.popover-leave-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.popover-enter-from,
.popover-leave-to {
  opacity: 0;
  transform: scale(0.95) translateY(10px);
}
</style>
