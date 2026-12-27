import type { Lesson } from './types';

export const audioLessons: Lesson[] = [
  {
    id: 'pitch-101',
    title: 'The Physics of Pitch',
    description: 'Learn how sound waves work and visualize your voice.',
    category: 'audio',
    difficulty: 'beginner',
    x: 0,
    y: -150,
    prerequisites: [],
    steps: [
      {
        id: 'step-1',
        title: 'Welcome to the Lab',
        content: 'Sound is vibration. The faster the vibration, the higher the "pitch". Use the tuner on the right to see this in real-time. Try humming a low note.',
        targetTool: 'auratune',
      },
      {
        id: 'step-2',
        title: 'Finding A4 (440Hz)',
        content: 'In modern music, we tune to A4 = 440Hz. Try to sing or play an "A" note. Look for the needle to center on "A".',
        targetTool: 'auratune',
        validationCriteria: {
          type: 'pitch',
          target: 'A',
          tolerance: 50
        }
      },
      {
        id: 'step-3',
        title: 'The Octave',
        content: 'If you double the frequency (440Hz -> 880Hz), you get the same note, just higher! This is an "Perfect Octave". Try going higher.',
        targetTool: 'auratune'
      },
      {
        id: 'step-4',
        title: 'Using the Drone',
        content: 'Training your ear requires a reference. Open **Settings > Drone** and enable it. Match your voice to the drone pitch.',
        targetTool: 'auratune'
      },
      {
        id: 'step-5',
        title: 'Visualizing Stability',
        content: 'Vibrato is the natural fluctuation of pitch. Open **Settings > Vibrato Graph** to see a real-time plot of your voice\'s stability.',
        targetTool: 'auratune'
      }
    ]
  },
  {
    id: 'freq-101',
    title: 'Seeing Sound',
    description: 'Visualize harmonics and waveforms with Frequency Flow.',
    category: 'audio',
    difficulty: 'intermediate',
    x: 0,
    y: -300,
    prerequisites: ['pitch-101'],
    steps: [
      {
        id: 'step-1',
        title: 'The Fundamental',
        content: 'A pure tone concentrates energy at a single frequency. Try **whistling** or humming a soft "Ooo". Look for a single tall spike in the spectrum.',
        targetTool: 'frequencyflow'
      },
      {
        id: 'step-2',
        title: 'Harmonics (Timbre)',
        content: 'Rich sounds have "Harmonics" - multiples of the fundamental frequency. Sing a bright "Ahhh". Notice the smaller spikes appearing to the right of the main one in a predictable pattern?',
        targetTool: 'frequencyflow'
      },
      {
        id: 'step-3',
        title: 'Noise',
        content: 'Noise is chaotic energy across the frequency spectrum. Make a "Shhh" or "Sssss" sound. Watch how the spectrum fills up with jagged activity like grass growing.',
        targetTool: 'frequencyflow'
      },
      {
        id: 'step-4',
        title: 'Logarithmic vs Linear',
        content: 'Our ears hear pitch logarithmically (octaves double in frequency). Toggle scale to **Log** to see how we naturally perceive spacing, or **Lin** to see the physics.',
        targetTool: 'frequencyflow'
      },
      {
        id: 'step-5',
        title: 'Harmonics Overlay',
        content: 'Click **Harmonics** in the top bar. This projects a guide showing where the overtones SHOULD be for the loudest detected note. Try to line up your voice!',
        targetTool: 'frequencyflow'
      }
    ]
  },
  {
    id: 'pitch-201',
    title: 'Precision Tuning',
    description: 'Master fine intonation control and interval sensing.',
    category: 'audio',
    difficulty: 'advanced',
    x: -100,
    y: -450,
    prerequisites: ['freq-101'],
    steps: [
      {
        id: 'step-1',
        title: 'Cents & Sensibility',
        content: 'A "Cent" is 1/100th of a semitone. Professional tuning requires precision within +/- 5 cents. Watch the "Cents" display on the tuner.',
        targetTool: 'auratune'
      },
      {
        id: 'step-2',
        title: 'Sustain G4',
        content: 'Sustain a steady **G4** (392Hz) for 3 seconds. Keep the needle green.',
        targetTool: 'auratune',
        validationCriteria: {
          type: 'pitch',
          target: 'G'
        }
      },
      {
        id: 'step-3',
        title: 'Major Third Interval',
        content: 'Now find the Major Third above C (E4). Sustain **E4** (329.6Hz) to lock it in.',
        targetTool: 'auratune',
        validationCriteria: {
          type: 'pitch',
          target: 'E'
        }
      }
    ]
  },
  {
    id: 'freq-201',
    title: 'Spectral Investigation',
    description: 'Analyze complex sound identifiers.',
    category: 'audio',
    difficulty: 'advanced',
    x: 100,
    y: -450,
    prerequisites: ['freq-101'],
    steps: [
      {
        id: 'step-1',
        title: 'White Noise',
        content: 'Make a "Shhh" sound. Notice how the spectrum flattens out like "grass"? That is equal energy across frequencies.',
        targetTool: 'frequencyflow'
      },
      {
        id: 'step-2',
        title: 'Vowel Formants',
        content: 'Sing "Eeee" then slide to "Oooo". Watch the humps (formants) in the spectrum move. These shapes define vowels!',
        targetTool: 'frequencyflow'
      }
    ]
  }
];
