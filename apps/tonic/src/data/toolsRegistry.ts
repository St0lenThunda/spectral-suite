export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
}

export const ALL_TOOLS: ToolDefinition[] = [
  {
    id: 'auratune',
    name: 'AuraTune',
    description: 'Immersive reactive visualizer for melodic exploration and visual performance.',
    icon: '🎵',
    color: 'from-sky-500 to-blue-600'
  },
  {
    id: 'chordcapture',
    name: 'Session View',
    description: 'Real-time harmonic recognition, editing, and analysis flow.',
    icon: '🎸',
    color: 'from-indigo-500 to-purple-600'
  },
  {
    id: 'pocketengine',
    name: 'Pocket Engine',
    description: 'Rhythm & timing diagnostic. Master your internal clock.',
    icon: '⏱️',
    color: 'from-rose-500 to-orange-600'
  },
  {
    id: 'frequencyflow',
    name: 'Frequency Flow',
    description: 'Engineering-grade spectral analysis. See the physics of your sound.',
    icon: '🌊',
    color: 'from-cyan-500 to-blue-600'
  },
  {
    id: 'tracktracer',
    name: 'TrackTracer',
    description: 'Forensic song deconstruction. Extract BPM, Key, and structural DNA from audio files.',
    icon: '🧪',
    color: 'from-blue-600 to-cyan-500'
  },
  {
    id: 'harmonicorbit',
    name: 'Harmonic Orbit',
    description: 'Explore the colorful world of Musical Families on the Harmony Wheel.',
    icon: '🪐',
    color: 'from-indigo-600 to-sky-500'
  },
  {
    id: 'tonnetz',
    name: 'Tonnetz Lab',
    description: 'Neo-Riemannian tone network. Explore triads as geometric triangles.',
    icon: '🔺',
    color: 'from-violet-600 to-indigo-500'
  },
  {
    id: 'melodymirror',
    name: 'Melody Mirror',
    description: 'Ear training game. Listen to melodies and play them back.',
    icon: '👂',
    color: 'from-emerald-500 to-teal-600'
  },
  {
    id: 'resonancelab',
    name: 'Resonance Lab',
    description: 'Forensic frequency analysis. Discover and mirror the physical resonance of objects.',
    icon: '💎',
    color: 'from-emerald-400 to-cyan-500'
  },
  {
    id: 'bendtrainer',
    name: 'Pitch Stairway',
    description: 'Precision pitch practice. Master half, full, and blues bends to heaven.',
    icon: '🪜',
    color: 'from-amber-500 to-orange-700'
  },
  {
    id: 'atlas',
    name: 'Project Atlas',
    description: 'Explore the source code, dependencies, and master the Spectral Suite architecture.',
    icon: '📂',
    color: 'from-indigo-600 to-blue-800'
  },
  {
    id: 'academy',
    name: 'Spectral Academy',
    description: 'Interactive music theory lessons. Learn via active performance.',
    icon: '🎓',
    color: 'from-emerald-600 to-green-500'
  }
];

export const DEFAULT_ENABLED_TOOLS: Record<string, boolean> = {
  auratune: true,
  scalesleuth: true,
  chordcapture: true,
  pocketengine: true,
  frequencyflow: true,
  tracktracer: true,
  harmonicorbit: true,
  tonnetz: true,
  chordforge: true,
  melodymirror: true,
  resonancelab: true,
  bendtrainer: true,
  atlas: true,
  academy: false
};
