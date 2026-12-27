export type InstrumentType = 'guitar' | 'bass' | 'bass5';
export type TuningPreset = 'standard' | 'dropD' | 'openG' | 'halfStepDown' | 'dadgad';

export interface StringConfig {
  string: number;
  note: string;
  octave: number;
}

export interface VoicingNote {
  string: number;
  fret: number;
  note: string;
}

export interface Voicing {
  id: number;
  label: string;
  notes: VoicingNote[];
  color: string;
}

/**
 * Tunings for each instrument.
 * This must stay in sync with Fretboard.vue.
 */
export const INSTRUMENT_TUNINGS: Record<InstrumentType, Record<string, StringConfig[]>> = {
  guitar: {
    standard: [
      { string: 1, note: 'E', octave: 4 },
      { string: 2, note: 'B', octave: 3 },
      { string: 3, note: 'G', octave: 3 },
      { string: 4, note: 'D', octave: 3 },
      { string: 5, note: 'A', octave: 2 },
      { string: 6, note: 'E', octave: 2 }
    ],
    dropD: [
      { string: 1, note: 'E', octave: 4 },
      { string: 2, note: 'B', octave: 3 },
      { string: 3, note: 'G', octave: 3 },
      { string: 4, note: 'D', octave: 3 },
      { string: 5, note: 'A', octave: 2 },
      { string: 6, note: 'D', octave: 2 }
    ],
    openG: [
      { string: 1, note: 'D', octave: 4 },
      { string: 2, note: 'B', octave: 3 },
      { string: 3, note: 'G', octave: 3 },
      { string: 4, note: 'D', octave: 3 },
      { string: 5, note: 'G', octave: 2 },
      { string: 6, note: 'D', octave: 2 }
    ],
    halfStepDown: [
      { string: 1, note: 'Eb', octave: 4 },
      { string: 2, note: 'Bb', octave: 3 },
      { string: 3, note: 'Gb', octave: 3 },
      { string: 4, note: 'Db', octave: 3 },
      { string: 5, note: 'Ab', octave: 2 },
      { string: 6, note: 'Eb', octave: 2 }
    ],
    dadgad: [
      { string: 1, note: 'D', octave: 4 },
      { string: 2, note: 'A', octave: 3 },
      { string: 3, note: 'G', octave: 3 },
      { string: 4, note: 'D', octave: 3 },
      { string: 5, note: 'A', octave: 2 },
      { string: 6, note: 'D', octave: 2 }
    ]
  },
  bass: {
    standard: [
      { string: 1, note: 'G', octave: 2 },
      { string: 2, note: 'D', octave: 2 },
      { string: 3, note: 'A', octave: 1 },
      { string: 4, note: 'E', octave: 1 }
    ],
    dropD: [
      { string: 1, note: 'G', octave: 2 },
      { string: 2, note: 'D', octave: 2 },
      { string: 3, note: 'A', octave: 1 },
      { string: 4, note: 'D', octave: 1 }
    ]
  },
  bass5: {
    standard: [
      { string: 1, note: 'G', octave: 2 },
      { string: 2, note: 'D', octave: 2 },
      { string: 3, note: 'A', octave: 1 },
      { string: 4, note: 'E', octave: 1 },
      { string: 5, note: 'B', octave: 0 }
    ]
  }
};

export const TUNING_LABELS: Record<string, string> = {
  standard: 'Standard',
  dropD: 'Drop D',
  openG: 'Open G',
  halfStepDown: '½ Step Down',
  dadgad: 'DADGAD'
};

export const INSTRUMENT_LABELS: Record<InstrumentType, string> = {
  guitar: '🎸 Guitar',
  bass: '🎸 Bass (4)',
  bass5: '🎸 Bass (5)'
};
