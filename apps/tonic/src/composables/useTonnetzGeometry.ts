/**
 * useTonnetzGeometry — Lattice Geometry, Triangle Detection, FLIP Animation & Path Unwrapping
 *
 * Encapsulates all mathematical and layout calculations for TonnetzLattice.vue:
 *   - Hexagonal/triangular node grid generation
 *   - Major (▲) and Minor (▼) triad triangle detection
 *   - Toroidal path unwrapping for harmonic progression overlays
 *   - FLIP + ripple wave re-centering animation state
 *
 * @module composables/useTonnetzGeometry
 */

import { computed, ref, watch, nextTick, onMounted, type Ref } from 'vue';
import { useHarmonicTheory } from './useHarmonicTheory';
import type { TonnetzPoint } from '@spectralsuite/core';

export const COL_SPACING = 70;
export const ROW_SPACING = COL_SPACING * Math.sin( Math.PI / 3 ); // ≈ 60.62

export interface TonnetzNode {
  name: string;
  x: number;
  y: number;
  row: number;
  col: number;
  pc: number;
}

export interface TonnetzTriangle {
  notes: string[];
  points: Array<{ x: number; y: number }>;
  type: 'major' | 'minor';
  isHighlighted: boolean;
}

export interface TonnetzGeometryProps {
  width: number;
  height: number;
  centerNote: string;
  visibleRadius: number;
  interactive: boolean;
  highlightTriad: string[];
  suggestedNotes: string[];
  path: TonnetzPoint[];
  comparisonPath: TonnetzPoint[];
}

