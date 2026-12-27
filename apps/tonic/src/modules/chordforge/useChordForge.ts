import { ref, computed, watch } from 'vue';
import { Chord } from 'tonal';
import { SynthEngine, Note } from '@spectralsuite/core';
import {
  INSTRUMENT_TUNINGS,
  type InstrumentType,
  type TuningPreset,
  type Voicing,
  type VoicingNote
} from './tunings';

const VOICING_COLORS = ['#f43f5e', '#06b6d4', '#10b981'];

export function useChordForge() {
  const selectedInstrument = ref<InstrumentType>( 'guitar' );
  const selectedTuning = ref<TuningPreset>( 'standard' );
  const stringState = ref<Record<number, number | null>>( {} );

  const currentTuning = computed( () => {
    const tunings = INSTRUMENT_TUNINGS[selectedInstrument.value];
    return tunings?.[selectedTuning.value] || tunings?.standard || [];
  } );

  const availableTunings = computed( () => {
    return Object.keys( INSTRUMENT_TUNINGS[selectedInstrument.value] );
  } );

  const initStringState = () => {
    const tuning = currentTuning.value;
    if ( !tuning ) return;
    const newState: Record<number, number | null> = {};
    tuning.forEach( s => {
      newState[s.string] = null;
    } );
    stringState.value = newState;
  };

  watch( [selectedInstrument, selectedTuning], ( [newInst, _newTun], [oldInst, _oldTun] ) => {
    if ( !oldInst || newInst !== oldInst ) {
      initStringState();
    }

    if ( !availableTunings.value.includes( selectedTuning.value ) ) {
      selectedTuning.value = 'standard';
    }
  }, { immediate: true } );

  const getNoteAtFret = ( stringNum: number, fret: number ): string => {
    const tuning = currentTuning.value;
    if ( !tuning ) return '';
    const stringInfo = tuning.find( s => s.string === stringNum );
    if ( !stringInfo ) return '';

    const openNote = `${stringInfo.note}${stringInfo.octave}`;
    const openMidi = Note.midi( openNote );

    if ( openMidi !== null ) {
      const newNote = Note.fromMidi( openMidi + fret );
      return newNote || openNote;
    }

    return openNote;
  };

  const getPitchClass = ( noteWithOctave: string ): string => {
    return Note.pitchClass( noteWithOctave ) || '';
  };

  const selectedNotes = computed( () => {
    const noteObjects: { note: string; midi: number }[] = [];
    const tuning = currentTuning.value;
    if ( !tuning ) return [];

    for ( const string of tuning ) {
      const fret = stringState.value[string.string];
      if ( fret !== null && fret !== undefined ) {
        const noteName = getNoteAtFret( string.string, fret );
        const midi = Note.midi( noteName ) || 0;
        noteObjects.push( { note: noteName, midi } );
      }
    }

    noteObjects.sort( ( a, b ) => a.midi - b.midi );
    return noteObjects.map( n => n.note );
  } );

  const selectedPitchClasses = computed( () => {
    const classes = new Set<string>();
    selectedNotes.value.forEach( note => {
      const pc = getPitchClass( note );
      if ( pc ) classes.add( pc );
    } );
    return Array.from( classes );
  } );

  const detectedChord = computed( () => {
    const pitches = selectedPitchClasses.value;
    if ( pitches.length < 2 ) return '';

    const originalBass = pitches[0];
    const candidates: Array<{ name: string; root: string; quality: string }> = [];

    for ( let i = 0; i < pitches.length; i++ ) {
      const rotated = [...pitches.slice( i ), ...pitches.slice( 0, i )];
      const detections = Chord.detect( rotated );

      if ( detections.length > 0 ) {
        const name = detections[0]!;
        const rootMatch = name.match( /^[A-G](?:#|b)?/ );
        const root = rootMatch ? rootMatch[0] : rotated[0];
        candidates.push( { name, root: root!, quality: name } );
      }
    }

    if ( candidates.length === 0 ) {
      return `{${pitches.join( ', ' )}}`;
    }

    candidates.sort( ( a, b ) => a.name.length - b.name.length );

    const bestMatch = candidates[0];
    if ( !bestMatch ) return `{${pitches.join( ', ' )}}`;

    if ( bestMatch.root !== originalBass ) {
      return `${bestMatch.name}/${originalBass}`;
    }

    return bestMatch.name;
  } );

  const bassNote = computed( () => {
    if ( selectedNotes.value.length === 0 ) return '';
    const firstNote = selectedNotes.value[0];
    return firstNote ? getPitchClass( firstNote ) : '';
  } );

  const activeVoicings = ref<Set<number>>( new Set() );
  const appliedVoicing = ref<Voicing | null>( null );

  const handleFretClick = ( stringNum: number, fret: number ) => {
    const currentFret = stringState.value[stringNum];

    if ( currentFret === fret ) {
      stringState.value[stringNum] = null;
    } else {
      stringState.value[stringNum] = fret;
      const note = getNoteAtFret( stringNum, fret );
      const freq = Note.freq( note );
      console.log( `[ChordForge] Clicked String ${stringNum} Fret ${fret} -> ${note} (${freq}Hz)` );

      if ( freq ) {
        SynthEngine.getInstance().playNote( freq, 500, 0.3 );
      }
    }
  };

  const handleNutClick = ( stringNum: number ) => {
    const currentFret = stringState.value[stringNum];
    stringState.value[stringNum] = currentFret === null ? 0 : null;
  };

  const playChord = () => {
    if ( selectedNotes.value.length === 0 ) return;
    console.log( '[ChordForge] Strumming:', selectedNotes.value );

    const synth = SynthEngine.getInstance();
    const chordVol = Math.min( 0.3, 0.7 / selectedNotes.value.length );

    selectedNotes.value.forEach( ( note, idx ) => {
      const freq = Note.freq( note );
      if ( freq ) {
        setTimeout( () => synth.playNote( freq, 600, chordVol ), idx * 50 );
      }
    } );
  };

  const clearAll = () => {
    initStringState();
    activeVoicings.value = new Set();
    appliedVoicing.value = null;
  };

  const shiftFrets = ( delta: number ) => {
    const newState = { ...stringState.value };
    Object.keys( newState ).forEach( key => {
      const k = Number( key );
      const val = newState[k];
      if ( val !== null && val !== undefined && val >= 0 ) {
        const newVal = val + delta;
        if ( newVal >= 0 && newVal <= 24 ) {
          newState[k] = newVal;
        }
      }
    } );
    stringState.value = newState;
  };

  const suggestedVoicings = computed( () => {
    const pitchClasses = selectedPitchClasses.value;
    const tuning = currentTuning.value;
    if ( pitchClasses.length < 3 || !tuning ) return [];

    const voicings: Voicing[] = [];
    const zones = [0, 3, 5, 8, 10];
    const SPAN = 5;

    zones.forEach( ( startFret, zoneIdx ) => {
      if ( voicings.length >= 3 ) return;

      const currentNotes: VoicingNote[] = [];
      const endFret = startFret + SPAN;
      const coveredPitches = new Set<string>();

      for ( const s of tuning ) {
        const MAX_SEARCH_FRET = 15;
        for ( let f = startFret; f <= endFret; f++ ) {
          if ( f >= MAX_SEARCH_FRET ) continue;

          const noteName = getNoteAtFret( s.string, f );
          const pc = getPitchClass( noteName );

          if ( pitchClasses.includes( pc ) ) {
            currentNotes.push( { string: s.string, fret: f, note: noteName } );
            coveredPitches.add( pc );
            break;
          }
        }
      }

      const isComplete = pitchClasses.every( pc => coveredPitches.has( pc ) );

      if ( isComplete && currentNotes.length >= 3 ) {
        const isTwice = currentNotes.every( n => stringState.value[n.string] === n.fret );
        const isDuplicate = voicings.some( v =>
          v.notes.length === currentNotes.length &&
          v.notes.every( ( vn, i ) => vn.string === currentNotes[i]?.string && vn.fret === currentNotes[i]?.fret )
        );

        if ( !isTwice && !isDuplicate ) {
          const fretSignature = currentNotes.map( n => `${n.string}${n.fret}` ).join( '' );
          const stableId = ( zoneIdx + 1 ) * 1000 + fretSignature.length;
          const displayIdx = voicings.length + 1;

          voicings.push( {
            id: stableId,
            label: `Alt ${displayIdx}`,
            notes: currentNotes,
            color: VOICING_COLORS[( displayIdx - 1 ) % VOICING_COLORS.length] || '#ffffff'
          } );
        }
      }
    } );

    return voicings;
  } );

  const toggleVoicing = ( id: number ) => {
    const v = suggestedVoicings.value.find( v => v.id === id );
    if ( !v ) return;

    if ( activeVoicings.value.has( id ) ) {
      activeVoicings.value.delete( id );
      appliedVoicing.value = null;

      v.notes.forEach( n => {
        if ( stringState.value[n.string] === n.fret ) {
          stringState.value[n.string] = null;
        }
      } );
    } else {
      activeVoicings.value.clear();
      activeVoicings.value.add( id );
      appliedVoicing.value = { ...v, notes: [...v.notes] };

      v.notes.forEach( n => {
        stringState.value[n.string] = n.fret;
      } );
    }
  };

  const fretboardHighlights = computed( () => {
    const highlights: Array<{ string: number; fret: number; color?: string }> = [];

    if ( appliedVoicing.value && activeVoicings.value.has( appliedVoicing.value.id ) ) {
      appliedVoicing.value.notes.forEach( n => {
        highlights.push( { string: n.string, fret: n.fret, color: appliedVoicing.value!.color } );
      } );
    }

    return highlights;
  } );

  return {
    selectedInstrument,
    selectedTuning,
    stringState,
    availableTunings,
    selectedNotes,
    selectedPitchClasses,
    detectedChord,
    bassNote,
    activeVoicings,
    suggestedVoicings,
    fretboardHighlights,
    handleFretClick,
    handleNutClick,
    playChord,
    clearAll,
    shiftFrets,
    toggleVoicing
  };
}
