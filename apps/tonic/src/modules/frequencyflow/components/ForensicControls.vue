<script setup lang="ts">
defineProps<{
  fftSize: number;
  smoothing: number;
  isFrozen: boolean;
}>();

const emit = defineEmits<{
  ( e: 'update:fftSize', value: number ): void;
  ( e: 'update:smoothing', value: number ): void;
  ( e: 'toggle-freeze' ): void;
}>();

const onFftChange = ( event: Event ) => {
  const value = Number( ( event.target as HTMLSelectElement ).value );
  emit( 'update:fftSize', value );
};

const onSmoothingInput = ( event: Event ) => {
  const value = Number( ( event.target as HTMLInputElement ).value );
  emit( 'update:smoothing', value );
};
</script>

<template>
  <!-- Precision Control Panel -->
  <div
    class="bg-slate-800/40 rounded-[2.5rem] p-8 border border-white/5 backdrop-blur-xl flex flex-col gap-8 h-auto lg:h-[28rem] order-4"
  >
    <div>
      <h4 class="text-[11px] font-black uppercase tracking-[0.4em] text-sky-400 mb-2">Forensic Controls</h4>
      <p class="text-[8px] text-slate-500 uppercase tracking-widest">Tune the analysis hardware</p>
    </div>

    <div class="space-y-8 flex-1">
      <div class="space-y-4">
        <label class="flex justify-between text-[9px] text-slate-400 uppercase tracking-[0.2em] font-bold">
          Buffer Resolution
          <span class="text-sky-400 font-mono">{{ fftSize }} pts</span>
        </label>
        <select
          :value="fftSize"
          @change="onFftChange"
          class="w-full bg-slate-900 border border-white/10 rounded-2xl px-5 py-3 text-[11px] text-white outline-none hover:border-sky-500/30 transition-colors cursor-pointer"
          aria-label="FFT Buffer Resolution"
        >
          <option
            :value="256"
            class="bg-slate-900 text-white"
          >256 - Transient Speed</option>
          <option
            :value="1024"
            class="bg-slate-900 text-white"
          >1024 - Standard</option>
          <option
            :value="2048"
            class="bg-slate-900 text-white"
          >2048 - Balanced</option>
          <option
            :value="4096"
            class="bg-slate-900 text-white"
          >4096 - High Detail</option>
          <option
            :value="8192"
            class="bg-slate-900 text-white"
          >8192 - Surgical</option>
        </select>
      </div>

      <div class="space-y-4">
        <label class="flex justify-between text-[9px] text-slate-400 uppercase tracking-[0.2em] font-bold">
          Signal Smoothing
          <span class="text-sky-400 font-mono">{{ Math.round( smoothing * 100 ) }}%</span>
        </label>
        <input
          type="range"
          :value="smoothing"
          min="0"
          max="0.99"
          step="0.01"
          @input="onSmoothingInput"
          class="w-full h-1.5 bg-white/5 rounded-full appearance-none cursor-pointer accent-sky-400"
          aria-label="Signal Smoothing Amount"
        >
      </div>

      <div class="pt-4">
        <button
          @click="emit( 'toggle-freeze' )"
          :class="isFrozen ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' : 'bg-white/5 text-slate-400 hover:text-white border-white/5 hover:border-white/10'"
          class="w-full py-5 rounded-2.5xl border font-black uppercase tracking-[0.3em] text-[10px] transition-all flex items-center justify-center gap-3 active:scale-95"
        >
          <span class="text-lg">{{ isFrozen ? '❄️' : '📸' }}</span>
          {{ isFrozen ? 'Unfreeze Signal' : 'Freeze Spectrum (Ghost)' }}
        </button>
      </div>
    </div>
  </div>
</template>
