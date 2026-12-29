
import { createAudioContext } from './createAudioContext';

export class AudioEngine {
  private static instance: AudioEngine;
  private static readonly VIRTUAL_LOOPBACK_PATTERN = /blackhole|loopback|soundflower|vb-audio|virtual/i;
  private context: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private visibilityListenerAttached: boolean = false;
  private pointerdownListenerAttached: boolean = false;
  public initialized: boolean = false;
  public outputOnly: boolean = false;
  public isLoopbackActive: boolean = false;

  private readonly handleVisibilityChange = (): void => {
    if ( typeof document === 'undefined' ) return;
    if ( document.visibilityState === 'visible' ) {
      void this.resume().catch( err => console.warn( 'AudioContext auto-resume on visibilitychange failed:', err ) );
    }
  };

  private readonly handleFirstPointerDown = (): void => {
    if ( typeof document !== 'undefined' ) {
      document.removeEventListener( 'pointerdown', this.handleFirstPointerDown );
    }
    this.pointerdownListenerAttached = false;
    void this.resume().catch( err => console.warn( 'AudioContext auto-resume on pointerdown failed:', err ) );
  };

  private registerAutoResumeListeners (): void {
    if ( typeof document === 'undefined' ) return;
    if ( !this.visibilityListenerAttached ) {
      document.addEventListener( 'visibilitychange', this.handleVisibilityChange );
      this.visibilityListenerAttached = true;
    }
    if ( !this.pointerdownListenerAttached ) {
      document.addEventListener( 'pointerdown', this.handleFirstPointerDown, { passive: true } );
      this.pointerdownListenerAttached = true;
    }
  }

  private removeAutoResumeListeners (): void {
    if ( typeof document === 'undefined' ) return;
    if ( this.visibilityListenerAttached ) {
      document.removeEventListener( 'visibilitychange', this.handleVisibilityChange );
      this.visibilityListenerAttached = false;
    }
    if ( this.pointerdownListenerAttached ) {
      document.removeEventListener( 'pointerdown', this.handleFirstPointerDown );
      this.pointerdownListenerAttached = false;
    }
  }

  /**
   * Returns true if a device label matches a known virtual audio loopback driver.
   */
  public static isVirtualLoopbackLabel ( label?: string ): boolean {
    return !!label && AudioEngine.VIRTUAL_LOOPBACK_PATTERN.test( label );
  }

  private constructor() { }

  public static getInstance (): AudioEngine {
    if ( !AudioEngine.instance ) {
      AudioEngine.instance = new AudioEngine();
    }
    return AudioEngine.instance;
  }

  public async init ( deviceId?: string ): Promise<void> {
    // If context exists, ensure it's running and stream is active
    if ( this.context ) {
      if ( this.context.state === 'suspended' ) {
        await this.context.resume();
      }

      // Check if stream is active AND if it matches the requested device (if provided)
      if ( this.stream && this.stream.active ) {
        const track = this.stream.getAudioTracks()[0];
        const currentDeviceId = track?.getSettings().deviceId;

        // If no specific device requested, or current matches request, we are good.
        if ( !deviceId || deviceId === currentDeviceId ) {
          return;
        }
      }

      // If stream is dead or device mismatch, we need to re-initialize everything
      await this.close();
    }

    this.outputOnly = false;
    this.isLoopbackActive = false;
    this.context = createAudioContext();
    this.registerAutoResumeListeners();

    try {
      // SANITIZATION: Never use { exact: 'default' }. 
      // Browsers prefer undefined for the system default.
      const targetDeviceId = ( deviceId === 'default' || !deviceId ) ? undefined : deviceId;
      console.log( 'Initializing AudioEngine with deviceId:', targetDeviceId || 'System Default' );
      
      const highFidelityConstraints: MediaStreamConstraints = {
        audio: {
          deviceId: targetDeviceId ? { exact: targetDeviceId } : undefined,
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false
        }
      };

      const basicConstraints: MediaStreamConstraints = {
        audio: targetDeviceId ? { deviceId: { exact: targetDeviceId } } : true
      };

      let stream: MediaStream;
      try {
        console.log( 'Attempt 1: High Fidelity constraints...', highFidelityConstraints );
        stream = await navigator.mediaDevices.getUserMedia( highFidelityConstraints );
      } catch ( err ) {
        console.warn( 'Attempt 1 failed:', err );
        // FALLBACK LADDER: Trigger for any error (Overconstrained, NotFound, etc.)
        try {
          console.log( 'Attempt 2: Basic constraints (Device only)...', basicConstraints );
          stream = await navigator.mediaDevices.getUserMedia( basicConstraints );
        } catch ( secondErr ) {
          console.warn( 'Attempt 2 failed:', secondErr );
          console.log( 'Attempt 3: Absolute minimum constraints { audio: true }' );
          stream = await navigator.mediaDevices.getUserMedia( { audio: true } );
        }
      }

      console.log( 'Audio stream acquired successfully:', stream.id );
      stream.getTracks().forEach( t => console.log( 'Track Info:', t.label, 'State:', t.readyState ) );
      this.stream = stream;

      // GUARD: Ensure context wasn't torn down during the async getUserMedia call
      // (e.g. if the user navigated away or close() was called concurrently)
      if ( !this.context ) {
        this.stream.getTracks().forEach( t => t.stop() );
        this.stream = null;
        return;
      }

      // GUARD: Ensure the stream is actually active before connecting it.
      // On some browsers/OS combos, getUserMedia resolves but returns an inactive stream.
      if ( !this.stream.active ) {
        console.error( 'Audio stream acquired but is not active.' );
        throw new Error( 'Microphone stream is inactive.' );
      }

      this.source = this.context.createMediaStreamSource( this.stream );
      this.setupAnalyserGraph();

      const activeTrack = this.stream.getAudioTracks()[0];
      this.isLoopbackActive = AudioEngine.isVirtualLoopbackLabel( activeTrack?.label );

      // source -> gain -> analyser
      this.source.connect( this.gainNode! );
      console.log( 'Audio Graph Connected: Source -> Gain -> Analyser', this.isLoopbackActive ? '(Loopback)' : '' );
      this.initialized = true;
    } catch ( err ) {
      this.initialized = false;
      this.removeAutoResumeListeners();

      // Clean up the AudioContext if stream setup failed so we don't leak it.
      // Without this, a failed init leaves a zombie context that blocks future retries.
      if ( this.context && this.context.state !== 'closed' ) {
        await this.context.close();
        this.context = null;
      }

      console.error( 'Error accessing microphone:', err );
      throw err;
    }
  }

