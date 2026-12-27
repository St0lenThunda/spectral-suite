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
 * 1. RETRO (Refined)
 * A classic analog "Sawtooth" lead using subtractive synthesis.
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
  filter.Q.value = 1.0;

  osc.connect( filter );
  filter.connect( env );
  env.connect( gainNode );

  const attack = 0.08;
  const release = 0.15;

  env.gain.setValueAtTime( 0, now );
  env.gain.linearRampToValueAtTime( volume * 0.8, now + attack );
  env.gain.setValueAtTime( volume * 0.8, now + duration - release );
  env.gain.linearRampToValueAtTime( 0, now + duration );

  osc.start( now );
  osc.stop( now + duration );
}

/**
 * 3. ELECTRIC (Refined FM Synthesis)
 * Frequency Modulation (FM) simulates Electric Pianos (DX7 Style).
 */
export function playElectricVoice ( vc: VoiceContext, freq: number, volume: number, duration: number, now: number ) {
  const { context, gainNode } = vc;
  const carrier = context.createOscillator();
  const modulator = context.createOscillator();
  const modGain = context.createGain();
  const outGain = context.createGain();

  const ratio = 3.0;
  const intensity = 2.0;
  const maxIndex = freq * intensity;

  carrier.type = 'sine';
  carrier.frequency.value = freq;

  modulator.type = 'sine';
  modulator.frequency.value = freq * ratio;

  modulator.connect( modGain );
  modGain.connect( carrier.frequency );

  carrier.connect( outGain );
  outGain.connect( gainNode );

  modGain.gain.setValueAtTime( 0, now );
  modGain.gain.linearRampToValueAtTime( maxIndex, now + 0.01 );
  modGain.gain.exponentialRampToValueAtTime( freq * 0.5, now + 0.3 );

  outGain.gain.setValueAtTime( 0, now );
  outGain.gain.linearRampToValueAtTime( volume * 1.5, now + 0.02 );
  outGain.gain.setValueAtTime( volume * 1.5, now + duration - 0.1 );
  outGain.gain.linearRampToValueAtTime( 0, now + duration );

  carrier.start( now );
  modulator.start( now );
  carrier.stop( now + duration );
  modulator.stop( now + duration );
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
  feedback: number = 0.88,
  cutoff: number = 600,
  pluckColor: 'warm' | 'bright' = 'warm'
) {
  const stringOut = vc.context.createGain();
  createPluckSource( vc, freq, volume, duration, now, feedback, cutoff, stringOut, pluckColor );
  createBodyFilters( vc.context, stringOut, vc.gainNode );

  setTimeout( () => {
    stringOut.disconnect();
  }, ( duration + 0.3 ) * 1000 );
}

/**
 * 4. STEEL_STRING (Karplus-Strong Acoustic Guitar)
 */
export function playSteelStringVoice ( vc: VoiceContext, freq: number, volume: number, duration: number, now: number ) {
  playPluckedVoice( vc, freq, volume, duration, now, 0.92, 1200, 'bright' );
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
 * Karplus-Strong plucked string source generator.
 */
function createPluckSource (
  vc: VoiceContext,
  freq: number,
  volume: number,
  duration: number,
  now: number,
  feedback: number,
  cutoff: number,
  destination: AudioNode,
  pluckColor: 'warm' | 'bright' = 'bright',
  excitationType: 'white' | 'pink' | 'brown' = 'white'
) {
  const { context, buffers } = vc;
  if ( !buffers[excitationType] ) return;

  const source = context.createBufferSource();
  source.buffer = buffers[excitationType];
  source.loop = true;

  const burstFilter = context.createBiquadFilter();
  if ( pluckColor === 'warm' ) {
    burstFilter.type = 'lowpass';
    burstFilter.frequency.value = 2000;
  } else {
    burstFilter.type = 'highpass';
    burstFilter.frequency.value = 500;
  }

  const inputGain = context.createGain();
  const burstDuration = 0.01;

  const delayNode = context.createDelay();
  delayNode.delayTime.value = 1 / freq;

  const feedbackGain = context.createGain();
  feedbackGain.gain.value = feedback;

  const lowPass = context.createBiquadFilter();
  lowPass.type = 'lowpass';
  lowPass.frequency.value = cutoff;
  lowPass.Q.value = 0;

  const outGain = context.createGain();
  outGain.gain.value = volume * 2.0;

  source.connect( burstFilter );
  burstFilter.connect( inputGain );
  inputGain.connect( delayNode );

  delayNode.connect( feedbackGain );
  feedbackGain.connect( lowPass );
  lowPass.connect( delayNode );

  delayNode.connect( outGain );
  outGain.connect( destination );

  inputGain.gain.setValueAtTime( 0, now );
  inputGain.gain.linearRampToValueAtTime( 1, now + 0.001 );
  inputGain.gain.exponentialRampToValueAtTime( 0.001, now + burstDuration );

  outGain.gain.setValueAtTime( volume * 2.0, now + duration - 0.1 );
  outGain.gain.linearRampToValueAtTime( 0, now + duration );

  source.start( now );
  source.stop( now + duration + 0.1 );
}
