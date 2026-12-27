/**
 * useTonnetzState — Neo-Riemannian Transform & Selection Composable
 *
 * Encapsulates triad selection, P/L/R transforms, Harmonic Orbit sync,
 * and song database matching for TonnetzModule.
 *
 * @module modules/tonnetz/composables/useTonnetzState
 */

import { ref, computed, provide } from 'vue';
import {
  useAudioEngine,
  useHarmonicOrbit,
  type ScoredSuggestion,
  type SongEntry
} from '@spectralsuite/core';
import { useHarmonicTheory } from '../../../composables/useHarmonicTheory';
import { useSongDatabase } from '../../../composables/useSongDatabase';
import {
  HARMONIC_SELECTION_KEY,
  type HarmonicSelectionState
} from '../../../composables/harmonicKeys';

export function useTonnetzState( onReset?: () => void ) {
  const { activate, deactivate, isInitialized } = useAudioEngine();
  const harmonicOrbit = useHarmonicOrbit();
  const {
    playTriad,
    pitchClassName,
    pitchClassIndex,
    resolveOrbitTriad,
    PITCH_CLASSES
  } = useHarmonicTheory();

  const {
    trackMovement,
    isDatabaseReady,
    isImporting,
    importProgress,
    currentPath,
    chordHistory,
    initDatabase,
    getHybridSuggestions,
    removeChord,
    clearHistory
  } = useSongDatabase();

  const activeComparisonPath = ref<any[]>( [] );
  const suggestions = ref<ScoredSuggestion[]>( [] );
  const similarSongs = ref<{ song: SongEntry; score: number; matchedPath?: any[] }[]>( [] );
  const resolvedMetadata = ref<Record<string, any>>( {} );
  const hasSpotifyDevRestriction = ref( false );

  const centerNote = ref( 'C' );
  const selectedTriad = ref<string[]>( [] );
  const selectedTriadType = ref<'major' | 'minor'>( 'major' );
  const selectedRoot = ref( '' );
  const lastTransform = ref<string | null>( null );
  const transformAnimKey = ref( 0 );
  const activeTab = ref<'selection' | 'suggestions' | 'songs'>( 'selection' );

  const injectedKeyIdx = ref<number | null>( null );
  const injectedType = ref<'major' | 'minor' | 'dim' | 'ii' | 'iii' | 'vi'>( 'major' );
  const injectedActiveKeys = computed( () => useHarmonicTheory().activeKeys.value );
  const injectedTriadNotes = ref<string[]>( [] );

  provide( HARMONIC_SELECTION_KEY, {
    selectedKeyIdx: injectedKeyIdx,
    selectedType: injectedType,
    activeKeys: injectedActiveKeys,
    currentTriadNotes: injectedTriadNotes
  } as HarmonicSelectionState );

  const syncOrbitFromTriad = ( root: string, type: 'major' | 'minor' ) => {
    const targetPc = pitchClassIndex( root );
    const keys = harmonicOrbit.activeKeys.value;

    const idx = keys.findIndex( ( entry ) => {
      const candidate = type === 'major' ? entry.major : entry.vi.replace( /m$/, '' );
      return pitchClassIndex( candidate ) === targetPc;
    } );

    if ( idx >= 0 ) {
      harmonicOrbit.setSelectedKeyIdx( idx );
      harmonicOrbit.setSelectedType( type );
      injectedKeyIdx.value = idx;
      injectedType.value = type;
    }
  };

  /**
   * Sets the currently selected triad and plays its notes.
   */
  const selectTriad = async ( n1: string, n2: string, n3: string, type: 'major' | 'minor' ) => {
    selectedTriad.value = [n1, n2, n3];
    selectedTriadType.value = type;
    selectedRoot.value = n1;
    injectedTriadNotes.value = [n1, n2, n3];
    syncOrbitFromTriad( n1, type );

    playTriad( n1, type );

    const chordSymbol = `${n1}${type === 'minor' ? 'm' : ''}`;
    suggestions.value = await getHybridSuggestions( chordSymbol );

    const matches = await trackMovement( chordSymbol );
    similarSongs.value = matches;

    for ( const item of matches ) {
      if ( item.song.spotifyId && !resolvedMetadata.value[item.song.spotifyId] ) {
        useSongDatabase().resolveSongMetadata( item.song.spotifyId, item.song.id ).then( meta => {
          if ( meta ) {
            resolvedMetadata.value[item.song.spotifyId!] = meta;
          } else {
            hasSpotifyDevRestriction.value = true;
          }
        } );
      }
    }
  };

  const syncFromHarmonicOrbit = () => {
    const idx = harmonicOrbit.selectedKeyIdx.value;
    if ( idx === null ) return;

    const type = harmonicOrbit.selectedType.value;
    const key = harmonicOrbit.activeKeys.value[idx];
    const triad = resolveOrbitTriad( key, type );
    if ( !triad ) return;

    centerNote.value = triad.root;
    injectedKeyIdx.value = idx;
    injectedType.value = type;
    selectTriad( triad.notes[0], triad.notes[1], triad.notes[2], triad.type );
  };

  const handleEnter = () => {
    activate();
    initDatabase();
    syncFromHarmonicOrbit();
    console.log( 'TonnetzModule: Database status:', { isDatabaseReady: isDatabaseReady.value, isImporting: isImporting.value } );
  };

  const handleOrbitKeySelect = ( idx: number, type: 'major' | 'minor' = 'major' ) => {
    harmonicOrbit.setSelectedKeyIdx( idx );
    harmonicOrbit.setSelectedType( type );
    syncFromHarmonicOrbit();
  };

  /**
   * Applies Neo-Riemannian transform P (Parallel): C Major <-> C minor.
   */
  const applyP = () => {
    if ( selectedTriad.value.length !== 3 ) return;

    const root = selectedTriad.value[0]!;
    const fifth = selectedTriad.value[2]!;
    const rootPc = pitchClassIndex( root );

    if ( selectedTriadType.value === 'major' ) {
      const newThird = pitchClassName( rootPc + 3 );
      selectTriad( root, newThird, fifth, 'minor' );
    } else {
      const newThird = pitchClassName( rootPc + 4 );
      selectTriad( root, newThird, fifth, 'major' );
    }

    lastTransform.value = 'P';
    transformAnimKey.value++;
    centerNote.value = selectedTriad.value[0]!;
  };

  /**
   * Applies Neo-Riemannian transform L (Leading-tone exchange): C Major <-> E minor.
   */
  const applyL = () => {
    if ( selectedTriad.value.length !== 3 ) return;

    const root = selectedTriad.value[0]!;
    const third = selectedTriad.value[1]!;
    const fifth = selectedTriad.value[2]!;
    const rootPc = pitchClassIndex( root );

    if ( selectedTriadType.value === 'major' ) {
      const newRoot = pitchClassName( rootPc - 1 );
      selectTriad( newRoot, third, fifth, 'minor' );
    } else {
      const fifthPc = pitchClassIndex( fifth );
      const newFifth = pitchClassName( fifthPc + 1 );
      selectTriad( root, third, newFifth, 'major' );
    }

    lastTransform.value = 'L';
    transformAnimKey.value++;
    centerNote.value = selectedTriad.value[0]!;
  };

  /**
   * Applies Neo-Riemannian transform R (Relative): C Major <-> A minor.
   */
  const applyR = () => {
    if ( selectedTriad.value.length !== 3 ) return;

    const root = selectedTriad.value[0]!;
    const third = selectedTriad.value[1]!;
    const fifth = selectedTriad.value[2]!;
    const rootPc = pitchClassIndex( root );
    const fifthPc = pitchClassIndex( fifth );

    if ( selectedTriadType.value === 'major' ) {
      const newNote = pitchClassName( fifthPc + 2 );
      selectTriad( root, third, newNote, 'minor' );
    } else {
      const newNote = pitchClassName( rootPc - 2 );
      selectTriad( newNote, root, third, 'major' );
    }

    lastTransform.value = 'R';
    transformAnimKey.value++;
    centerNote.value = selectedTriad.value[0]!;
  };

  const handleNodeSelect = ( note: string ) => {
    const pc = pitchClassIndex( note );
    const third = pitchClassName( pc + 4 );
    const fifth = pitchClassName( pc + 7 );

    selectTriad( note, third, fifth, 'major' );
    centerNote.value = note;
  };

  const handleTriadSelect = ( notes: string[], type: 'major' | 'minor' ) => {
    if ( notes.length < 3 ) return;
    centerNote.value = notes[0] as string;
    selectTriad( notes[0] as string, notes[1] as string, notes[2] as string, type );
  };

  const resetLattice = () => {
    centerNote.value = 'C';
    selectedTriad.value = [];
    selectedRoot.value = '';
    suggestions.value = [];
    similarSongs.value = [];
    activeComparisonPath.value = [];
    lastTransform.value = null;
    activeTab.value = 'selection';
    clearHistory();
    onReset?.();
  };

  return {
    isInitialized,
    PITCH_CLASSES,
    isDatabaseReady,
    isImporting,
    importProgress,
    currentPath,
    chordHistory,
    removeChord,
    clearHistory,
    activeComparisonPath,
    suggestions,
    similarSongs,
    resolvedMetadata,
    hasSpotifyDevRestriction,
    centerNote,
    selectedTriad,
    selectedTriadType,
    selectedRoot,
    lastTransform,
    transformAnimKey,
    activeTab,
    handleEnter,
    deactivate,
    handleOrbitKeySelect,
    applyP,
    applyL,
    applyR,
    handleNodeSelect,
    handleTriadSelect,
    resetLattice
  };
}
