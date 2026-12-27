import { computed } from 'vue';
import { Note } from 'tonal';

// ============================================================================
// INSTRUMENT & TUNING CONFIGURATIONS
// ============================================================================

export type InstrumentType = 'guitar' | 'bass' | 'bass5';
export type TuningPreset = 'standard' | 'dropD' | 'openG' | 'halfStepDown' | 'dadgad';

export interface StringConfig {
  string: number;
  note: string;
  octave: number;
  label: string;
}

export interface FretboardLogicProps {
  instrument: InstrumentType;
  tuningPreset: TuningPreset;
  frets?: number;
  selectedFrets: Record<number, number | null>;
  highlights?: Array<{ string: number; fret: number; color?: string }>;
  activeNotes?: string[];
  highlightNotes?: string[];
  highlightColor?: string;
  highlightColorMap?: Record<number, string>;
  labels: Record<string, string>;
  fretRange?: [number, number];
  zoomToRange?: boolean;
  playbackNote?: string;
  numFrets?: number;
}

export const INSTRUMENT_CONFIGS: Record<InstrumentType, {
  defaultFrets: number;
  tunings: Record<string, StringConfig[]>;
}> = {
  guitar: {
    defaultFrets: 24,
    tunings: {
      standard: [
        { string: 1, note: 'E', octave: 4, label: 'e' },
        { string: 2, note: 'B', octave: 3, label: 'B' },
        { string: 3, note: 'G', octave: 3, label: 'G' },
        { string: 4, note: 'D', octave: 3, label: 'D' },
        { string: 5, note: 'A', octave: 2, label: 'A' },
        { string: 6, note: 'E', octave: 2, label: 'E' }
      ],
      dropD: [
        { string: 1, note: 'E', octave: 4, label: 'e' },
        { string: 2, note: 'B', octave: 3, label: 'B' },
        { string: 3, note: 'G', octave: 3, label: 'G' },
        { string: 4, note: 'D', octave: 3, label: 'D' },
        { string: 5, note: 'A', octave: 2, label: 'A' },
        { string: 6, note: 'D', octave: 2, label: 'D' }
      ],
      openG: [
        { string: 1, note: 'D', octave: 4, label: 'd' },
        { string: 2, note: 'B', octave: 3, label: 'B' },
        { string: 3, note: 'G', octave: 3, label: 'G' },
        { string: 4, note: 'D', octave: 3, label: 'D' },
        { string: 5, note: 'G', octave: 2, label: 'G' },
        { string: 6, note: 'D', octave: 2, label: 'D' }
      ],
      halfStepDown: [
        { string: 1, note: 'Eb', octave: 4, label: 'eb' },
        { string: 2, note: 'Bb', octave: 3, label: 'Bb' },
        { string: 3, note: 'Gb', octave: 3, label: 'Gb' },
        { string: 4, note: 'Db', octave: 3, label: 'Db' },
        { string: 5, note: 'Ab', octave: 2, label: 'Ab' },
        { string: 6, note: 'Eb', octave: 2, label: 'Eb' }
      ],
      dadgad: [
        { string: 1, note: 'D', octave: 4, label: 'd' },
        { string: 2, note: 'A', octave: 3, label: 'A' },
        { string: 3, note: 'G', octave: 3, label: 'G' },
        { string: 4, note: 'D', octave: 3, label: 'D' },
        { string: 5, note: 'A', octave: 2, label: 'A' },
        { string: 6, note: 'D', octave: 2, label: 'D' }
      ]
    }
  },
  bass: {
    defaultFrets: 20,
    tunings: {
      standard: [
        { string: 1, note: 'G', octave: 2, label: 'G' },
        { string: 2, note: 'D', octave: 2, label: 'D' },
        { string: 3, note: 'A', octave: 1, label: 'A' },
        { string: 4, note: 'E', octave: 1, label: 'E' }
      ],
      dropD: [
        { string: 1, note: 'G', octave: 2, label: 'G' },
        { string: 2, note: 'D', octave: 2, label: 'D' },
        { string: 3, note: 'A', octave: 1, label: 'A' },
        { string: 4, note: 'D', octave: 1, label: 'D' }
      ]
    }
  },
  bass5: {
    defaultFrets: 20,
    tunings: {
      standard: [
        { string: 1, note: 'G', octave: 2, label: 'G' },
        { string: 2, note: 'D', octave: 2, label: 'D' },
        { string: 3, note: 'A', octave: 1, label: 'A' },
        { string: 4, note: 'E', octave: 1, label: 'E' },
        { string: 5, note: 'B', octave: 0, label: 'B' }
      ]
    }
  }
};

export const FRETBOARD_WIDTH = 800;
export const NUT_WIDTH = 40;
export const STRING_SPACING = 30;
export const FIRST_STRING_Y = 25;

/**
 * Fretboard note, chord, scale, and SVG geometry calculation helpers.
 */
