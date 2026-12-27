/**
 * Voice Synthesis & Oscillator Builders for SynthEngine
 *
 * Extracted from SynthEngine.ts to keep voice algorithms modular.
 * Each builder creates and schedules Web Audio nodes on the provided VoiceContext.
 */

export interface VoiceContext {
  context: AudioContext;
  gainNode: GainNode;
  buffers: { [key: string]: AudioBuffer };
}

const harmonicWaveCache = new WeakMap<AudioContext, PeriodicWave>();

function getHarmonicWave ( context: AudioContext ): PeriodicWave | null {
  if ( typeof context.createPeriodicWave !== 'function' ) return null;
  const cached = harmonicWaveCache.get( context );
  if ( cached ) return cached;

  const numHarmonics = 9; // Fundamental + 8 overtones
  const real = new Float32Array( numHarmonics );
  const imag = new Float32Array( numHarmonics );

  for ( let k = 1; k < numHarmonics; k++ ) {
    // Quadratic roll-off (1/k^2): warm, clear harmonic spectrum without harsh buzz
    imag[k] = 1 / ( k * k );
  }

  const wave = context.createPeriodicWave( real, imag, { disableNormalization: false } );
  harmonicWaveCache.set( context, wave );
  return wave;
}

/**
 * 0. HARMONIC (Band-Limited PeriodicWave Additive Synthesis)
 * Clean, warm harmonic tone with 1/k^2 overtone roll-off and click-free exponential ADSR.
 */
export function playHarmonicVoice ( vc: VoiceContext, freq: number, volume: number, duration: number, now: number ) {
  const { context, gainNode } = vc;
  const osc = context.createOscillator();
  const env = context.createGain();

  const wave = getHarmonicWave( context );
  if ( wave && typeof osc.setPeriodicWave === 'function' ) {
    osc.setPeriodicWave( wave );
  } else {
    osc.type = 'triangle';
  }
  osc.frequency.setValueAtTime( freq, now );

  osc.connect( env );
  env.connect( gainNode );

  const attack = Math.min( 0.02, duration * 0.2 );
  const decay = Math.min( 0.15, duration * 0.3 );
  const release = Math.min( 0.14, duration * 0.4 );
  const sustainLevel = Math.max( volume * 0.6, 0.0001 );
  const sustainEnd = Math.max( now + attack + decay, now + duration - release );

  env.gain.setValueAtTime( 0, now );
  env.gain.linearRampToValueAtTime( volume, now + attack );
  env.gain.exponentialRampToValueAtTime( sustainLevel, now + attack + decay );
  env.gain.setValueAtTime( sustainLevel, sustainEnd );
  env.gain.exponentialRampToValueAtTime( 0.0001, now + duration );

  osc.start( now );
  osc.stop( now + duration + 0.015 );
}

/**
 * Pre-generates colored noise buffers (white, pink, brown) for Karplus-Strong excitation.
 */
export function createColoredNoiseBuffers ( context: AudioContext ): { [key: string]: AudioBuffer } {
  const bufferSize = context.sampleRate * 2.0; // 2 seconds

  // 1. White Noise (Random)
  const whiteBuffer = context.createBuffer( 1, bufferSize, context.sampleRate );
  const whiteData = whiteBuffer.getChannelData( 0 );
  for ( let i = 0; i < bufferSize; i++ ) {
    whiteData[i] = Math.random() * 2 - 1;
  }

  // 2. Pink Noise (1/f) - Paul Kellet's Refined Method
  // Approx -3dB/octave. Great for steel strings (balanced).
  const pinkBuffer = context.createBuffer( 1, bufferSize, context.sampleRate );
  const pinkData = pinkBuffer.getChannelData( 0 );
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for ( let i = 0; i < bufferSize; i++ ) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    let value = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    value *= 0.11; // Compensate for gain
    pinkData[i] = value;
    b6 = white * 0.115926;
  }

  // 3. Brown Noise (1/f^2)
  // Integrate white noise. Deep and warm. Great for Nylon.
  const brownBuffer = context.createBuffer( 1, bufferSize, context.sampleRate );
  const brownData = brownBuffer.getChannelData( 0 );
  let lastOut = 0;
  for ( let i = 0; i < bufferSize; i++ ) {
    const white = Math.random() * 2 - 1;
    lastOut = ( lastOut + ( 0.02 * white ) ) / 1.02;
    brownData[i] = lastOut * 3.5; // Compensate to unit gain
  }

  return {
    white: whiteBuffer,
    pink: pinkBuffer,
    brown: brownBuffer
  };
}

