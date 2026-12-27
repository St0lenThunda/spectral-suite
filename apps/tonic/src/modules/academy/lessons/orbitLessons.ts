import type { Lesson } from './types';

export const orbitLessons: Lesson[] = [
  {
    id: 'orbit-101',
    title: 'The Circle of Fifths',
    description: 'Navigate the map of musical keys.',
    category: 'theory',
    difficulty: 'beginner',
    x: 250,
    y: 200,
    prerequisites: ['chord-101'],
    steps: [
      {
        id: 'step-1',
        title: 'Home Base (C Major)',
        content: 'The Circle of Fifths maps all 12 keys. At the very top is **C Major**. It has no sharps or flats. Click the big "C" segment at the top.',
        targetTool: 'harmonicorbit',
        validationCriteria: {
          type: 'orbit',
          target: 'C'
        }
      },
      {
        id: 'step-2',
        title: 'The Fifth (G Major)',
        content: 'Move one step clockwise. This is a "Perfect Fifth" away. Click **G Major**. Notice it has 1 Sharp (#).',
        targetTool: 'harmonicorbit',
        validationCriteria: {
          type: 'orbit',
          target: 'G'
        }
      },
      {
        id: 'step-3',
        title: 'The Fourth (F Major)',
        content: 'Go back to C, then one step counter-clockwise. This is a "Perfect Fourth". Click **F Major**. It has 1 Flat (b).',
        targetTool: 'harmonicorbit',
        validationCriteria: {
          type: 'orbit',
          target: 'F'
        }
      }
    ]
  },
  {
    id: 'orbit-102',
    title: 'Relative Minors',
    description: 'Discover the sad cousins of happy keys.',
    category: 'theory',
    difficulty: 'intermediate',
    x: 350,
    y: 280,
    prerequisites: ['orbit-101'],
    steps: [
      {
        id: 'step-1',
        title: 'C Major',
        content: 'Start at **C Major** again. Click it to center the map.',
        targetTool: 'harmonicorbit',
        validationCriteria: {
          type: 'orbit',
          target: 'C'
        }
      },
      {
        id: 'step-2',
        title: 'The Relative Minor (Am)',
        content: 'Look inside the circle, directly under C. You see **Am** (A Minor). They share the exact same notes (all white keys)! Click key "A" on the outer ring to switch to A Major context... wait, actually just click **C** again.',
        targetTool: 'harmonicorbit',
        validationCriteria: {
          type: 'orbit',
          target: 'C'
        }
      },
      {
        id: 'step-3',
        title: 'Finding A Minor',
        content: 'The A Minor scale is just the C Major scale starting on A. To switch to the "A" universe, click the **A** slice on the outer ring (3 steps clockwise).',
        targetTool: 'harmonicorbit',
        validationCriteria: {
          type: 'orbit',
          target: 'A'
        }
      }
    ]
  },
  {
    id: 'orbit-201',
    title: 'Chord Degrees & Functions',
    description: 'Master the seven chord degrees and learn when, why, and how to use them.',
    category: 'theory',
    difficulty: 'advanced',
    x: 450,
    y: 350,
    prerequisites: ['orbit-102'],
    steps: [
      {
        id: 'step-1',
        title: 'Roman Numeral System',
        content: 'Each chord has a job in a key. We number them with Roman Numerals (I, ii, iii, IV, V, vi, vii°). **Capital = Major**, **lowercase = minor**, **° = diminished**. Select **C Major** to begin.',
        targetTool: 'harmonicorbit',
        validationCriteria: {
          type: 'orbit',
          target: 'C'
        }
      },
      {
        id: 'step-2',
        title: 'I - Tonic (Home)',
        content: '**The Tonic (I)** is home base. It feels stable and resolved. In C Major, this is **C Major**. **When:** Start/end songs. **Why:** Establishes the key. **How:** Use it to create a sense of arrival and rest.',
        targetTool: 'harmonicorbit',
        validationCriteria: {
          type: 'orbit',
          target: 'G'
        }
      },
      {
        id: 'step-3',
        title: 'IV - Subdominant (Builder)',
        content: '**The Subdominant (IV)** builds tension gently. In C Major, this is **F Major** (one step counter-clockwise). **When:** Pre-chorus, transitions. **Why:** Creates movement away from home. **How:** Common progressions: I-IV-V-I or I-IV-I. Click **F**.',
        targetTool: 'harmonicorbit',
        validationCriteria: {
          type: 'orbit',
          target: 'F'
        }
      },
      {
        id: 'step-4',
        title: 'V - Dominant (Tension)',
        content: '**The Dominant (V)** wants to resolve home. In C Major, this is **G Major** (one step clockwise from C). **When:** Before choruses, endings. **Why:** Creates maximum tension. **How:** Almost always resolves to I (V→I). Try adding a 7th (G7) for more pull! Click **G**.',
        targetTool: 'harmonicorbit',
        validationCriteria: {
          type: 'orbit',
          target: 'G'
        }
      },
      {
        id: 'step-5',
        title: 'vi - Submediant (Deceptive)',
        content: '**The Submediant (vi)** is the "sad cousin" of I. In C Major, this is **A Minor** (three steps clockwise, look at inner ring). **When:** Deceptive cadences (V→vi instead of V→I). **Why:** Surprises the ear. **How:** Try I-V-vi-IV (the "pop chord progression"). Click **A**.',
        targetTool: 'harmonicorbit',
        validationCriteria: {
          type: 'orbit',
          target: 'A'
        }
      },
      {
        id: 'step-6',
        title: 'ii - Supertonic (Pre-Dominant)',
        content: '**The Supertonic (ii)** leads to V beautifully. In C Major, this is **D Minor**. **When:** Before the Dominant. **Why:** Smoother approach to V than IV. **How:** Classic: I-ii-V-I or ii-V-I (jazz favorite). Often voiced as ii7. Select **C** again to see the pattern.',
        targetTool: 'harmonicorbit',
        validationCriteria: {
          type: 'orbit',
          target: 'C'
        }
      },
      {
        id: 'step-7',
        title: 'iii - Mediant (Bridge)',
        content: '**The Mediant (iii)** sits between I and V. In C Major, this is **E Minor**. **When:** Transitions, bridges. **Why:** Shares notes with both I and vi; sounds dreamy. **How:** Less common, but great for: I-iii-IV or vi-iii-IV. Sounds like climbing upward.',
        targetTool: 'harmonicorbit'
      },
      {
        id: 'step-8',
        title: 'vii° - Leading Tone (Rare Tension)',
        content: '**The Leading Tone (vii°)** is diminished and unstable. In C Major, this is **B Diminished**. **When:** Rarely as a full chord. **Why:** Super tense; wants to resolve to I. **How:** Often appears as part of V7 (G7 contains B-D-F). Use sparingly for dramatic effect.',
        targetTool: 'harmonicorbit'
      },
      {
        id: 'step-9',
        title: 'Common Progressions',
        content: '**Practice these classic patterns:**\n\n- **I-IV-V-I** (Rock anthem)\n- **I-V-vi-IV** (Pop ballad)\n- **ii-V-I** (Jazz standard)\n- **I-vi-IV-V** (50s doo-wop)\n- **I-iii-vi-IV** (Dreamy ascent)\n\nNotice how each chord has a gravitational pull toward the next!',
        targetTool: 'harmonicorbit'
      },
      {
        id: 'step-10',
        title: 'Functional Harmony Groups',
        content: '**Chords group by function:**\n\n- **Tonic Family** (I, vi, iii): Stable, home-like\n- **Subdominant Family** (IV, ii): Builds tension, moves away\n- **Dominant Family** (V, vii°): Maximum tension, pulls home\n\n**Pro Tip:** You can substitute chords within the same family! Try vi instead of I for a sadder version of the same progression.',
        targetTool: 'harmonicorbit'
      }
    ]
  }
];