export function useFretboardLogic ( props: FretboardLogicProps ) {
  const instrumentConfig = computed( () => INSTRUMENT_CONFIGS[props.instrument] );

  const currentTuning = computed( () => {
    const config = instrumentConfig.value;
    const tuning = config.tunings[props.tuningPreset];
    return tuning || config.tunings.standard || [];
  } );

  const fretCount = computed( () => {
    return props.frets ?? props.numFrets ?? instrumentConfig.value.defaultFrets;
  } );

  const stringCount = computed( () => currentTuning.value?.length || 6 );

  const activeChromas = computed( () => {
    const notes = props.activeNotes || [];
    const chromas = notes
      .map( n => Note.get( n ).pc )
      .filter( ( pc ): pc is string => !!pc )
      .map( pc => Note.chroma( pc ) )
      .filter( ( c ): c is number => c !== undefined && c !== null );
    return new Set( chromas );
  } );

  const highlightChromas = computed( () => {
    const notes = props.highlightNotes || [];
    const chromas = notes
      .map( n => Note.get( n ).pc )
      .filter( ( pc ): pc is string => !!pc )
      .map( pc => Note.chroma( pc ) )
      .filter( ( c ): c is number => c !== undefined && c !== null );
    return new Set( chromas );
  } );

  const getLabel = ( noteName: string ) => {
    const chroma = Note.chroma( noteName );
    const labelKey = Object.keys( props.labels ).find( k => Note.chroma( k ) === chroma );
    return ( labelKey && props.labels[labelKey] ) ? props.labels[labelKey] : Note.pitchClass( noteName );
  };

  const FRETBOARD_HEIGHT = computed( () => {
    return FIRST_STRING_Y + ( stringCount.value - 1 ) * STRING_SPACING + 30;
  } );

  const fretMarkers = computed( () => {
    const markers = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
    return markers.filter( f => f <= fretCount.value );
  } );

  const fretLabels = computed( () => {
    const labels = [1, 3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
    return labels.filter( f => f <= fretCount.value );
  } );

  const dynamicViewBox = computed( () => {
    if ( props.zoomToRange && props.fretRange ) {
      const [min, max] = props.fretRange;
      const fretWidth = ( FRETBOARD_WIDTH - NUT_WIDTH ) / fretCount.value;

      const targetMin = min - 1;
      const targetMax = max + 1;

      let startX = 0;
      if ( targetMin <= 1 ) {
        startX = 0;
      } else {
        startX = NUT_WIDTH + ( ( targetMin - 1 ) * fretWidth ) - 10;
      }

      let endX = NUT_WIDTH + ( targetMax * fretWidth ) + 10;
      if ( endX > FRETBOARD_WIDTH ) endX = FRETBOARD_WIDTH;

      const vWidth = endX - startX;
      return `${startX} 0 ${vWidth} ${FRETBOARD_HEIGHT.value}`;
    }

    return `0 0 ${FRETBOARD_WIDTH} ${FRETBOARD_HEIGHT.value}`;
  } );

  const getNoteAtFret = ( stringNum: number, fret: number ): string => {
    const tuning = currentTuning.value;
    if ( !tuning ) return '';
    const stringInfo = tuning.find( s => s.string === stringNum );
    if ( !stringInfo ) return '';

    const openNote = `${stringInfo.note}${stringInfo.octave}`;
    const openMidi = Note.midi( openNote );

    if ( openMidi !== null ) {
      return Note.fromMidi( openMidi + fret ) || openNote;
    }

    return openNote;
  };

  const isInsideRange = ( fret: number ) => {
    if ( !props.fretRange ) return true;
    const [min, max] = props.fretRange;
    return fret >= min && fret <= max;
  };

  const getHighlightStyle = ( stringNum: number, fret: number ) => {
    const note = getNoteAtFret( stringNum, fret );
    const chroma = Note.chroma( note );

    if ( props.playbackNote && Note.chroma( props.playbackNote ) === chroma && isInsideRange( fret ) ) {
      return {
        classes: 'fill-amber-400 stroke-amber-100',
        style: { filter: 'url(#glow-amber)' }
      };
    }

    const manual = props.highlights?.find( h => h.string === stringNum && h.fret === fret );
    if ( manual ) {
      const isHex = manual.color?.startsWith( '#' );
      return {
        classes: isHex ? 'stroke-white/50' : ( manual.color || 'fill-indigo-500/50 stroke-indigo-300/50' ),
        style: isHex ? { fill: manual.color } : {}
      };
    }

    if ( props.selectedFrets[stringNum] === fret ) {
      return {
        classes: 'fill-amber-500 stroke-amber-200',
        style: {}
      };
    }

    if ( activeChromas.value.has( chroma ) ) {
      return {
        classes: 'fill-sky-500 stroke-sky-200',
        style: { filter: 'url(#glow-sky)' }
      };
    }

    if ( highlightChromas.value.has( chroma ) && isInsideRange( fret ) ) {
      if ( props.highlightColorMap && props.highlightColorMap[chroma] ) {
        const specificColor = props.highlightColorMap[chroma];
        return {
          classes: '',
          style: { fill: specificColor, stroke: specificColor }
        };
      }

      return {
        classes: props.highlightColor ? '' : 'fill-emerald-600 stroke-emerald-300',
        style: props.highlightColor ? { fill: props.highlightColor, stroke: props.highlightColor } : {}
      };
    }

    return null;
  };

  const getFretX = ( fret: number ): number => {
    if ( fret === 0 ) return NUT_WIDTH / 2;
    const fretWidth = ( FRETBOARD_WIDTH - NUT_WIDTH ) / fretCount.value;
    return NUT_WIDTH + ( fret - 0.5 ) * fretWidth;
  };

  const getStringY = ( stringNum: number ): number => {
    const tuning = currentTuning.value;
    if ( !tuning ) return FIRST_STRING_Y;
    const stringIndex = tuning.findIndex( s => s.string === stringNum );
    if ( stringIndex === -1 ) return FIRST_STRING_Y;
    return FIRST_STRING_Y + stringIndex * STRING_SPACING;
  };

  return {
    instrumentConfig,
    currentTuning,
    fretCount,
    stringCount,
    activeChromas,
    highlightChromas,
    getLabel,
    FRETBOARD_HEIGHT,
    fretMarkers,
    fretLabels,
    dynamicViewBox,
    getNoteAtFret,
    isInsideRange,
    getHighlightStyle,
    getFretX,
    getStringY
  };
}