/**
 * 1. RETRO (Warm Analog Poly-Synth)
 * Sawtooth oscillator with a smooth low-pass filter sweep for blendable chords.
 */
export function playRetroVoice ( vc: VoiceContext, freq: number, volume: number, duration: number, now: number ) {
  const { context, gainNode } = vc;
  const osc = context.createOscillator();
  const env = context.createGain();
  const filter = context.createBiquadFilter();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime( freq, now );

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime( 2000, now );
  filter.frequency.exponentialRampToValueAtTime?.( 1350, now + Math.min( 0.25, duration * 0.65 ) );
  filter.Q.value = 2.4;

  osc.connect( filter );
  filter.connect( env );
  env.connect( gainNode );

  const attack = Math.min( 0.02, duration * 0.2 );
  const release = Math.min( 0.14, duration * 0.4 );
  const peak = volume * 0.55;
  const sustain = Math.max( peak * 0.7, 0.0001 );
  const sustainEnd = Math.max( now + attack, now + duration - release );

  env.gain.setValueAtTime( 0, now );
  env.gain.linearRampToValueAtTime( peak, now + attack );
  env.gain.setValueAtTime( sustain, sustainEnd );
  env.gain.linearRampToValueAtTime( 0, now + duration );

  osc.start( now );
  osc.stop( now + duration + 0.015 );
}

/**
 * 3. ELECTRIC (Warm Rhodes / DX7 Electric Piano)
 * Gentle 2:1 FM synthesis with fast tine-attack decay for clear, blendable chords.
 */
export function playElectricVoice ( vc: VoiceContext, freq: number, volume: number, duration: number, now: number ) {
  const { context, gainNode } = vc;
  const carrier = context.createOscillator();
  const modulator = context.createOscillator();
  const modGain = context.createGain();
  const outGain = context.createGain();

  const ratio = 2.0;
  const maxIndex = freq * 0.6;
  const sustainIndex = Math.max( freq * 0.05, 1 );

  carrier.type = 'sine';
  carrier.frequency.setValueAtTime( freq, now );

  modulator.type = 'sine';
  modulator.frequency.setValueAtTime( freq * ratio, now );

  modulator.connect( modGain );
  modGain.connect( carrier.frequency );

  carrier.connect( outGain );
  outGain.connect( gainNode );

  modGain.gain.setValueAtTime( 0, now );
  modGain.gain.linearRampToValueAtTime( maxIndex, now + 0.006 );
  modGain.gain.exponentialRampToValueAtTime( sustainIndex, now + Math.min( 0.16, duration * 0.6 ) );

  const attack = Math.min( 0.012, duration * 0.15 );
  const decay = Math.min( 0.18, duration * 0.35 );
  const release = Math.min( 0.14, duration * 0.4 );
  const sustainLevel = Math.max( volume * 0.55, 0.0001 );
  const sustainEnd = Math.max( now + attack + decay, now + duration - release );

  outGain.gain.setValueAtTime( 0, now );
  outGain.gain.linearRampToValueAtTime( volume, now + attack );
  outGain.gain.exponentialRampToValueAtTime( sustainLevel, now + attack + decay );
  outGain.gain.setValueAtTime( sustainLevel, sustainEnd );
  outGain.gain.exponentialRampToValueAtTime( 0.0001, now + duration );

  carrier.start( now );
  modulator.start( now );
  carrier.stop( now + duration + 0.015 );
  modulator.stop( now + duration + 0.015 );
}

/**
 * 5. OVERDRIVE
 * Plucked voice through a soft-clipping WaveShaperNode.
 */
export function playOverdriveVoice ( vc: VoiceContext, freq: number, volume: number, duration: number, now: number ) {
  playDistortedVoice( vc, freq, volume, duration, now, 3 );
}

/**
 * 6. DISTORTION
 * High-gain guitar tone with heavy clipping and cabinet simulation.
 */
