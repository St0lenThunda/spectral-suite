/**
 * Creates a Web Audio API AudioContext using the standard constructor
 * with Safari's legacy webkitAudioContext fallback.
 */
export function createAudioContext(): AudioContext {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  return new AudioCtx();
}
