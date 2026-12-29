<script setup lang="ts">
/**
 * TonnetzLattice — Shared SVG Tonnetz Renderer
 *
 * Draws a hexagonal Tonnetz lattice where:
 *   - Moving RIGHT = +7 semitones (Perfect 5th)
 *   - Moving UP-RIGHT = +4 semitones (Major 3rd)
 *   - Moving DOWN-RIGHT = +3 semitones (minor 3rd)
 *
 * @module components/TonnetzLattice
 */

import { ref } from 'vue';
import type { TonnetzPoint } from '@spectralsuite/core';
import { useTonnetzGeometry } from '../composables/useTonnetzGeometry';

// ─── PROPS ──────────────────────────────────────────────────────────

const props = withDefaults( defineProps<{
  width?: number;
  height?: number;
  centerNote?: string;
  visibleRadius?: number;
  interactive?: boolean;
  highlightTriad?: string[];
  suggestedNotes?: string[];
  showTransformLabels?: boolean;
  path?: TonnetzPoint[];
  comparisonPath?: TonnetzPoint[];
}>(), {
  width: 600,
  height: 400,
  centerNote: 'C',
  visibleRadius: 2,
  interactive: true,
  highlightTriad: () => [],
  suggestedNotes: () => [],
  showTransformLabels: false,
  path: () => [],
  comparisonPath: () => []
} );

// ─── EMITS ──────────────────────────────────────────────────────────

const emit = defineEmits<{
  ( e: 'select-note', note: string ): void;
  ( e: 'select-triad', notes: string[], type: 'major' | 'minor' ): void;
}>();

// ─── ANIMATION & GEOMETRY ───────────────────────────────────────────

const hoveredNode = ref<string | null>( null );
const selectedAnimNode = ref<string | null>( null );
const animationKey = ref( 0 );

const {
  nodes,
  triangles,
  isFlipping,
  trianglePointsStr,
  getNodeFill,
  getNodeRadius,
  getFlipStyle,
  pathPoints,
  comparisonPathPoints
} = useTonnetzGeometry( props, hoveredNode );

// ─── INTERACTION HANDLERS ───────────────────────────────────────────

const handleNodeClick = ( note: string ) => {
  if ( !props.interactive ) return;
  selectedAnimNode.value = note;
  animationKey.value++;
  emit( 'select-note', note );
};

const handleTriadClick = ( notes: string[], type: 'major' | 'minor' ) => {
  if ( !props.interactive ) return;
  emit( 'select-triad', notes, type );
};
</script>