export function useTonnetzGeometry(
  props: TonnetzGeometryProps,
  hoveredNode: Ref<string | null>
) {
  const { pitchClassName, pitchClassIndex } = useHarmonicTheory();

  /**
   * Generates all visible nodes on the Tonnetz lattice.
   * Each ROW shift = +3 semitones (m3), each COLUMN shift = +7 semitones (P5).
   */
  const nodes = computed<TonnetzNode[]>( () => {
    const result: TonnetzNode[] = [];
    const centerPc = pitchClassIndex( props.centerNote );
    const cx = props.width / 2;
    const cy = props.height / 2;
    const radius = props.visibleRadius;

    for ( let row = -radius; row <= radius; row++ ) {
      for ( let col = -radius; col <= radius; col++ ) {
        const pc = ( ( centerPc + col * 7 + row * 3 ) % 12 + 12 ) % 12;
        const x = cx + ( col * COL_SPACING ) + ( row * COL_SPACING * 0.5 );
        const y = cy + ( row * ROW_SPACING );

        result.push( {
          name: pitchClassName( pc ),
          x,
          y,
          row: row + radius,
          col: col + radius,
          pc
        } );
      }
    }

    return result;
  } );

  /**
   * Generates all visible Major (▲) and Minor (▼) triad triangles from the node grid.
   */
  const triangles = computed<TonnetzTriangle[]>( () => {
    const result: TonnetzTriangle[] = [];
    const nodeMap = new Map<string, TonnetzNode>();

    for ( const node of nodes.value ) {
      nodeMap.set( `${node.row},${node.col}`, node );
    }

    const radius = props.visibleRadius;
    const gridSize = radius * 2 + 1;
    const highlightSet = new Set( props.highlightTriad );

    for ( let row = 0; row < gridSize; row++ ) {
      for ( let col = 0; col < gridSize - 1; col++ ) {
        const a = nodeMap.get( `${row},${col}` );
        const b = nodeMap.get( `${row},${col + 1}` );

        // ▼ Downward triangle: Minor triad
        const cDown = nodeMap.get( `${row + 1},${col}` );
        if ( a && b && cDown ) {
          const notes = [a.name, b.name, cDown.name];
          result.push( {
            notes,
            points: [{ x: a.x, y: a.y }, { x: b.x, y: b.y }, { x: cDown.x, y: cDown.y }],
            type: 'minor',
            isHighlighted: notes.every( n => highlightSet.has( n ) )
          } );
        }

        // ▲ Upward triangle: Major triad
        const cUp = nodeMap.get( `${row - 1},${col + 1}` );
        if ( a && b && cUp ) {
          const notes = [a.name, b.name, cUp.name];
          result.push( {
            notes,
            points: [{ x: a.x, y: a.y }, { x: b.x, y: b.y }, { x: cUp.x, y: cUp.y }],
            type: 'major',
            isHighlighted: notes.every( n => highlightSet.has( n ) )
          } );
        }
      }
    }

    return result;
  } );

  const trianglePointsStr = ( tri: TonnetzTriangle ): string => {
    return tri.points.map( p => `${p.x},${p.y}` ).join( ' ' );
  };

  const getNodeFill = ( name: string ): string => {
    const isHighlighted = props.highlightTriad.includes( name );
    const isSuggested = props.suggestedNotes?.includes( name );
    const isHovered = hoveredNode.value === name;

    if ( isHighlighted ) return '#818cf8';
    if ( isSuggested ) return 'rgba(167, 139, 250, 0.4)';
    if ( isHovered ) return 'rgba(129, 140, 248, 0.6)';
    return 'rgba(255, 255, 255, 0.15)';
  };

  const getNodeRadius = ( name: string ): number => {
    const isHighlighted = props.highlightTriad.includes( name );
    const isSuggested = props.suggestedNotes?.includes( name );
    if ( isHighlighted ) return 18;
    if ( isSuggested ) return 15;
    if ( hoveredNode.value === name ) return 16;
    return 13;
  };

  // ─── FLIP + RIPPLE WAVE ANIMATION ─────────────────────────────────

  let prevSnapshot: Map<string, Array<{ x: number; y: number }>> = new Map();
  const isFlipping = ref( false );
  const flipStyles = ref<Record<string, Record<string, string>>>( {} );

  const nodeKey = ( node: TonnetzNode ): string => `${node.name}-${node.row}-${node.col}`;

  const getFlipStyle = ( node: TonnetzNode ): Record<string, string> => {
    if ( !isFlipping.value ) return {};
    return flipStyles.value[nodeKey( node )] || {};
  };

  const snapshotPositions = () => {
    prevSnapshot = new Map();
    for ( const node of nodes.value ) {
      if ( !prevSnapshot.has( node.name ) ) {
        prevSnapshot.set( node.name, [] );
      }
      prevSnapshot.get( node.name )!.push( { x: node.x, y: node.y } );
    }
  };

  onMounted( () => snapshotPositions() );

  watch( () => props.centerNote, async ( newVal, oldVal ) => {
    if ( !oldVal || newVal === oldVal || !props.interactive ) return;

    const cx = props.width / 2;
    const cy = props.height / 2;
    const styles: Record<string, Record<string, string>> = {};
    const distances: Record<string, number> = {};

    for ( const node of nodes.value ) {
      const key = nodeKey( node );
      const oldPositions = prevSnapshot.get( node.name );

      if ( oldPositions && oldPositions.length > 0 ) {
        let bestOld = oldPositions[0]!;
        let bestDist = Infinity;
        for ( const op of oldPositions ) {
          const d = Math.sqrt( ( op.x - node.x ) ** 2 + ( op.y - node.y ) ** 2 );
          if ( d < bestDist ) {
            bestDist = d;
            bestOld = op;
          }
        }

        const dx = bestOld.x - node.x;
        const dy = bestOld.y - node.y;
        const distFromCenter = Math.sqrt( ( node.x - cx ) ** 2 + ( node.y - cy ) ** 2 );

        styles[key] = {
          transform: `translate(${dx}px, ${dy}px)`,
          transition: 'none',
          opacity: '1'
        };
        distances[key] = distFromCenter;
      } else {
        styles[key] = {
          transform: 'scale(0.5)',
          transition: 'none',
          opacity: '0'
        };
        distances[key] = Math.sqrt( ( node.x - cx ) ** 2 + ( node.y - cy ) ** 2 );
      }
    }

    isFlipping.value = true;
    flipStyles.value = styles;
    await nextTick();

    requestAnimationFrame( () => {
      const maxDist = Math.max( props.width, props.height ) * 0.6;
      const playStyles: Record<string, Record<string, string>> = {};

      for ( const node of nodes.value ) {
        const key = nodeKey( node );
        const dist = distances[key] ?? 0;
        const delay = Math.round( ( dist / maxDist ) * 150 );

        playStyles[key] = {
          transform: 'translate(0, 0) scale(1)',
          transition: `transform 0.45s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, opacity 0.3s ease ${delay}ms`,
          opacity: '1'
        };
      }

      flipStyles.value = playStyles;

      setTimeout( () => {
        isFlipping.value = false;
        flipStyles.value = {};
        snapshotPositions();
      }, 650 );
    } );
  } );

  // ─── PATH RENDERING (TOROIDAL UNWRAP) ─────────────────────────────

  /**
   * Finds the visually shortest path between TonnetzPoints on a 3x4 toroidal grid.
   */
  function unwrapPath( path: TonnetzPoint[] ) {
    if ( path.length < 2 ) return [];

    const visualPoints: { x: number; y: number }[] = [];
    const cx = props.width / 2;
    const cy = props.height / 2;
    visualPoints.push( { x: cx, y: cy } );

    let walkerCol = 0;
    let walkerRow = 0;

    for ( let i = path.length - 1; i > 0; i-- ) {
      const curr = path[i]!;
      const prev = path[i - 1]!;
      const dX = prev.x - curr.x;
      const dY = prev.y - curr.y;

      let bestDX = dX;
      let bestDY = dY;
      let minDist = Infinity;

      for ( let n = -1; n <= 1; n++ ) {
        for ( let m = -1; m <= 1; m++ ) {
          const candidateDX = dX + ( n * 3 );
          const candidateDY = dY + ( n * 1 ) + ( m * 4 );
          const visualX = candidateDX * COL_SPACING + candidateDY * COL_SPACING * 0.5;
          const visualY = candidateDY * ROW_SPACING;
          const dist = Math.sqrt( visualX * visualX + visualY * visualY );

          if ( dist < minDist ) {
            minDist = dist;
            bestDX = candidateDX;
            bestDY = candidateDY;
          }
        }
      }

      walkerCol += bestDX;
      walkerRow += bestDY;
      visualPoints.push( {
        x: cx + ( walkerCol * COL_SPACING ) + ( walkerRow * COL_SPACING * 0.5 ),
        y: cy + ( walkerRow * ROW_SPACING )
      } );
    }

    return visualPoints;
  }

  const pathPoints = computed( () => unwrapPath( props.path ) );
  const comparisonPathPoints = computed( () => unwrapPath( props.comparisonPath || [] ) );

  return {
    nodes,
    triangles,
    isFlipping,
    trianglePointsStr,
    getNodeFill,
    getNodeRadius,
    getFlipStyle,
    pathPoints,
    comparisonPathPoints
  };
}
