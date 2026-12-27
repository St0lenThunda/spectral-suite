import type { Lesson } from './types';

export const theoryLessons: Lesson[] = [
  {
    id: 'chord-101',
    title: 'Building Chords',
    description: 'Construct Major and Minor triads note by note.',
    category: 'theory',
    difficulty: 'beginner',
    x: 150,
    y: 100,
    prerequisites: [],
    steps: [
      {
        id: 'step-1',
        title: 'The Major Triad',
        content: 'A Major Chord is 3 notes: Root (1), Major Third (3), and Perfect Fifth (5). Play a **C Major** triad (C - E - G).',
        targetTool: 'chordcapture',
        validationCriteria: {
          type: 'chord',
          target: 'C'
        }
      },
      {
        id: 'step-2',
        title: 'The Minor Triad',
        content: 'To make it Minor, lower the 3rd note by a half-step (E -> Eb). Play a **C Minor** triad (C - Eb - G).',
        targetTool: 'chordcapture',
        validationCriteria: {
          type: 'chord',
          target: 'Cm'
        }
      },
      {
        id: 'step-3',
        title: 'The Suspended Chord',
        content: 'Suspended chords float. Replace the 3rd with a 4th (F). Play **Csus4** (C - F - G).',
        targetTool: 'chordcapture',
        validationCriteria: {
          type: 'chord',
          target: 'Csus4'
        }
      }
    ]
  },
  {
    id: 'scale-101',
    title: 'Mode Detective',
    description: 'Identify Dorian and Phrygian modes with Scale Sleuth.',
    category: 'theory',
    difficulty: 'intermediate',
    x: 300,
    y: 50,
    prerequisites: ['chord-101'],
    steps: [
      {
        id: 'step-1',
        title: 'The Major Scale',
        content: 'Scales are families of notes. The **C Major Scale** is all white keys: C, D, E, F, G, A, B. Play these notes in any order to be detected.',
        targetTool: 'scalesleuth',
        validationCriteria: {
          type: 'scale',
          target: 'C Major'
        }
      },
      {
        id: 'step-2',
        title: 'The Dorian Mode',
        content: 'Dorian is Major with a flat 3rd and flat 7th. It sounds "jazzy" or "folky". Play white keys starting on D (D, E, F, G, A, B, C). usage: **b3, b7**.',
        targetTool: 'scalesleuth',
        validationCriteria: {
          type: 'scale',
          target: 'D Dorian'
        }
      },
      {
        id: 'step-3',
        title: 'The Phrygian Mode',
        content: 'Phrygian is Minor with a flat 2nd. It sounds "exotic" or "spanish". Play white keys starting on E (E, F, G, A, B, C, D). Usage: **b2, b3, b6, b7**.',
        targetTool: 'scalesleuth',
        validationCriteria: {
          type: 'scale',
          target: 'E Phrygian'
        }
      }
    ]
  },
  {
    id: 'chord-201',
    title: 'Jazz Harmony',
    description: 'Construct lush 7th chords for jazz voicings.',
    category: 'theory',
    difficulty: 'advanced',
    x: 450,
    y: 0,
    prerequisites: ['scale-101'],
    steps: [
      {
        id: 'step-1',
        title: 'The Major 7th',
        content: 'Add a 7th note (B) to your C Major triad. Play **C Maj7** (C - E - G - B). It sounds dreamy and resolved.',
        targetTool: 'chordcapture',
        validationCriteria: {
          type: 'chord',
          target: 'CMaj7'
        }
      },
      {
        id: 'step-2',
        title: 'The Dominant 7th',
        content: 'Flatten the 7th (B -> Bb). This creates tension. Play **C7** (C - E - G - Bb). (Note: Try G7 if C7 is too low: G-B-D-F). Let\'s try **G7**.',
        targetTool: 'chordcapture',
        validationCriteria: {
          type: 'chord',
          target: 'G7'
        }
      },
      {
        id: 'step-3',
        title: 'The Minor 7th',
        content: 'Smooth and cool. Play a **D Minor 7** (D - F - A - C).',
        targetTool: 'chordcapture',
        validationCriteria: {
          type: 'chord',
          target: 'Dm7'
        }
      }
    ]
  },
  {
    id: 'scale-201',
    title: 'Exotic Scales',
    description: 'Explore non-western and advanced mode colors.',
    category: 'theory',
    difficulty: 'advanced',
    x: 500,
    y: 100,
    prerequisites: ['scale-101'],
    steps: [
      {
        id: 'step-1',
        title: 'Harmonic Minor',
        content: 'Aladdin\'s sound. Play A Minor but raise the 7th (G -> G#). Notes: A, B, C, D, E, F, G#.',
        targetTool: 'scalesleuth',
        validationCriteria: {
          type: 'scale',
          target: 'A Harmonic Minor'
        }
      },
      {
        id: 'step-2',
        title: 'Mixolydian Rock',
        content: 'The "Classic Rock" scale. Major with a flat 7th. Play G Mixolydian (all white keys starting on G).',
        targetTool: 'scalesleuth',
        validationCriteria: {
          type: 'scale',
          target: 'G Mixolydian'
        }
      }
    ]
  }
];