<template>
  <svg
    :viewBox="`0 0 ${width} ${height}`"
    :width="width"
    class="tonnetz-lattice select-none w-full h-auto max-w-full"
    :class="{ 'is-flipping': isFlipping, 'touch-none': interactive, 'touch-manipulation': !interactive }"
    preserveAspectRatio="xMidYMid meet"
  >
    <!-- SVG Filters for glow effects -->
    <defs>
      <filter id="tonnetz-glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="4" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      <filter id="tonnetz-glow-strong" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="8" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      <radialGradient id="ripple-gradient">
        <stop offset="0%" stop-color="rgba(129, 140, 248, 0.4)" />
        <stop offset="100%" stop-color="rgba(129, 140, 248, 0)" />
      </radialGradient>
    </defs>

    <!-- LAYER 1: Grid Lines -->
    <g class="tonnetz-edges" opacity="0.15">
      <template v-for=" ( tri, i ) in triangles " :key="'edge-' + i">
        <line
          :x1="tri.points[0]!.x" :y1="tri.points[0]!.y"
          :x2="tri.points[1]!.x" :y2="tri.points[1]!.y"
          stroke="white" stroke-width="1"
        />
        <line
          :x1="tri.points[1]!.x" :y1="tri.points[1]!.y"
          :x2="tri.points[2]!.x" :y2="tri.points[2]!.y"
          stroke="white" stroke-width="1"
        />
        <line
          :x1="tri.points[2]!.x" :y1="tri.points[2]!.y"
          :x2="tri.points[0]!.x" :y2="tri.points[0]!.y"
          stroke="white" stroke-width="1"
        />
      </template>
    </g>

    <!-- LAYER 2: Highlighted Triangle Fill -->
    <g class="tonnetz-triangles">
      <template v-for=" ( tri, i ) in triangles " :key="'tri-' + i">
        <polygon
          :points="trianglePointsStr( tri )"
          class="tonnetz-triangle-hit-area"
          :class="{ 'is-interactive': interactive }"
          @click="handleTriadClick( tri.notes, tri.type )"
        />
        <polygon
          v-if=" tri.isHighlighted "
          :points="trianglePointsStr( tri )"
          class="tonnetz-triangle-highlight"
          :class="{ 'is-major': tri.type === 'major', 'is-minor': tri.type === 'minor' }"
          filter="url(#tonnetz-glow-strong)"
        />
        <polygon
          v-if=" tri.isHighlighted "
          :points="trianglePointsStr( tri )"
          class="tonnetz-triangle-edge"
          :key="'edge-anim-' + animationKey"
        />
      </template>
    </g>

    <!-- LAYER 2.5: Harmonic Path -->
    <g class="tonnetz-path">
      <polyline
        v-if=" pathPoints.length > 0 "
        :points="pathPoints.map( p => `${p.x},${p.y}` ).join( ' ' )"
        fill="none"
        stroke="white"
        stroke-width="3"
        stroke-dasharray="1 6"
        stroke-linecap="round"
        class="drop-shadow-lg opacity-40 animate-in fade-in duration-700"
      />
      <polyline
        v-if=" comparisonPathPoints.length > 0 "
        :points="comparisonPathPoints.map( p => `${p.x},${p.y}` ).join( ' ' )"
        fill="none"
        stroke="#10b981"
        stroke-width="4"
        stroke-dasharray="4 8"
        stroke-linecap="round"
        class="drop-shadow-[0_0_8px_rgba(16,185,129,0.5)] opacity-60 animate-in fade-in slide-in-from-top-4 duration-500"
      />
    </g>

    <!-- LAYER 3: Nodes -->
    <g class="tonnetz-nodes">
      <g
        v-for=" node in nodes "
        :key="node.name + '-' + node.row + '-' + node.col"
        class="tonnetz-node-group"
        :class="{
          'is-highlighted': highlightTriad.includes( node.name ),
          'is-hovered': hoveredNode === node.name,
          'is-interactive': interactive,
          'is-selected-anim': selectedAnimNode === node.name
        }"
        :style="getFlipStyle( node )"
        @mouseenter="hoveredNode = node.name"
        @mouseleave="hoveredNode = null"
        @click="handleNodeClick( node.name )"
      >
        <circle
          v-if=" highlightTriad.includes( node.name ) || hoveredNode === node.name "
          :cx="node.x"
          :cy="node.y"
          :r="getNodeRadius( node.name ) + 6"
          class="tonnetz-node-glow"
          :class="{ 'glow-highlight': highlightTriad.includes( node.name ) }"
        />
        <circle
          :cx="node.x"
          :cy="node.y"
          :r="getNodeRadius( node.name )"
          :fill="getNodeFill( node.name )"
          class="tonnetz-node-circle"
          stroke="rgba(255,255,255,0.3)"
          stroke-width="1.5"
        />
        <text
          :x="node.x"
          :y="node.y"
          text-anchor="middle"
          dominant-baseline="central"
          class="tonnetz-node-label"
          :class="{ 'label-highlighted': highlightTriad.includes( node.name ) }"
        >
          {{ node.name }}
        </text>
      </g>
    </g>

    <!-- LAYER 4: Selection ripple animation -->
    <circle
      v-if=" selectedAnimNode "
      v-for=" node in nodes.filter( n => n.name === selectedAnimNode ) "
      :key="'ripple-' + animationKey + '-' + node.row"
      :cx="node.x"
      :cy="node.y"
      r="15"
      class="tonnetz-ripple"
      fill="url(#ripple-gradient)"
    />
  </svg>
