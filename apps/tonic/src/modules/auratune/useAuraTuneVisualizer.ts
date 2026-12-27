import { ref, computed, watch, onMounted, onUnmounted, onActivated, onDeactivated, type Ref } from 'vue';
import { useAudioEngine, Note, Interval } from '@spectralsuite/core';

export interface ReferenceString {
  name: string;
  octave: number;
}

export const REFERENCE_STRINGS: ReferenceString[] = [
  { name: 'E', octave: 2 }, // Low E
  { name: 'A', octave: 2 },
  { name: 'D', octave: 3 },
  { name: 'G', octave: 3 },
  { name: 'B', octave: 3 },
  { name: 'E', octave: 4 }  // High E
];

// PHYSICS CONSTANTS
// Tension: How hard the spring pulls to the target (Higher = Faster/Snappier)
const SPRING_TENSION = 0.08;
// Friction: Resistance to movement (Higher = Less overshoot/More heavy feel)
const SPRING_FRICTION = 0.82;

interface UseAuraTuneVisualizerOptions {
  cents: Ref<number | null>;
  clarity: Ref<number | null>;
  currentNote: Ref<string | null>;
  concertA: Ref<number>;
  isInitialized: Ref<boolean>;
  isDroneActive: Ref<boolean>;
  droneVolume: Ref<number>;
}

