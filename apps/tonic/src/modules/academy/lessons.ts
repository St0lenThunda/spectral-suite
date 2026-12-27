import { audioLessons } from './lessons/audioLessons';
import { orbitLessons } from './lessons/orbitLessons';
import { rhythmLessons } from './lessons/rhythmLessons';
import { theoryLessons } from './lessons/theoryLessons';
import type { Lesson, LessonStep } from './lessons/types';

export type { Lesson, LessonStep };

export const lessons: Lesson[] = [
  ...audioLessons,
  ...theoryLessons,
  ...rhythmLessons,
  ...orbitLessons
];
