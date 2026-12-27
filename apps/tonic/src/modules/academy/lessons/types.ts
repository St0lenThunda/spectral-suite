export interface LessonStep {
  id: string;
  title: string;
  content: string; // Markdown supported
  targetTool: 'auratune' | 'frequencyflow' | 'chordcapture' | 'pocketengine' | 'scalesleuth' | 'harmonicorbit' | 'dashboard';
  validationCriteria?: {
    type: 'pitch' | 'chord' | 'rhythm' | 'frequency' | 'scale' | 'orbit';
    target: string | number; // e.g. 'C Major'
    tolerance?: number; // e.g. +/- 5 cents
  };
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  category: 'theory' | 'audio' | 'rhythm';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  x: number;
  y: number;
  prerequisites?: string[];
  steps: LessonStep[];
}