export function useAuraTuneVisualizer( options: UseAuraTuneVisualizerOptions ) {
  const {
    cents,
    clarity,
    currentNote,
    concertA,
    isInitialized,
    isDroneActive,
    droneVolume
  } = options;

  // Strobe Rendering
  const strobeCanvas = ref<HTMLCanvasElement | null>( null );
  const strobeAngle = ref( 0 );

  // Needle Physics State
  const needlePosition = ref( 0 );
  let needleVelocity = 0;
  const animTime = ref( performance.now() );
  let animationId: number;

  const startAnimation = () => {
    if ( animationId ) cancelAnimationFrame( animationId );

    const animate = () => {
      // 1. Strobe Logic
      if ( strobeCanvas.value && cents.value !== null && ( clarity.value ?? 0 ) > 0.8 ) {
        const ctx = strobeCanvas.value.getContext( '2d' );
        if ( ctx ) {
          const { width, height } = strobeCanvas.value;
          ctx.clearRect( 0, 0, width, height );

          const rotationSpeed = ( cents.value / 100 ) * 0.1;
          strobeAngle.value += rotationSpeed;

          ctx.save();
          ctx.translate( width / 2, height / 2 );
          ctx.rotate( strobeAngle.value );

          for ( let i = 0; i < 60; i++ ) {
            ctx.beginPath();
            ctx.rotate( ( Math.PI * 2 ) / 60 );
            ctx.moveTo( 0, -width / 2 + 10 );
            ctx.lineTo( 0, -width / 2 + 30 );
            ctx.strokeStyle = i % 5 === 0 ? '#38bdf8' : '#1e293b';
            ctx.lineWidth = i % 5 === 0 ? 4 : 2;
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // 2. Needle Physics Logic
      const target = ( typeof cents.value === 'number' && isFinite( cents.value ) ) ? cents.value : 0;

      if ( !isFinite( needlePosition.value ) || !isFinite( needleVelocity ) ) {
        needlePosition.value = 0;
        needleVelocity = 0;
      }

      const displacement = target - needlePosition.value;

      if ( isFinite( displacement ) ) {
        const force = displacement * SPRING_TENSION;
        needleVelocity += force;
        needleVelocity *= SPRING_FRICTION;
        needlePosition.value += needleVelocity;
      }

      animTime.value = performance.now();
      animationId = requestAnimationFrame( animate );
    };
    animate();
  };

  onMounted( startAnimation );
  onActivated( startAnimation );
  onUnmounted( () => cancelAnimationFrame( animationId ) );
  onDeactivated( () => cancelAnimationFrame( animationId ) );

  // Drone Logic (Simple Oscillator)
  let droneOsc: OscillatorNode | null = null;
  let droneGain: GainNode | null = null;

  watch( [isDroneActive, droneVolume, currentNote], () => {
    const context = useAudioEngine().getContext();
    if ( !context ) {
      console.warn( 'Drone Logic: No AudioContext' );
      return;
    }

    console.log( 'Drone Watcher:', { active: isDroneActive.value, vol: droneVolume.value, note: currentNote.value, init: isInitialized.value } );

    if ( !isDroneActive.value || !currentNote.value || !isInitialized.value ) {
      if ( droneGain ) droneGain.gain.setTargetAtTime( 0, context.currentTime, 0.1 );
      return;
    }

    if ( !droneOsc ) {
      console.log( 'Drone: Creating Oscillator' );
      droneOsc = context.createOscillator();
      droneGain = context.createGain();
      droneOsc.type = 'triangle';
      droneOsc.connect( droneGain );
      droneGain.connect( context.destination );
      droneGain.gain.value = 0;
      droneOsc.start();
    }

    const freq = Note.get( currentNote.value ).freq;
    if ( freq && droneOsc ) {
      droneOsc.frequency.setTargetAtTime( freq, context.currentTime, 0.1 );
      if ( droneGain ) {
        const targetVol = droneVolume.value * 0.2;
        console.log( 'Drone: Setting Gain', targetVol );
        droneGain.gain.setTargetAtTime( targetVol, context.currentTime, 0.1 );
      }
    }
  }, { immediate: true } );

  const toneQuality = computed( () => {
    if ( !clarity.value ) return 0;
    return Math.round( clarity.value * 100 );
  } );

  const toneQualityLabel = computed( () => {
    if ( toneQuality.value > 75 ) return 'Pure';
    if ( toneQuality.value > 60 ) return 'Rich';
    if ( toneQuality.value > 40 ) return 'Stable';
    return 'Unstable';
  } );

  const neighborNotes = computed( () => {
    if ( !currentNote.value ) return { prev: '', next: '' };
    try {
      const prev = Note.transpose( currentNote.value, Interval.fromSemitones( -1 ) );
      const next = Note.transpose( currentNote.value, Interval.fromSemitones( 1 ) );
      return { prev: Note.simplify( prev ), next: Note.simplify( next ) };
    } catch {
      return { prev: '', next: '' };
    }
  } );

  const gaugeRotation = computed( () => {
    const clamped = Math.max( -100, Math.min( 100, needlePosition.value ) );
    return clamped * ( 45 / 100 );
  } );

  const targetHz = computed( () => {
    if ( !currentNote.value ) return '';
    const freq = Note.get( currentNote.value ).freq;
    if ( freq ) {
      return ( freq * ( concertA.value / 440 ) ).toFixed( 1 );
    }
    return '';
  } );

  const playReferenceNote = ( noteName: string, octave: number ) => {
    const context = useAudioEngine().getContext();
    if ( !context ) return;

    if ( context.state === 'suspended' ) {
      context.resume();
    }

    const osc = context.createOscillator();
    const gain = context.createGain();

    osc.type = 'triangle';
    osc.connect( gain );
    gain.connect( context.destination );

    const freq = Note.get( `${noteName}${octave}` ).freq;
    if ( freq ) {
      osc.frequency.value = freq;
      gain.gain.setValueAtTime( 0, context.currentTime );
      gain.gain.linearRampToValueAtTime( 0.3, context.currentTime + 0.05 );
      gain.gain.exponentialRampToValueAtTime( 0.001, context.currentTime + 3.0 );

      osc.start();
      osc.stop( context.currentTime + 3.0 );
    }
  };

  return {
    strobeCanvas,
    needlePosition,
    animTime,
    toneQuality,
    toneQualityLabel,
    neighborNotes,
    gaugeRotation,
    targetHz,
    referenceStrings: REFERENCE_STRINGS,
    playReferenceNote
  };
}
