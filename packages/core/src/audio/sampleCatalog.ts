/**
 * Instrument sample catalog types and registry for SampleManager.
 */

/**
 * Describes a single instrument available from the CDN.
 *
 * Think of this as a "catalog entry" — it tells the app where to find
 * the samples and what notes are available, but doesn't hold any audio data.
 */
export interface InstrumentInfo {
  /** Unique machine-readable identifier, e.g. 'piano', 'guitar-acoustic' */
  id: string;

  /** Human-readable name shown in the UI, e.g. 'Grand Piano' */
  name: string;

  /** Emoji icon for visual identification */
  icon: string;

  /**
   * CDN base URL where the sample files live.
   * Individual note files are appended to this, e.g. `${baseUrl}/C3.mp3`
   */
  baseUrl: string;

  /**
   * File extension of the samples on the CDN (e.g. 'mp3', 'ogg').
   * Different CDN sources use different formats.
   */
  format: string;

  /**
   * The note names available from this instrument's CDN.
   * We don't download every single note — just enough to cover the keyboard
   * with small pitch-shifts between them.
   *
   * e.g. ['C3', 'Eb3', 'Gb3', 'A3', 'C4', 'Eb4', 'Gb4', 'A4']
   */
  availableNotes: string[];

  /** Attribution text required by the sample's license */
  attribution: string;
}

/**
 * The catalog of instruments we know how to fetch from CDN.
 *
 * Each entry defines the CDN URL pattern and which notes to download.
 * We sample every 3 semitones (minor 3rd intervals) across 2 octaves.
 * This gives us 8 samples per instrument — enough for excellent coverage
 * with pitch-shifting of at most ±1.5 semitones.
 */
export const INSTRUMENT_REGISTRY: InstrumentInfo[] = [
  {
    id: 'piano',
    name: 'Grand Piano',
    icon: '🎹',
    baseUrl: 'https://tonejs.github.io/audio/salamander',
    format: 'mp3',
    // Salamander piano samples use note names like 'A3.mp3', 'C4.mp3'
    availableNotes: ['C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4'],
    attribution: 'Salamander Grand Piano by Alexander Holm (CC BY 3.0)'
  },
  {
    id: 'guitar-acoustic',
    name: 'Acoustic Guitar',
    icon: '🎸',
    baseUrl: 'https://cdn.jsdelivr.net/gh/nbrosowsky/tonejs-instruments@master/samples/guitar-acoustic',
    format: 'mp3',
    availableNotes: ['C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4'],
    attribution: 'Acoustic Guitar samples (CC BY 3.0)'
  },
  {
    id: 'harmonium',
    name: 'Harmonium',
    icon: '🎼',
    baseUrl: 'https://cdn.jsdelivr.net/gh/nbrosowsky/tonejs-instruments@master/samples/harmonium',
    format: 'mp3',
    availableNotes: ['C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4'],
    attribution: 'Harmonium samples (CC BY 3.0)'
  }
];
