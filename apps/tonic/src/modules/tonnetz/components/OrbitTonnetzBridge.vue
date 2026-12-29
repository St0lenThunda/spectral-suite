<script setup lang="ts">
/**
 * OrbitTonnetzBridge.vue
 *
 * Side-by-side Harmonic Orbit wheel + very verbose harmonic correlation guide
 * displaying the exact same chord on both the Orbit and Tonnetz lattice.
 */
import { computed, ref } from 'vue';
import { useHarmonicOrbit } from '@spectralsuite/core';
import { useHarmonicTheory } from '../../../composables/useHarmonicTheory';

interface Props {
  selectedTriad: string[];
  selectedTriadType: 'major' | 'minor';
  lastTransform: string | null;
  mode?: 'wheel' | 'text' | 'full';
}

const props = withDefaults(defineProps<Props>(), {
  mode: 'full',
});

const emit = defineEmits<{
  (e: 'select-orbit-key', idx: number, type?: 'major' | 'minor'): void;
  (e: 'close'): void;
  (e: 'back-to-orbit'): void;
}>();

const harmonicOrbit = useHarmonicOrbit();
const { pitchClassIndex, pitchClassName } = useHarmonicTheory();
const activeGuideTab = ref<'geometry' | 'fifths' | 'transforms'>('geometry');

const activeKey = computed(() => {
  const idx = harmonicOrbit.selectedKeyIdx.value;
  if (idx === null) return null;
  return harmonicOrbit.activeKeys.value[idx] ?? null;
});

const neighborFourth = computed(() => {
  const idx = harmonicOrbit.selectedKeyIdx.value;
  if (idx === null) return null;
  return harmonicOrbit.activeKeys.value[(idx + 11) % 12] ?? null;
});

const neighborFifth = computed(() => {
  const idx = harmonicOrbit.selectedKeyIdx.value;
  if (idx === null) return null;
  return harmonicOrbit.activeKeys.value[(idx + 1) % 12] ?? null;
});

const currentRoot = computed(() => {
  if (props.selectedTriad.length > 0) return props.selectedTriad[0]!;
  return activeKey.value?.major ?? 'C';
});

const currentChordLabel = computed(() => {
  return `${currentRoot.value} ${props.selectedTriadType === 'major' ? 'Major' : 'Minor'}`;
});

const triadNotes = computed(() => {
  if (props.selectedTriad.length === 3) return props.selectedTriad;
  const pc = pitchClassIndex(currentRoot.value);
  const third = props.selectedTriadType === 'major' ? 4 : 3;
  return [currentRoot.value, pitchClassName(pc + third), pitchClassName(pc + 7)];
});

/** Exact Neo-Riemannian P, L, R targets computed from the currently displayed triad */
const transformTargets = computed(() => {
  const [root, third, fifth] = triadNotes.value;
  const rootPc = pitchClassIndex(root!);

  if (props.selectedTriadType === 'major') {
    const parallelMinorThird = pitchClassName(rootPc + 3);
    const relativeRoot = pitchClassName(rootPc + 9); // vi
    const leadingRoot = pitchClassName(rootPc + 4);  // iii
    const leadingFifth = pitchClassName(rootPc + 11);

    return {
      pName: `${root} Minor`,
      pNotes: [root, parallelMinorThird, fifth],
      pMove: `${third} moves down 1 semitone to ${parallelMinorThird} (keeps ${root} & ${fifth} anchored)`,
      rName: `${relativeRoot} Minor`,
      rNotes: [relativeRoot, root, third],
      rMove: `${fifth} moves up 2 semitones to ${relativeRoot} (keeps ${root} & ${third} anchored)`,
      lName: `${leadingRoot} Minor`,
      lNotes: [third, fifth, leadingFifth],
      lMove: `${root} moves down 1 semitone to ${leadingFifth} (keeps ${third} & ${fifth} anchored)`,
    };
  } else {
    const parallelMajorThird = pitchClassName(rootPc + 4);
    const relativeRoot = pitchClassName(rootPc + 3); // III
    const relativeFifth = pitchClassName(rootPc + 10);
    const leadingRoot = pitchClassName(rootPc + 8);  // VI

    return {
      pName: `${root} Major`,
      pNotes: [root, parallelMajorThird, fifth],
      pMove: `${third} moves up 1 semitone to ${parallelMajorThird} (keeps ${root} & ${fifth} anchored)`,
      rName: `${relativeRoot} Major`,
      rNotes: [relativeRoot, fifth, relativeFifth],
      rMove: `${root} moves down 2 semitones to ${relativeFifth} (keeps ${third} & ${fifth} anchored)`,
      lName: `${leadingRoot} Major`,
      lNotes: [leadingRoot, root, third],
      lMove: `${fifth} moves up 1 semitone to ${leadingRoot} (keeps ${root} & ${third} anchored)`,
    };
  }
});