export function playDistortionVoice ( vc: VoiceContext, freq: number, volume: number, duration: number, now: number ) {
  playDistortedVoice( vc, freq, volume, duration, now, 12 );
}

/**
 * Internal helper to handle distorted guitar voices.
 */
function playDistortedVoice (
  vc: VoiceContext,
  freq: number,
  volume: number,
  duration: number,
  now: number,
  drive: number
) {
  const { context, gainNode } = vc;

  const pluckOut = context.createGain();
  createPluckSource( vc, freq, volume, duration, now, 0.92, 1200, pluckOut, 'bright' );

  const preFilter = context.createBiquadFilter();
  preFilter.type = 'lowpass';
  preFilter.frequency.value = 1000;
  preFilter.Q.value = 0.5;

  const shaper = context.createWaveShaper();
  shaper.curve = makeDistortionCurve( drive * 10 );
  shaper.oversample = '4x';

  const cabinet1 = context.createBiquadFilter();
  cabinet1.type = 'lowpass';
  cabinet1.frequency.value = 1100;
  cabinet1.Q.value = 0.7;

  const cabinet2 = context.createBiquadFilter();
  cabinet2.type = 'lowpass';
  cabinet2.frequency.value = 1320;
  cabinet2.Q.value = 0.5;

  pluckOut.connect( preFilter );
  preFilter.connect( shaper );
  shaper.connect( cabinet1 );
  cabinet1.connect( cabinet2 );
  cabinet2.connect( gainNode );

  const cleanupTime = now + duration + 0.2;
  pluckOut.gain.setValueAtTime( 1, cleanupTime );
  pluckOut.gain.linearRampToValueAtTime( 0, cleanupTime + 0.001 );

  setTimeout( () => {
    pluckOut.disconnect();
    preFilter.disconnect();
    shaper.disconnect();
    cabinet1.disconnect();
    cabinet2.disconnect();
  }, ( duration + 0.3 ) * 1000 );
}

/**
 * Generates a Sigmoid curve for the WaveShaper.
 */
export function makeDistortionCurve ( amount: number ) {
  const k = amount;
  const n_samples = 44100;
  const curve = new Float32Array( n_samples );

  for ( let i = 0; i < n_samples; ++i ) {
    const x = ( i * 2 ) / n_samples - 1;
    curve[i] = ( ( 3 + k ) * Math.atan( x * k ) ) / ( Math.PI + k * Math.abs( x ) );
  }
  return curve;
}

/**
 * 2. PLUCKED (Karplus-Strong Nylon Guitar)
 */
export function playPluckedVoice (
  vc: VoiceContext,
  freq: number,
  volume: number,
  duration: number,
  now: number,
  feedback: number = 0.994,
  damping: number = 0.48,
  pluckColor: 'warm' | 'bright' = 'warm'
) {
  const stringOut = vc.context.createGain();
  createPluckSource( vc, freq, volume, duration, now, feedback, damping, stringOut, pluckColor );
  createBodyFilters( vc.context, stringOut, vc.gainNode );

  setTimeout( () => {
    stringOut.disconnect();
  }, ( duration + 0.3 ) * 1000 );
}

/**
 * 4. STEEL_STRING (Karplus-Strong Acoustic Guitar)
 */
export function playSteelStringVoice ( vc: VoiceContext, freq: number, volume: number, duration: number, now: number ) {
  playPluckedVoice( vc, freq, volume, duration, now, 0.996, 0.22, 'bright' );
}

/**
 * Creates a chain of filters to simulate the resonant body of a guitar.
 */
function createBodyFilters ( context: AudioContext, input: AudioNode, output: AudioNode ) {
  const airFilter = context.createBiquadFilter();
  airFilter.type = 'peaking';
  airFilter.frequency.value = 110;
  airFilter.Q.value = 1.0;
  airFilter.gain.value = 5.0;

  const topFilter = context.createBiquadFilter();
  topFilter.type = 'peaking';
  topFilter.frequency.value = 220;
  topFilter.Q.value = 1.2;
  topFilter.gain.value = 3.0;

  input.connect( airFilter );
  airFilter.connect( topFilter );
  topFilter.connect( output );
}

