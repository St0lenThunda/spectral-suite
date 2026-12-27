import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useAudioEngine } from '../audio/useAudioEngine';
import { usePlatformStore } from '../stores/platform';

/**
 * Diagnostic issue object
 */
export interface DiagnosticIssue {
  /** Unique identifier for this issue type */
  id: string;
  /** User-facing message describing the problem */
  message: string;
  /** Severity: 'error' = critical, 'warning' = may affect functionality */
  severity: 'error' | 'warning';
  /** Suggested action text */
  action: string;
  /** Optional: key for a quick fix button */
  quickFix?: 'lowerGate' | 'disableProMode' | 'resumeContext';
}

/**
 * useInputDiagnostics - Composable for real-time audio input health monitoring.
 * 
 * NOTE: This composable uses direct AnalyserNode access instead of usePitch()
 * to avoid creating duplicate AudioWorkletNodes which can cause performance issues.
 */
export function useInputDiagnostics() {
  const {
    isInitialized,
    isOutputOnly,
    isLoopbackActive,
    hasVirtualInput,
    error: engineError,
    getContext,
    getAnalyser,
  } = useAudioEngine();
  const platform = usePlatformStore();

  // Local volume monitoring (lightweight, no worklet)
  const volume = ref( 0 );
  let animationFrameId: number | null = null;
  let analyserBuffer: Float32Array | null = null;

  // --- Reactive State ---

  /** Microphone permission status */
  const isMicGranted = ref<boolean | null>(null);

  /** 
   * Debounced "no input" state to prevent UI jitter.
   * True only after sustained silence, false only after sustained input.
   */
  const stableNoInput = ref( false );
  let noInputTimer: any = null;
  let hasInputTimer: any = null;

  /** Is the AudioContext currently running (not suspended)? */
  const isContextRunning = computed(() => {
    const ctx = getContext();
    return ctx ? ctx.state === 'running' : false;
  });

  /** Is any audio volume being detected? (raw, not debounced) */
  const isVolumeDetected = computed(() => {
    return volume.value > 0.001;
  });

  // Watch volume changes to update stableNoInput with hysteresis
  watch( isVolumeDetected, ( hasInput ) => {
    if ( !hasInput ) {
      // No input detected - start timer to confirm "no input" after 1s
      if ( hasInputTimer ) { clearTimeout( hasInputTimer ); hasInputTimer = null; }
      if ( !noInputTimer ) {
        noInputTimer = setTimeout( () => {
          stableNoInput.value = true;
          noInputTimer = null;
        }, 1000 ); // 1 second delay before showing "no input"
      }
    } else {
      // Input detected - start timer to confirm "has input" after 0.5s
      if ( noInputTimer ) { clearTimeout( noInputTimer ); noInputTimer = null; }
      if ( !hasInputTimer ) {
        hasInputTimer = setTimeout( () => {
          stableNoInput.value = false;
          hasInputTimer = null;
        }, 500 ); // 0.5 second delay before clearing "no input"
      }
    }
  } );

  /** Input level as a percentage (0-100) for UI display */
  const inputLevel = computed(() => {
    // Volume is typically 0-1 RMS, but can exceed 1 for loud sounds.
    // Clamp to 100% and scale for visual representation.
    return Math.min(100, Math.round(volume.value * 500));
  });

  /** Is the sensitivity gate higher than the current input volume? */
  const isGateTooHigh = computed(() => {
    // Only flag if we ARE getting some audio, but it's below the gate.
    return isVolumeDetected.value && volume.value < platform.sensitivity;
  });

  /** Is Pro Mode (raw audio) enabled? */
  const isProModeActive = computed( () => usePlatformStore().isRawAudioMode );

  // --- Issue Detection ---

  const activeIssues = computed<DiagnosticIssue[]>(() => {
    const issues: DiagnosticIssue[] = [];

    // 1. Context not running (suspended)
    if (isInitialized.value && !isContextRunning.value) {
      issues.push({
        id: 'context-suspended',
        message: 'Audio engine is suspended.',
        severity: 'error',
        action: 'Tap to resume audio.',
        quickFix: 'resumeContext',
      });
    }

    // 1b. Output-only fallback mode (no physical or virtual mic found)
    if (isOutputOnly.value) {
      issues.push({
        id: 'output-only',
        message: 'Output-only mode (no microphone detected).',
        severity: 'warning',
        action: 'Synths and drones work. Connect a mic or install BlackHole for live input.',
      });
    } else if (engineError.value && isMicGranted.value !== false) {
      issues.push({
        id: 'engine-error',
        message: engineError.value,
        severity: 'error',
        action: 'Check your audio device settings.',
      });
    }

    // 2. Mic permission required (not granted yet, or actively denied)
    if (!isOutputOnly.value && isMicGranted.value === false) {
      issues.push({
        id: 'mic-denied',
        message: 'Mic access required',
        severity: 'warning',
        action: 'Enable microphone to start analyzing audio.',
      });
    }

    // 3. No volume detected at all (using debounced state to prevent jitter)
    if ( isInitialized.value && !isOutputOnly.value && isContextRunning.value && stableNoInput.value ) {
      issues.push({
        id: 'no-input',
        message: 'No audio input detected.',
        severity: 'warning',
        action: isProModeActive.value
          ? 'Pro Mode is on. Speak louder or move closer to the mic.'
          : 'Check that your microphone is connected and not muted.',
      });
    }

    // 4. Gate is too high
    if (isGateTooHigh.value) {
      issues.push({
        id: 'gate-high',
        message: 'Microphone gate is blocking input.',
        severity: 'warning',
        action: 'Lower the Microphone Gate setting.',
        quickFix: 'lowerGate',
      });
    }

    // 5. Pro Mode warning (not an error, just informational when + no volume)
    if ( isProModeActive.value && stableNoInput.value ) {
      // This is often the cause; add a specific hint
      issues.push({
        id: 'pro-mode-weak',
        message: 'Pro Mode requires a strong signal.',
        severity: 'warning',
        action: 'Switch to Auto Mode for normalized input.',
        quickFix: 'disableProMode',
      });
    }

    return issues;
  });

  // --- Overall Health Summary ---

  const overallHealth = computed<'good' | 'warning' | 'error'>(() => {
    if (activeIssues.value.some(i => i.severity === 'error')) return 'error';
    if (activeIssues.value.length > 0) return 'warning';
    return 'good';
  });

  // --- Quick Fixes ---

  const applyQuickFix = async (fix: DiagnosticIssue['quickFix']) => {
    switch (fix) {
      case 'lowerGate':
        platform.sensitivity = 0.01;
        break;
      case 'disableProMode':
        platform.isRawAudioMode = false;
        // Re-init audio with new settings
        await useAudioEngine().init();
        break;
      case 'resumeContext':
        await useAudioEngine().resume();
        break;
    }
  };

  // --- Permission Check ---

  const checkMicPermission = async () => {
    try {
      if (navigator.permissions) {
        const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        isMicGranted.value = result.state === 'granted';
        result.onchange = () => {
          isMicGranted.value = result.state === 'granted';
        };
      } else {
        // Browser doesn't support permissions API, assume granted if init works
        isMicGranted.value = isInitialized.value;
      }
    } catch {
      // Fallback: assume granted if engine is initialized
      isMicGranted.value = isInitialized.value;
    }
  };

  // --- Lightweight Volume Polling ---
  // Uses requestAnimationFrame to read from AnalyserNode without creating worklet nodes
  const startVolumeMonitoring = () => {
    const loop = () => {
      const analyser = getAnalyser();
      if ( analyser ) {
        if ( !analyserBuffer || analyserBuffer.length !== analyser.fftSize ) {
          // Explicit ArrayBuffer to satisfy strict TS typing
          analyserBuffer = new Float32Array( new ArrayBuffer( analyser.fftSize * 4 ) );
        }
        analyser.getFloatTimeDomainData( analyserBuffer as any );

        // Calculate RMS volume
        let sum = 0;
        for ( let i = 0; i < analyserBuffer.length; i++ ) {
          sum += analyserBuffer[i]! * analyserBuffer[i]!;
        }
        volume.value = Math.sqrt( sum / analyserBuffer.length );
      }
      animationFrameId = requestAnimationFrame( loop );
    };
    loop();
  };

  const stopVolumeMonitoring = () => {
    if ( animationFrameId ) {
      cancelAnimationFrame( animationFrameId );
      animationFrameId = null;
    }
    if ( noInputTimer ) {
      clearTimeout( noInputTimer );
      noInputTimer = null;
    }
    if ( hasInputTimer ) {
      clearTimeout( hasInputTimer );
      hasInputTimer = null;
    }
  };

  onMounted(() => {
    checkMicPermission();
    startVolumeMonitoring();
  } );

  onUnmounted( () => {
    stopVolumeMonitoring();
  });

  return {
    // Status checks
    isMicGranted,
    isContextRunning,
    isVolumeDetected,
    isGateTooHigh,
    isProModeActive,
    isOutputOnly,
    isLoopbackActive,
    hasVirtualInput,
    inputLevel,

    // Issue management
    activeIssues,
    overallHealth,
    applyQuickFix,
  };
}