/** Determine if an outer Major or inner Minor segment matches the displayed chord */
const isOuterSelected = (entryMajor: string) => {
  return props.selectedTriadType === 'major' &&
    pitchClassIndex(entryMajor) === pitchClassIndex(currentRoot.value);
};

const isInnerSelected = (entryMinor: string) => {
  const minorRoot = entryMinor.replace(/m$/, '');
  return props.selectedTriadType === 'minor' &&
    pitchClassIndex(minorRoot) === pitchClassIndex(currentRoot.value);
};

const polarToCartesian = (cx: number, cy: number, r: number, angleDeg: number) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
};
</script>

<template>
  <!-- WHEEL PANEL (50% Left) -->
  <div
    v-if="props.mode === 'wheel' || props.mode === 'full'"
    class="glass-container p-6 h-full flex flex-col justify-between space-y-4 animate-in fade-in slide-in-from-left-4 duration-500"
  >
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-3">
      <div>
        <span class="text-[9px] font-black uppercase tracking-[0.25em] text-indigo-400">
          Harmonic Orbit
        </span>
        <h3 class="text-base font-black text-white tracking-tight">
          <span class="text-indigo-400">{{ currentChordLabel }}</span>
          <span class="text-xs font-mono text-slate-400 ml-2">[{{ triadNotes.join(' – ') }}]</span>
        </h3>
      </div>
      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="emit('back-to-orbit')"
          class="px-2.5 py-1.5 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-[10px] font-black uppercase tracking-wider text-indigo-300 hover:bg-indigo-500/25 hover:text-white transition-all"
        >
          ← Orbit
        </button>
        <button
          type="button"
          @click="emit('close')"
          class="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-wider text-slate-400 hover:text-white hover:bg-white/10 transition-all"
        >
          Hide
        </button>
      </div>
    </div>

    <!-- Interactive Dual-Ring Orbit Wheel (Outer Major + Inner Relative Minor) -->
    <div class="flex-1 flex items-center justify-center py-2">
      <svg viewBox="0 0 300 300" class="w-full max-w-[340px] aspect-square select-none touch-manipulation">
        <circle cx="150" cy="150" r="136" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.08)" stroke-width="1" />
        <circle cx="150" cy="150" r="90" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1" />
        <circle cx="150" cy="150" r="52" fill="rgba(15,23,42,0.85)" stroke="rgba(255,255,255,0.1)" stroke-width="1" />

        <!-- Outer Major Ring -->
        <g
          v-for="(entry, idx) in harmonicOrbit.activeKeys.value"
          :key="'maj-' + entry.note"
          class="cursor-pointer"
          @click="emit('select-orbit-key', idx, 'major')"
        >
          <circle
            :cx="polarToCartesian(150, 150, 114, idx * 30).x"
            :cy="polarToCartesian(150, 150, 114, idx * 30).y"
            r="19"
            :fill="isOuterSelected(entry.major)
              ? 'rgba(99, 102, 241, 0.45)'
              : (harmonicOrbit.selectedKeyIdx.value !== null && ((harmonicOrbit.selectedKeyIdx.value + 1) % 12 === idx || (harmonicOrbit.selectedKeyIdx.value + 11) % 12 === idx)
                ? 'rgba(56, 189, 248, 0.16)'
                : 'rgba(255,255,255,0.04)')"
            :stroke="isOuterSelected(entry.major)
              ? '#818cf8'
              : (harmonicOrbit.selectedKeyIdx.value !== null && ((harmonicOrbit.selectedKeyIdx.value + 1) % 12 === idx || (harmonicOrbit.selectedKeyIdx.value + 11) % 12 === idx)
                ? '#38bdf8'
                : 'rgba(255,255,255,0.14)')"
            :stroke-width="isOuterSelected(entry.major) ? 2.5 : 1.2"
          />
          <text
            :x="polarToCartesian(150, 150, 114, idx * 30).x"
            :y="polarToCartesian(150, 150, 114, idx * 30).y + 4"
            text-anchor="middle"
            class="text-[11px] font-black fill-white pointer-events-none"
          >
            {{ entry.major }}
          </text>
        </g>

        <!-- Inner Relative Minor Ring -->
        <g
          v-for="(entry, idx) in harmonicOrbit.activeKeys.value"
          :key="'min-' + entry.vi"
          class="cursor-pointer"
          @click="emit('select-orbit-key', idx, 'minor')"
        >
          <circle
            :cx="polarToCartesian(150, 150, 72, idx * 30).x"
            :cy="polarToCartesian(150, 150, 72, idx * 30).y"
            r="14"
            :fill="isInnerSelected(entry.vi)
              ? 'rgba(244, 63, 94, 0.45)'
              : 'rgba(255,255,255,0.03)'"
            :stroke="isInnerSelected(entry.vi)
              ? '#fb7185'
              : 'rgba(255,255,255,0.1)'"
            :stroke-width="isInnerSelected(entry.vi) ? 2.2 : 1"
          />
          <text
            :x="polarToCartesian(150, 150, 72, idx * 30).x"
            :y="polarToCartesian(150, 150, 72, idx * 30).y + 3"
            text-anchor="middle"
            class="text-[9px] font-bold fill-slate-200 pointer-events-none"
          >
            {{ entry.vi }}
          </text>
        </g>

        <!-- Center Label -->
        <text x="150" y="142" text-anchor="middle" class="text-[8px] font-black uppercase tracking-widest fill-slate-400">
          Same Chord
        </text>
        <text x="150" y="162" text-anchor="middle" class="text-sm font-black fill-indigo-300">
          {{ currentChordLabel }}
        </text>
      </svg>
    </div>
  </div>

  <!-- TEXT EXPLANATIONS PANEL (Bottom Full Width, 3-Tabbed Interface) -->
  <div
    v-if="props.mode === 'text' || props.mode === 'full'"
    class="glass-container p-6 md:p-8 space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500"
  >
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
      <div>
        <span class="text-xs font-black uppercase tracking-[0.22em] text-indigo-400">
          Harmonic Relationship Guide
        </span>
        <h3 class="text-lg md:text-xl font-black text-white tracking-tight mt-0.5">
          Why <span class="text-indigo-400">{{ currentChordLabel }}</span> Maps Between Orbit &amp; Tonnetz
        </h3>
      </div>
      <span class="text-sm font-mono text-slate-300 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
        [{{ triadNotes.join(' – ') }}]
      </span>
    </div>

    <!-- 3-Tab Switcher -->
    <div class="flex flex-wrap gap-2" role="tablist" aria-label="Harmonic Relationship Guide Tabs">
      <button
        type="button"
        role="tab"
        :aria-selected="activeGuideTab === 'geometry'"
        @click="activeGuideTab = 'geometry'"
        class="px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-black uppercase tracking-wider transition-all border"
        :class="activeGuideTab === 'geometry'
          ? 'bg-indigo-500/20 border-indigo-400/60 text-white shadow-lg shadow-indigo-500/10'
          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'"
      >
        1. Triad Geometry
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeGuideTab === 'fifths'"
        @click="activeGuideTab = 'fifths'"
        class="px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-black uppercase tracking-wider transition-all border"
        :class="activeGuideTab === 'fifths'
          ? 'bg-sky-500/20 border-sky-400/60 text-white shadow-lg shadow-sky-500/10'
          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'"
      >
        2. Fifths Axis (IV &amp; V)
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeGuideTab === 'transforms'"
        @click="activeGuideTab = 'transforms'"
        class="px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-black uppercase tracking-wider transition-all border"
        :class="activeGuideTab === 'transforms'
          ? 'bg-rose-500/20 border-rose-400/60 text-white shadow-lg shadow-rose-500/10'
          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'"
      >
        3. P, L, R Relationships
      </button>
    </div>

    <!-- Tab 1: Triad Geometry -->
    <div
      v-if="activeGuideTab === 'geometry'"
      role="tabpanel"
      class="p-5 md:p-6 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 space-y-2.5 text-sm md:text-base leading-relaxed text-slate-200"
    >
      <p class="text-xs font-black uppercase tracking-widest text-indigo-300">
        Same Chord, Two Geometries ({{ currentChordLabel }})
      </p>
      <p>
        Both panels highlight <strong class="text-white">{{ currentChordLabel }}</strong>
        (<span class="font-mono text-indigo-300">{{ triadNotes.join(' – ') }}</span>).
        On the <strong class="text-white">Harmonic Orbit</strong>, {{ currentChordLabel }} sits as a single radial
        wedge on the {{ selectedTriadType === 'major' ? 'outer Major ring' : 'inner Relative Minor ring' }}.
        On the <strong class="text-white">Tonnetz Lattice</strong>, those exact three pitch classes connect into
        an <strong class="text-white">{{ selectedTriadType === 'major' ? 'upward Major' : 'downward Minor' }} triangle</strong>:
        the horizontal base spans a <strong class="text-sky-300">Perfect 5th (+7 semitones)</strong> between
        <span class="font-mono text-white">{{ triadNotes[0] }}</span> and <span class="font-mono text-white">{{ triadNotes[2] }}</span>,
        while the diagonal edges form the <strong class="text-emerald-300">{{ selectedTriadType === 'major' ? 'Major 3rd (+4 semitones)' : 'Minor 3rd (+3 semitones)' }}</strong>
        and <strong class="text-amber-300">{{ selectedTriadType === 'major' ? 'Minor 3rd (+3 semitones)' : 'Major 3rd (+4 semitones)' }}</strong>
        through <span class="font-mono text-white">{{ triadNotes[1] }}</span>.
      </p>
    </div>

    <!-- Tab 2: Fifths Neighbors -->
    <div
      v-else-if="activeGuideTab === 'fifths'"
      role="tabpanel"
      class="p-5 md:p-6 rounded-2xl bg-sky-500/10 border border-sky-500/20 space-y-2.5 text-sm md:text-base leading-relaxed text-slate-200"
    >
      <p class="text-xs font-black uppercase tracking-widest text-sky-300">
        Fifths Neighbors (IV &amp; V) ↔ Horizontal Tonnetz Axis
      </p>
      <p v-if="activeKey && neighborFourth && neighborFifth">
        In the key of <strong class="text-white">{{ activeKey.major }}</strong>, the Orbit places
        <strong class="text-cyan-300">IV ({{ neighborFourth.major }})</strong> one step counter-clockwise (-7 semitones) and
        <strong class="text-sky-300">V ({{ neighborFifth.major }})</strong> one step clockwise (+7 semitones).
        On the Tonnetz lattice, every horizontal step left or right is also a Perfect 5th.
        This means the Orbit's <strong class="text-white">IV – I – V</strong> arc maps directly to a straight horizontal line
        across the Tonnetz grid, where each adjacent chord shares <strong class="text-white">one anchor note</strong>
        (<span class="font-mono text-cyan-300">{{ activeKey.major }}</span> shares its root with {{ neighborFourth.major }}'s 5th,
        and its 5th with {{ neighborFifth.major }}'s root).
      </p>
      <p v-else>
        Select a key on the Harmonic Orbit to inspect its IV and V horizontal Perfect-5th neighbors on the Tonnetz.
      </p>
    </div>

    <!-- Tab 3: P, L, R Relationships -->
    <div
      v-else
      role="tabpanel"
      class="p-5 md:p-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 space-y-3 text-sm md:text-base leading-relaxed text-slate-200"
    >
      <p class="text-xs font-black uppercase tracking-widest text-rose-300">
        Indicated Chord Relationships (Shared-Edge P, L, R Flips)
      </p>
      <p>
        Because <strong class="text-white">{{ currentChordLabel }}</strong> is a triangle with three edges, flipping it across
        any single edge keeps <strong class="text-white">two notes identical</strong> and moves only <strong class="text-white">one voice by 1 or 2 semitones</strong>:
      </p>
      <ul class="space-y-2.5 pl-4 border-l-2 border-rose-500/40 text-sm">
        <li>
          <strong class="text-rose-300">R (Relative) → {{ transformTargets.rName }}</strong>
          (<span class="font-mono text-slate-300">{{ transformTargets.rNotes.join('–') }}</span>):
          {{ transformTargets.rMove }}. On the Orbit, this jumps radially between the outer Major ring and inner Minor ring (<strong class="text-white">I ↔ vi</strong>).
        </li>
        <li>
          <strong class="text-amber-300">L (Leading-Tone) → {{ transformTargets.lName }}</strong>
          (<span class="font-mono text-slate-300">{{ transformTargets.lNotes.join('–') }}</span>):
          {{ transformTargets.lMove }}. On the Orbit, this links <strong class="text-white">I ↔ iii</strong> (or <strong class="text-white">vi ↔ IV</strong>).
        </li>
        <li>
          <strong class="text-indigo-300">P (Parallel) → {{ transformTargets.pName }}</strong>
          (<span class="font-mono text-slate-300">{{ transformTargets.pNotes.join('–') }}</span>):
          {{ transformTargets.pMove }}. Both chords share the exact same root on the Orbit, switching Major ↔ Minor color.
        </li>
      </ul>
    </div>

    <div
      v-if="lastTransform"
      class="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-sm leading-relaxed"
    >
      <strong class="uppercase tracking-wider text-xs text-emerald-400">Active Transform ({{ lastTransform }}):</strong>
      You flipped across one shared edge of the Tonnetz triangle to arrive at
      <strong class="text-white">{{ currentChordLabel }}</strong>, and the Orbit wheel updated to show the exact same chord.
    </div>
  </div>
</template>