</template>

<style scoped>
@reference "tailwindcss";

.tonnetz-node-group {
  transition: transform 0.4s ease-in-out, opacity 0.3s ease;
}

.tonnetz-node-group.is-interactive {
  cursor: pointer;
}

.tonnetz-node-circle {
  transition: all 0.2s ease-out;
  transform-box: fill-box;
  transform-origin: center;
}

.tonnetz-node-group.is-hovered .tonnetz-node-circle {
  stroke: rgba(129, 140, 248, 0.6);
  stroke-width: 2;
}

.tonnetz-node-group.is-highlighted .tonnetz-node-circle {
  stroke: #818cf8;
  stroke-width: 2.5;
}

.tonnetz-node-label {
  fill: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 800;
  transition: all 0.2s ease-out;
  pointer-events: none;
}

.tonnetz-node-label.label-highlighted {
  fill: white;
  font-size: 15px;
}

.tonnetz-node-glow {
  fill: rgba(129, 140, 248, 0.1);
  animation: glow-pulse 2s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: center;
}

.tonnetz-node-glow.glow-highlight {
  fill: rgba(129, 140, 248, 0.2);
}

@keyframes glow-pulse {
  0%, 100% {
    opacity: 0.6;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.1);
  }
}

.tonnetz-triangle-highlight {
  fill: rgba(129, 140, 248, 0.12);
  animation: triangle-fill-in 0.5s ease-out forwards,
    triangle-shimmer 3s ease-in-out 0.5s infinite;
}

.tonnetz-triangle-highlight.is-major {
  fill: rgba(129, 140, 248, 0.15);
}

.tonnetz-triangle-highlight.is-minor {
  fill: rgba(244, 63, 94, 0.12);
}

@keyframes triangle-fill-in {
  from { fill-opacity: 0; }
  to { fill-opacity: 1; }
}

.tonnetz-triangle-edge {
  fill: none;
  stroke: #818cf8;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 500;
  stroke-dashoffset: 500;
  animation: edge-draw-on 0.6s ease-out 0.1s forwards;
}

@keyframes edge-draw-on {
  to { stroke-dashoffset: 0; }
}

.tonnetz-ripple {
  pointer-events: none;
  animation: ripple-expand 0.6s ease-out forwards;
}

@keyframes ripple-expand {
  from { r: 15; opacity: 0.6; }
  to { r: 45; opacity: 0; }
}

@keyframes triangle-shimmer {
  0%, 100% { fill-opacity: 0.8; }
  50% { fill-opacity: 1; }
}

.tonnetz-node-group.is-selected-anim .tonnetz-node-circle {
  animation: node-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

@keyframes node-pop {
  0% { transform: scale(1); }
  40% { transform: scale(1.4); }
  100% { transform: scale(1); }
}

.tonnetz-lattice.is-flipping .tonnetz-edges {
  opacity: 0 !important;
  transition: opacity 0.15s ease;
}

.tonnetz-lattice.is-flipping .tonnetz-triangles {
  opacity: 0;
  transition: opacity 0.15s ease;
}

.tonnetz-edges,
.tonnetz-triangles {
  transition: opacity 0.3s ease 0.3s;
}

.tonnetz-triangle-hit-area {
  fill: transparent;
  stroke: transparent;
  pointer-events: none;
  transition: fill 0.2s ease;
}

.tonnetz-triangle-hit-area.is-interactive {
  pointer-events: all;
  cursor: pointer;
}

.tonnetz-triangle-hit-area.is-interactive:hover {
  fill: rgba(255, 255, 255, 0.05);
}
</style>