  /**
   * Initializes an output-only AudioContext when no microphone input device is available.
   */
  public async initOutputOnly (): Promise<void> {
    try {
      if ( !this.context || this.context.state === 'closed' ) {
        this.context = createAudioContext();
      }
      this.registerAutoResumeListeners();
      if ( this.context.state === 'suspended' ) {
        await this.context.resume();
      }

      this.setupAnalyserGraph();
      this.outputOnly = true;
      this.isLoopbackActive = false;
      this.initialized = true;
    } catch ( err ) {
      this.initialized = false;
      this.outputOnly = false;
      this.removeAutoResumeListeners();

      if ( this.context ) {
        if ( this.context.state !== 'closed' ) {
          await this.context.close();
        }
        this.context = null;
      }

      console.error( 'Error initializing output-only AudioEngine:', err );
      throw err;
    }
  }

  private setupAnalyserGraph (): void {
    if ( !this.context ) return;
    if ( !this.gainNode ) {
      this.gainNode = this.context.createGain();
    }
    if ( !this.analyser ) {
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = 4096; // Increased from 2048 for better Bass resolution (10Hz vs 21Hz bins)
    }
    this.gainNode.connect( this.analyser );
  }

  /**
   * Stops the media stream and closes the audio context to release resources.
   */
  public async close (): Promise<void> {
    this.initialized = false;
    this.outputOnly = false;
    this.isLoopbackActive = false;
    this.removeAutoResumeListeners();
    if ( this.stream ) {
      this.stream.getTracks().forEach( track => track.stop() );
      this.stream = null;
    }

    if ( this.source ) {
      this.source.disconnect?.();
      this.source = null;
    }

    if ( this.gainNode ) {
      this.gainNode.disconnect?.();
      this.gainNode = null;
    }

    if ( this.analyser ) {
      this.analyser.disconnect?.();
      this.analyser = null;
    }

    if ( this.context ) {
      if ( this.context.state !== 'closed' ) {
        await this.context.close();
      }
      this.context = null;
    }
  }

  public setGain ( value: number ) {
    if ( this.gainNode ) {
      this.gainNode.gain.setTargetAtTime( value, this.context!.currentTime, 0.01 );
    }
  }

  public getGain (): number {
    return this.gainNode ? this.gainNode.gain.value : 1.0;
  }

  public getContext (): AudioContext | null {
    return this.context;
  }

  public getAnalyser (): AnalyserNode | null {
    return this.analyser;
  }

  public async resume (): Promise<void> {
    if ( this.context && this.context.state === 'suspended' ) {
      await this.context.resume();
    }
  }

  public async suspend (): Promise<void> {
    if ( this.context && this.context.state === 'running' ) {
      await this.context.suspend();
    }
  }

  public getStream (): MediaStream | null {
    return this.stream;
  }

  public async getDevices (): Promise<MediaDeviceInfo[]> {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      // Returns both inputs and outputs (excluding 'communications' duplicates usually)
      return devices.filter( d =>
        ( d.kind === 'audioinput' || d.kind === 'audiooutput' ) &&
        d.deviceId !== 'default' &&
        d.deviceId !== 'communications'
      );
    } catch ( e ) {
      console.warn( 'Failed to enumerate devices:', e );
      return [];
    }
  }

  public async setDevice ( deviceId: string ): Promise<void> {
    console.log( 'Switching Audio Input Device to:', deviceId );
    await this.init( deviceId );
  }

  public async setOutputDevice ( deviceId: string ): Promise<void> {
    if ( !this.context ) return;

    console.log( 'Switching Audio Output Device to:', deviceId );

    // Feature detection for setSinkId (Chrome/Edge/Opera)
    if ( 'setSinkId' in this.context && typeof ( this.context as any ).setSinkId === 'function' ) {
      try {
        await ( this.context as any ).setSinkId( deviceId );
        console.log( 'Output device set successfully' );
      } catch ( err ) {
        console.error( 'Failed to set output device:', err );
        throw err;
      }
    } else {
      console.warn( 'Browser does not support AudioContext.setSinkId()' );
      throw new Error( 'Output selection not supported in this browser' );
    }
  }
}