/**
 * Synthesizes an exact sample-by-sample Karplus-Strong AudioBuffer.
 *
 * Bypasses Web Audio's 128-sample DelayNode feedback clamp (~375 Hz limit)
 * using linear fractional-delay interpolation and 1-pole nylon damping.
 */
function synthesizeKarplusBuffer (
  context: AudioContext,
  freq: number,
  duration: number,
  feedback: number,
  damping: number,
  pluckColor: 'warm' | 'bright'
): AudioBuffer {
  const sr = context.sampleRate || 44100;
  const totalSamples = Math.max( 64, Math.ceil( ( duration + 0.12 ) * sr ) );
  const audioBuffer = context.createBuffer( 1, totalSamples, sr );
  const data = audioBuffer.getChannelData( 0 );

  // Compensate for the 1-pole low-pass phase delay so every note is in tune
  const clampedDamping = Math.min( 0.85, Math.max( 0.05, damping > 1 ? 0.45 : damping ) );
  const clampedFeedback = Math.min( 0.998, Math.max( 0.9, feedback ) );
  const exactPeriod = Math.max( 2.5, sr / Math.max( 20, freq ) - clampedDamping );
  const pInt = Math.floor( exactPeriod );
  const pFrac = exactPeriod - pInt;

  // Seed initial delay period with low-passed noise (warm nylon vs bright steel)
  const exciteAlpha = pluckColor === 'warm' ? 0.25 : 0.6;
  let exciteState = 0;
  let mean = 0;
  const seedLen = Math.min( pInt + 1, totalSamples );
  for ( let i = 0; i < seedLen; i++ ) {
    const raw = Math.random() * 2 - 1;
    exciteState = exciteState + exciteAlpha * ( raw - exciteState );
    data[i] = exciteState;
    mean += exciteState;
  }
  // Remove DC offset from initial pluck burst
  mean /= seedLen;
  for ( let i = 0; i < seedLen; i++ ) {
    data[i]! -= mean;
  }

  // Run sample-by-sample Karplus-Strong delay + 1-pole damping loop
  let lpState = 0;
  for ( let i = seedLen; i < totalSamples; i++ ) {
    const idx1 = i - pInt;
    const idx2 = Math.max( 0, idx1 - 1 );
    const delayed = ( 1 - pFrac ) * data[idx1]! + pFrac * data[idx2]!;
    lpState = ( 1 - clampedDamping ) * delayed + clampedDamping * lpState;
    data[i] = clampedFeedback * lpState;
  }

  // Smooth 3ms fade-in and 40ms tail fade-out for zero-click playback
  const fadeIn = Math.min( Math.floor( sr * 0.003 ), totalSamples );
  for ( let i = 0; i < fadeIn; i++ ) {
    data[i]! *= i / fadeIn;
  }
  const fadeOut = Math.min( Math.floor( sr * 0.04 ), totalSamples );
  for ( let i = 0; i < fadeOut; i++ ) {
    data[totalSamples - 1 - i]! *= i / fadeOut;
  }

  return audioBuffer;
}

/**
 * Karplus-Strong plucked string source generator (Precomputed AudioBuffer).
 */
function createPluckSource (
  vc: VoiceContext,
  freq: number,
  volume: number,
  duration: number,
  now: number,
  feedback: number,
  damping: number,
  destination: AudioNode,
  pluckColor: 'warm' | 'bright' = 'bright'
) {
  const { context } = vc;
  const pluckBuffer = synthesizeKarplusBuffer( context, freq, duration, feedback, damping, pluckColor );

  const source = context.createBufferSource();
  source.buffer = pluckBuffer;
  source.loop = false;

  const outGain = context.createGain();
  const safeAttack = Math.min( 0.005, duration * 0.15 );
  const safeRelease = Math.min( 0.08, duration * 0.4 );
  const peak = volume * 1.4;
  const sustainEnd = Math.max( now + safeAttack, now + duration - safeRelease );

  outGain.gain.setValueAtTime( 0, now );
  outGain.gain.linearRampToValueAtTime( peak, now + safeAttack );
  outGain.gain.setValueAtTime( peak, sustainEnd );
  outGain.gain.linearRampToValueAtTime( 0, now + duration );

  source.connect( outGain );
  outGain.connect( destination );

  source.start( now );
  source.stop( now + duration + 0.02 );
}
