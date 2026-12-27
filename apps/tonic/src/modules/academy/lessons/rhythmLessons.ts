import type { Lesson } from './types';

export const rhythmLessons: Lesson[] = [
  {
    id: 'rhythm-101',
    title: 'Internal Clock Training',
    description: 'Learn to keep perfect time with Pocket Engine.',
    category: 'rhythm',
    difficulty: 'beginner',
    x: -150,
    y: 100,
    prerequisites: [],
    steps: [
      {
        id: 'step-1',
        title: 'Calibrating Your Clock',
        content: 'Rhythm is about consistency. Pocket Engine measures your timing accuracy in milliseconds. Start the engine and try to clap or tap along with the click.',
        targetTool: 'pocketengine'
      },
      {
        id: 'step-2',
        title: 'Finding the Pocket',
        content: 'Hit the beat within +/- 30ms to score a "Perfect" hit. Get **10 Perfect hits** to proceed.',
        targetTool: 'pocketengine',
        validationCriteria: {
          type: 'rhythm',
          target: 10
        }
      },
      {
        id: 'step-3',
        title: 'Stabilization',
        content: 'Now try to maintain it. Get **20 Perfect hits** to prove your internal clock is stable.',
        targetTool: 'pocketengine',
        validationCriteria: {
          type: 'rhythm',
          target: 20
        }
      }
    ]
  },
  {
    id: 'rhythm-201',
    title: 'Rhythm Proficiency',
    description: 'Build endurance and consistency.',
    category: 'rhythm',
    difficulty: 'intermediate',
    x: -300,
    y: 200,
    prerequisites: ['rhythm-101'],
    steps: [
      {
        id: 'step-1',
        title: 'Warmup',
        content: 'Get in the groove. Score **5 Perfect hits** to start.',
        targetTool: 'pocketengine',
        validationCriteria: {
          type: 'rhythm',
          target: 5
        }
      },
      {
        id: 'step-2',
        title: 'Endurance Test',
        content: 'Prove your stability. Maintain the pocket for **40 Perfect hits** in a row. Don\'t rush!',
        targetTool: 'pocketengine',
        validationCriteria: {
          type: 'rhythm',
          target: 40
        }
      }
    ]
  }
];
