<script setup lang="ts">
import {
  INSTRUMENT_LABELS,
  TUNING_LABELS,
  type InstrumentType,
  type TuningPreset
} from '../tunings';

defineProps<{
  selectedInstrument: InstrumentType;
  selectedTuning: TuningPreset;
  availableTunings: string[];
}>();

const emit = defineEmits<{
  ( e: 'update:selectedInstrument', val: InstrumentType ): void;
  ( e: 'update:selectedTuning', val: TuningPreset ): void;
}>();
</script>

<template>
  <div class="lg:col-span-3 space-y-6 animate-in slide-in-from-left-4 fade-in duration-300">
    <div class="bg-white/2 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sticky top-28">
      <h3 class="text-[10px] font-black text-amber-400 uppercase tracking-[0.3em] mb-6">
        Configuration
      </h3>

      <div class="space-y-8">
        <!-- Instrument Selector -->
        <div>
          <div class="flex items-center gap-3 mb-4">
            <div class="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-lg">🎸</div>
            <div>
              <h3 class="text-white font-bold text-base">Instrument</h3>
              <p class="text-xs text-slate-500 uppercase tracking-widest font-mono">Layout</p>
            </div>
          </div>
          <div class="grid grid-cols-1 gap-2">
            <button
              v-for="inst in ( ['guitar', 'bass', 'bass5'] as InstrumentType[] )"
              :key="inst"
              @click="emit( 'update:selectedInstrument', inst )"
              class="flex items-center justify-between p-3 rounded-xl border transition-all text-left group"
              :class="selectedInstrument === inst
                ? 'bg-amber-500/10 border-amber-500/50 text-white'
                : 'bg-slate-900/50 border-white/5 text-slate-400 hover:bg-slate-800'"
            >
              <span class="font-black uppercase tracking-widest text-[10px]">{{ INSTRUMENT_LABELS[inst] }}</span>
              <div
                v-if="selectedInstrument === inst"
                class="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]"
              ></div>
            </button>
          </div>
        </div>

        <!-- Tuning Selector -->
        <div>
          <div class="flex items-center gap-3 mb-4">
            <div class="w-8 h-8 rounded-lg bg-sky-500/20 flex items-center justify-center text-lg">🔧</div>
            <div>
              <h3 class="text-white font-bold text-base">Tuning</h3>
              <p class="text-xs text-slate-500 uppercase tracking-widest font-mono">Pitch</p>
            </div>
          </div>
          <div class="grid grid-cols-1 gap-2">
            <button
              v-for="tuning in availableTunings"
              :key="tuning"
              @click="emit( 'update:selectedTuning', tuning as TuningPreset )"
              class="flex items-center justify-between p-3 rounded-xl border transition-all text-left group"
              :class="selectedTuning === tuning
                ? 'bg-sky-500/10 border-sky-500/50'
                : 'bg-slate-900/50 border-white/5 hover:bg-slate-800'"
            >
              <div class="flex flex-col">
                <span
                  class="text-[10px] font-black uppercase tracking-widest"
                  :class="selectedTuning === tuning ? 'text-sky-400' : 'text-slate-500'"
                >{{ TUNING_LABELS[tuning] || tuning }}</span>
                <span class="text-[9px] text-slate-600">{{ tuning === 'standard' ? 'Default' : 'Alt' }}</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
