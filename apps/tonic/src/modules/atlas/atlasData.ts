/**
 * atlasData — Static Tutorials, Quiz Bank, Glossary & Navigation Sections for Project Atlas
 *
 * @module modules/atlas/atlasData
 */

export interface QuizQuestion {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface TutorialExample {
  label: string;
  code: string;
  explanation: string;
  file?: string;
  line?: number;
}

export interface TutorialSection {
  title: string;
  subtitle: string;
  content: string;
  examples: TutorialExample[];
}

export const sections = [
  { id: 'intro',        label: 'Welcome',         icon: '🚀' },
  { id: 'architecture', label: 'Architecture',    icon: '🏛️' },
  { id: 'audio',        label: 'Audio Engine',    icon: '🎙️' },
  { id: 'typescript',   label: 'TypeScript',      icon: 'TS' },
  { id: 'vue',          label: 'Vue 3',           icon: 'V'  },
  { id: 'pinia',        label: 'Pinia State',     icon: '🍍' },
  { id: 'quiz',         label: 'Quiz',            icon: '🧠' },
  { id: 'modules',      label: 'Module Explorer', icon: '📂' }
];

export const quizBank: QuizQuestion[] = [
  {
    question: 'Which Vue primitive automatically re-calculates its value only when its dependencies change?',
    options: ['ref()', 'watch()', 'computed()', 'nextTick()'],
    correct: 2,
    explanation: 'computed() is lazy — it only re-runs its function when the specific refs it reads have changed. This makes it more efficient than watch() for calculating derived values.'
  },
  {
    question: 'You want to run some code the moment your component first appears on screen. Which lifecycle hook do you use?',
    options: ['onUnmounted()', 'onActivated()', 'onMounted()', 'onDeactivated()'],
    correct: 2,
    explanation: 'onMounted() fires once the component\'s HTML has been added to the DOM. It\'s the perfect place to start audio nodes or fetch data.'
  },
  {
    question: 'An oscillator node keeps playing audio even after the user navigates away. Which hook should have been used to stop it?',
    options: ['onMounted()', 'onUnmounted()', 'watch()', 'provide()'],
    correct: 1,
    explanation: 'onUnmounted() runs just before Vue removes the component. It\'s our last chance to `.stop()` oscillators and prevent audio memory leaks.'
  },
  {
    question: 'Why do we use `shallowRef` for large audio buffers (Float32Array) instead of a regular `ref`?',
    options: [
      'shallowRef is faster to type',
      'shallowRef skips deep reactivity tracking, preventing browser rendering lag on huge arrays',
      'ref() doesn\'t support typed arrays',
      'shallowRef automatically converts arrays to numbers'
    ],
    correct: 1,
    explanation: 'Vue\'s ref() recursively makes every property of an object reactive, which is expensive for a 2048-element Float32Array. shallowRef only watches the top-level reference, so replacing the buffer is reactive but iterating it isn\'t.'
  },
  {
    question: 'How does a deeply nested child component access a value without having props drilled through 10 parent components?',
    options: ['It reads from localStorage', 'It uses inject() to receive a value provided by an ancestor', 'It uses watch() on the parent', 'It calls useAudioEngine() directly'],
    correct: 1,
    explanation: 'provide() lets a parent "broadcast" a value down the component tree. Any child, no matter how deep, can call inject() to receive it. This avoids messy "prop drilling".'
  },
  {
    question: 'What is the purpose of `storeToRefs` when using a Pinia store?',
    options: [
      'It converts refs into a Pinia store',
      'It turns Pinia state into reactive refs so the UI updates automatically when state changes',
      'It saves the store to localStorage',
      'It deletes a store when the component unmounts'
    ],
    correct: 1,
    explanation: 'If you destructure a Pinia store directly (e.g., `const { tempo } = useRhythmStore()`), you lose reactivity. `storeToRefs` wraps each state property in a ref, so the template keeps updating.'
  },
  {
    question: 'Why does Spectral Suite disable `echoCancellation` and `noiseSuppression` on the microphone?',
    options: [
      'To make the app louder',
      'Because browser VoIP processing removes faint harmonics needed for chord recognition',
      'To save CPU resources',
      'Those settings don\'t exist on the Web Audio API'
    ],
    correct: 1,
    explanation: 'Browser "enhancement" modes are designed for voice calls — they aggressively remove the subtle overtones that define a chord\'s colour. We need the raw, unprocessed signal to identify intervals accurately.'
  },
  {
    question: 'Which Vite feature does Atlas use to discover all module files dynamically at build time?',
    options: ['require()', 'import.meta.glob()', 'fs.readdir()', 'fetch()'],
    correct: 1,
    explanation: 'import.meta.glob() is a Vite-only build tool that resolves a glob pattern and returns a map of matching file paths to lazy loader functions. It runs at compile time, so the server never needs to scan the filesystem at runtime.'
  }
];

export const importDictionary: Record<string, string> = {
  'useAudioEngine':        'The master key that starts/stops the Web Audio API context and coordinates global synchronization.',
  'shallowRef':            'A lightweight version of ref() used for large audio buffers (like Float32Array) to prevent browser rendering lag.',
  'onMounted':             'A lifecycle hook that runs when a component is first added to the screen. Perfect for starting audio nodes.',
  'onUnmounted':           'Runs just before a component is destroyed. We use this to stop oscillators and prevent memory leaks.',
  'computed':              'A smart variable that automatically re-calculates itself only when its "dependencies" change (Efficiency champion).',
  'watch':                 'A listener that runs code whenever a variable changes. We use it to update audio parameters in real-time.',
  'ref':                   'The basic building block of Vue reactivity. Use this for single values like toggles, numbers, or strings.',
  'defineAsyncComponent': 'Lazy-loads modules only when the user clicks them. This keeps the initial app loading lightning fast.',
  'provide':               'Allows a parent component to "broadcast" a value to all its children, no matter how deep they are.',
  'inject':                'Used by a child to "hear" a value broadcasted by a parent via provide().',
  'nextTick':              'A utility that waits until the next screen redraw is finished before running code.',
  'onActivated':           'Used with <KeepAlive>. Runs when a hidden tab is brought back to the foreground.',
  'onDeactivated':         'Used with <KeepAlive>. Runs when a tab is hidden but not destroyed.',
  'storeToRefs':           'A Pinia utility that turns state into reactive refs so they stay synchronized with the UI.',
  'useRhythmStore':        'The global source of truth for Tempo, Subdivision, and the master metronome pulse.',
  'usePlatformStore':      'Handles cross-device persistence, user preferences, and platform-specific logic.',
  'SongDatabase':          'A curated collection of harmonic data from thousands of songs used for recommendation.',
  'RecommendationEngine':  'The brain that calculates which chords or songs feel "similar" based on music theory.',
  'ChordEngine':           'The logic core that identifies complex chords (like Cmin7b5) from raw pitch input.',
  'TonnetzMapper':         'The geometry engine that converts abstract pitch classes into X,Y coordinates on the lattice.'
};

export const tutorials: Record<string, TutorialSection> = {
  architecture: {
    title: 'System Architecture',
    subtitle: 'Building a modular music exploration engine.',
    content: 'Spectral Suite is designed as a Mono-Repo. The "Core" package handles all music theory math and heavy audio lift, while the "Tonic" app handles the visual presentation and user interaction.',
    examples: [
      {
        label: 'Mono-Repo Structure',
        code: 'packages/core/ -> Music Logic\napps/tonic/ -> Visual UI',
        explanation: 'Separating the math from the visuals allows us to swap the UI entirely without breaking the instrument logic.',
        file: 'packages/core/src/index.ts',
        line: 1
      },
      {
        label: 'Plug-and-Play Tools',
        code: '<TonnetzModule v-if="active" />',
        explanation: 'Every tool is an independent module. This ensures that adding a new visualizer doesn\'t slow down existing ones.',
        file: 'apps/tonic/src/App.vue',
        line: 358
      }
    ]
  },
  audio: {
    title: 'The Audio Engine',
    subtitle: 'Low-latency physics on the web.',
    content: 'We use the Web Audio API for high-fidelity sound. In Spectral Suite, we keep the audio stream "raw" (no echo cancellation or noise suppression) for the most accurate harmonic analysis possible.',
    examples: [
      {
        label: 'Raw Audio Mode',
        code: 'echoCancellation: false\nnoiseSuppression: false',
        explanation: 'Browser processing (VoIP mode) "cleans" audio but removes the faint harmonics we need for chord recognition.',
        file: 'packages/core/src/audio/AudioEngine.ts',
        line: 62
      },
      {
        label: 'Audio Node Graph',
        code: 'source -> gain -> analyser',
        explanation: 'We route audio through a Gain node for global volume before it hits the Analyser for visual spectral data.',
        file: 'packages/core/src/audio/AudioEngine.ts',
        line: 79
      }
    ]
  },
  typescript: {
    title: 'TypeScript: The Guard Rails',
    subtitle: 'Why we use types in a music app.',
    content: 'TypeScript helps us catch bugs before the app even runs. In an audio engine, if you pass a "String" where a "Float" should be, the engine might clip or crash. TypeScript prevents this by checking every value\'s type at compile time — before your code ever runs in the browser.',
    examples: [
      {
        label: 'Interface — Designing a Data Shape',
        code: `export interface StairStep {
  cents: number;      // How far above root (in cents)
  label: string;      // Display label e.g. "Full Bend"
  isTarget: boolean;  // Is this the goal step?
  isBluesZone: boolean; // ¼-tone bend territory
}`,
        explanation: 'An interface is a "blueprint" for an object. It tells TypeScript exactly which properties are allowed and what type each one must be. If BendTrainer ever returned {cents: "hello"}, TS would catch it instantly.',
        file: 'packages/core/src/theory/useBendTrainer.ts',
        line: 22
      },
      {
        label: 'Generic Ref — Typed Reactive Values',
        code: `// The <number | null> inside the angle brackets is a "Generic".
// It tells TypeScript what TYPE the ref can hold.
// null means "no pitch detected yet".
const pitch = ref<number | null>(null);
const currentNote = ref<string | null>(null);`,
        explanation: 'Generics let you parameterize a type. ref<number | null> means "this ref holds either a number OR null". If you ever tried to set pitch.value = "A4", TypeScript would throw an error immediately.',
        file: 'packages/core/src/audio/usePitch.ts',
        line: 46
      },
      {
        label: 'Interface with Optional Props (the ? operator)',
        code: `export interface PitchConfig {
  smoothing?: number;         // ? means optional
  averagingWindowMs?: number; // ? means optional
  dynamicsResetThreshold?: number;
}

// Calling it with or without config both work:
usePitch()                           // ✅ No config
usePitch({ smoothing: 3 })          // ✅ Partial config`,
        explanation: 'The ? after a property name makes it optional. This lets us call usePitch() with zero arguments or with only the settings we care about — without TypeScript complaining about "missing" fields.',
        file: 'packages/core/src/audio/usePitch.ts',
        line: 25
      },
      {
        label: 'Union Types — Either/Or Values',
        code: `// A union type uses the | (pipe) character.
// It means "this value can be one of these specific options".
type BendState = 'idle' | 'bending' | 'onTarget';

// ContextDrawer's side prop uses a union type:
// side can ONLY be 'left' or 'right' — nothing else.
side?: 'left' | 'right';`,
        explanation: 'Union types are like a multiple-choice constraint. TypeScript will refuse to compile if you pass side="top" to ContextDrawer. This prevents entire categories of runtime bugs.',
        file: 'apps/tonic/src/components/ui/ContextDrawer.vue',
        line: 16
      },
      {
        label: 'defineEmits with TypeScript Generics',
        code: `// The <{ ... }> block defines the exact shape of every
// event this component is allowed to emit.
const emit = defineEmits<{
  ( e: 'complete' ): void;
  ( e: 'tool-change', tool: string ): void;
  ( e: 'quit' ): void;
}>();

// Now TypeScript checks our emits at the call site:
emit('complete');           // ✅ valid
emit('tool-change', 'auratune'); // ✅ valid
// emit('explode');         // ❌ TypeScript error!`,
        explanation: 'Typed emits mean that if you rename an event or forget to pass a required argument, TypeScript catches it immediately. This is especially important as apps grow and components are reused.',
        file: 'apps/tonic/src/modules/academy/LessonRunner.vue',
        line: 19
      },
      {
        label: 'Type Guards — Narrowing at Runtime',
        code: `// This filter uses a "type predicate" (p): p is number
// to tell TypeScript that after the filter, the array
// contains ONLY numbers — never null.
const validPitches = medianBuffer.filter(
  (p): p is number => p !== null
);

// TypeScript now knows validPitches is number[], not (number | null)[]
const sorted = [...validPitches].sort((a, b) => a - b);`,
        explanation: 'Type guards narrow a broad type (number | null) to a specific one at runtime. Without the (p): p is number predicate, TypeScript would still think the filtered array might contain nulls and would refuse to let us call .sort().',
        file: 'packages/core/src/audio/usePitch.ts',
        line: 193
      },
      {
        label: 'Constants — Named, Documented Magic Numbers',
        code: `// ❌ Without constants — what do these numbers mean?
const force = (target - pos) * 0.08;
velocity *= 0.82;

// ✅ With constants — self-documenting physics
// SCREAMING_SNAKE_CASE signals: "this never changes"
const SPRING_TENSION = 0.08; // How hard it pulls (snappier = higher)
const SPRING_FRICTION = 0.82; // How fast it slows (1.0 = never stops)

const force = (target - pos) * SPRING_TENSION;
velocity *= SPRING_FRICTION;`,
        explanation: 'Constants serve two jobs: (1) give meaning to numbers that would otherwise be cryptic, and (2) make it easy to tune values in one place. SCREAMING_SNAKE_CASE is a universal convention that shouts "I am never reassigned" — helping collaborators understand the code at a glance.',
        file: 'apps/tonic/src/modules/auratune/AuraTuneModule.vue',
        line: 93
      },
      {
        label: 'InjectionKey — Typed provide/inject Tokens',
        code: `import type { InjectionKey, Ref } from 'vue';

// Step 1: Define the SHAPE of what will be provided.
interface HarmonicSelectionState {
  selectedKeyIdx: Ref<number | null>;
  activeKeys: Ref<FifthsKeyEntry[]>;
}

// Step 2: Create a TYPED key (a Symbol — guaranteed unique).
// InjectionKey<T> tells TypeScript what T to expect on inject().
export const HARMONIC_SELECTION_KEY: InjectionKey<HarmonicSelectionState> =
  Symbol('harmonic-selection');`,
        explanation: 'An InjectionKey is a Vue + TypeScript pattern that makes provide/inject type-safe. Without it, inject() returns `unknown` and you lose all type checking. With it, TypeScript knows EXACTLY what shape the injected value will have — no casting needed.',
        file: 'apps/tonic/src/composables/harmonicKeys.ts',
        line: 103
      }
    ]
  },
  vue: {
    title: 'Vue 3: Reactive Harmony',
    subtitle: 'Building responsive interfaces that feel alive.',
    content: 'Vue 3\'s Composition API makes state management feel natural. Instead of scattered event callbacks, you declare reactive data with ref() and computed(), and Vue automatically keeps your UI in sync — like a live wire between your logic and your screen.',
    examples: [
      {
        label: 'ref() — The Basic Reactive Variable',
        code: `// ref() wraps a plain value in a reactive container.
// When you change .value, Vue re-renders the UI automatically.
const isSettingsOpen = ref(false);

// In the template, Vue "unwraps" it — no .value needed:
// <div v-if="isSettingsOpen">...</div>

// In script, you always use .value:
isSettingsOpen.value = true; // Triggers re-render`,
        explanation: 'ref() is Vue\'s simplest reactive primitive. "Reactive" means the UI is always a live reflection of the data. You never manually update DOM elements — you just change the value and Vue handles everything.',
        file: 'apps/tonic/src/modules/auratune/AuraTuneModule.vue',
        line: 46
      },
      {
        label: 'computed() — Derived State (Automatic Caching)',
        code: `// computed() creates a value that derives from other refs.
// Vue caches the result and ONLY re-calculates when
// the refs it reads actually change.
const toneQuality = computed(() => {
  if (!clarity.value) return 0;
  return Math.round(clarity.value * 100);
});

// The template reads it like any other value:
// <span>{{ toneQuality }}%</span>`,
        explanation: 'computed() is like a spreadsheet formula. If clarity.value doesn\'t change at all between renders, Vue skips the recalculation entirely. This is much more efficient than recalculating inside the template on every frame.',
        file: 'apps/tonic/src/modules/auratune/AuraTuneModule.vue',
        line: 208
      },
      {
        label: 'watch() — Reacting to Changes',
        code: `// watch() runs a function as a SIDE EFFECT whenever
// the watched ref changes. It does NOT return a value.
// Perfect for: starting audio, fetching data, stopping oscillators.

watch(isInitialized, (newVal) => {
  // 'newVal' is what isInitialized just became
  if (newVal) activate(); // Start audio engine
});

// Watch multiple values at once with an array:
watch([isDroneActive, droneVolume, currentNote], () => {
  // runs when ANY of the three change
});`,
        explanation: 'watch() is for running code in response to a change, not for calculating a value. A common mistake is trying to use watch where computed would be better. Rule: if you\'re returning a value, use computed. If you\'re running a side effect (audio, DOM, network), use watch.',
        file: 'apps/tonic/src/modules/auratune/AuraTuneModule.vue',
        line: 42
      },
      {
        label: 'Lifecycle Hooks — onMounted / onUnmounted',
        code: `// onMounted() runs ONCE after Vue adds this component to the page.
// Perfect for starting audio processing.
onMounted(() => {
  activate();      // Start microphone
  startAnimation(); // Start requestAnimationFrame loop
});

// onUnmounted() runs ONCE just before Vue removes this component.
// This is our LAST CHANCE to clean up resources!
onUnmounted(() => {
  deactivate();                    // Release microphone
  cancelAnimationFrame(animationId); // Stop animation loop
});`,
        explanation: 'Every component has a lifecycle: Created → Mounted → Updated → Unmounted. onMounted and onUnmounted are the most important hooks for audio apps because oscillators and animation loops keep running even after the component disappears. Forgetting onUnmounted causes audio "ghost" bugs.',
        file: 'apps/tonic/src/modules/auratune/AuraTuneModule.vue',
        line: 25
      },
      {
        label: 'KeepAlive Hooks — onActivated / onDeactivated',
        code: `// Vue's <KeepAlive> wrapper prevents a component from being destroyed
// when the user switches tabs. Instead, it is "paused" (deactivated).
// These hooks fire when the user switches between cached modules.

onActivated(() => {
  activate();       // User came back to this tool
  startAnimation(); // Resume the 60fps render loop
});

onDeactivated(() => {
  deactivate();                    // User left — stop audio
  cancelAnimationFrame(animationId); // Save CPU
});`,
        explanation: 'Without KeepAlive hooks, switching tabs would mean destroying and recreating the entire audio context. With them, we can "pause" the module — the component stays alive in memory but its heavy work is temporarily stopped.',
        file: 'apps/tonic/src/modules/auratune/AuraTuneModule.vue',
        line: 33
      },
      {
        label: 'defineProps with withDefaults()',
        code: `// defineProps defines what data a PARENT must/can pass in.
// withDefaults() sets fallback values for optional props.
const props = withDefaults(defineProps<{
  isOpen: boolean;
  title?: string;        // ? = optional
  side?: 'left' | 'right'; // Union type — only these two values
}>(), {
  side: 'right'  // If parent doesn't pass 'side', default to 'right'
});

// Parent usage:
// <ContextDrawer :is-open="true" title="Settings" />`,
        explanation: 'Props flow data DOWN from parent to child. defineProps declares what your component accepts. withDefaults fills in sensible defaults so callers don\'t have to specify every single prop every single time.',
        file: 'apps/tonic/src/components/ui/ContextDrawer.vue',
        line: 11
      },
      {
        label: 'Template Slots — Plug-and-Play Content Holes',
        code: `// In the child component (LocalSettingsDrawer.vue):
// <slot /> creates a "hole" where parent content goes.

// In the parent component (AuraTuneModule.vue):
// Named slots let you inject content into specific "holes".
<LocalSettingsDrawer :is-open="isSettingsOpen">
  <template #General>
    <!-- This HTML is injected into the #General slot -->
    <SettingsToggle ... />
  </template>

  <template #Tuning>
    <!-- This HTML is injected into the #Tuning slot -->
    <input type="range" v-model="concertA" />
  </template>
</LocalSettingsDrawer>`,
        explanation: 'Slots are Vue\'s content injection system. The drawer component does not know or care what content goes inside it — it just provides named "holes". Each module fills those holes with its own settings. This is how one drawer component powers every single module in the app.',
        file: 'apps/tonic/src/modules/auratune/AuraTuneModule.vue',
        line: 329
      },
      {
        label: 'provide() — Broadcasting State Down the Tree',
        code: `// In HarmonicOrbitModule.vue (the PARENT / Provider)
import { provide } from 'vue';
import { HARMONIC_SELECTION_KEY } from '../../composables/harmonicKeys';

// Call provide() at the top of the parent component.
// The key is our typed Symbol. The value matches the interface.
provide(HARMONIC_SELECTION_KEY, {
  selectedKeyIdx,  // Ref<number | null>
  activeKeys,      // Ref<FifthsKeyEntry[]>
  currentTriadNotes // Ref<string[]>
});

// Now ANY descendant component can inject this,
// no matter how many layers deep it is.`,
        explanation: 'provide() "broadcasts" reactive state from a parent component. It\'s the solution to prop drilling — instead of passing selectedKeyIdx through 4 levels of component props, the Orbit module provides it once and the deeply-nested TonnetzPreview injects it directly.',
        file: 'apps/tonic/src/modules/harmonicorbit/HarmonicOrbitModule.vue',
        line: 310
      },
      {
        label: 'inject() — Receiving Provided State in a Child',
        code: `// In TonnetzPreview.vue (the CHILD / Consumer)
import { inject } from 'vue';
import { HARMONIC_SELECTION_KEY } from '../../composables/harmonicKeys';

// inject() reaches UP the component tree to find the nearest
// ancestor that called provide() with the same key.
// TypeScript knows the exact shape because of InjectionKey<T>.
const selection = inject(HARMONIC_SELECTION_KEY);

// Guard against cases where no parent provides the key:
if (!selection) return; // Graceful fallback

// Now we have full type-safe access to the parent's state:
const idx = selection.selectedKeyIdx.value; // number | null`,
        explanation: 'inject() is the "receiver" side of provide(). Notice TonnetzPreview imports NO data as props — it has zero prop declarations. It gets everything from inject(). This keeps the component tree clean and means you can move TonnetzPreview anywhere in the app without changing any parent components.',
        file: 'apps/tonic/src/modules/harmonicorbit/TonnetzPreview.vue',
        line: 41
      }
    ]
  },
  pinia: {
    title: 'Pinia: The Central Hub',
    subtitle: 'Global state for complex instruments.',
    content: 'Instead of passing props through 10 layers of components, we use Pinia to store global settings like Tempo and Global Gain. Every module "taps into" this master pulse.',
    examples: [
      {
        label: 'Stores',
        code: 'const store = useAudioEngineStore();',
        explanation: 'The Audio Engine status is shared globally across the entire app via this Pinia store.',
        file: 'packages/core/src/audio/useAudioEngine.ts',
        line: 6
      }
    ]
  }
};
