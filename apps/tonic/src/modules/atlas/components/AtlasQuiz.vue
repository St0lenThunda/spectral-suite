<script setup lang="ts">
/**
 * AtlasQuiz — Interactive Module Dependency & Architecture Quiz
 *
 * @module modules/atlas/components/AtlasQuiz
 */

import { computed } from 'vue';
import { quizBank } from '../atlasData';

const props = defineProps<{
  quizIndex: number;
  selectedAnswer: number | null;
  score: number;
}>();

const emit = defineEmits<{
  ( e: 'submit', index: number ): void;
  ( e: 'next' ): void;
  ( e: 'reset' ): void;
}>();

const quizComplete = computed( () => props.quizIndex >= quizBank.length );
const currentQuestion = computed( () => quizBank[props.quizIndex] ?? null );
const isCorrect = computed( () =>
  props.selectedAnswer !== null &&
  currentQuestion.value !== null &&
  props.selectedAnswer === currentQuestion.value.correct
);
</script>

<template>
  <div class="space-y-8">
    <header>
      <h2 class="text-4xl font-black text-white tracking-tighter">Knowledge Check</h2>
      <p class="text-indigo-400 font-bold uppercase text-[10px] tracking-widest mt-2">
        Test your understanding of the core building blocks
      </p>
    </header>

    <!-- Progress bar -->
    <div class="h-1.5 bg-white/5 rounded-full overflow-hidden">
      <div
        class="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500 ease-out"
        :style="{ width: `${(quizIndex / quizBank.length) * 100}%` }"
      ></div>
    </div>
    <div class="flex justify-between text-[9px] font-bold uppercase tracking-widest text-slate-500 -mt-6">
      <span>Question {{ Math.min(quizIndex + 1, quizBank.length) }} of {{ quizBank.length }}</span>
      <span>Score: {{ score }}</span>
    </div>

    <!-- QUIZ COMPLETE CARD -->
    <div
      v-if="quizComplete"
      class="p-10 rounded-3xl border text-center space-y-6"
      :class="score >= 6 ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30'"
    >
      <div class="text-6xl">{{ score >= 6 ? '🎉' : '📖' }}</div>
      <h3 class="text-3xl font-black text-white">
        {{ score >= 6 ? 'Excellent Work!' : 'Keep Learning!' }}
      </h3>
      <p class="text-slate-400 leading-relaxed">
        You scored <strong class="text-white">{{ score }} out of {{ quizBank.length }}</strong>.
        <span v-if="score >= 6"> You have a solid grasp of the Spectral Suite architecture.</span>
        <span v-else> Review the Architecture and Audio Engine sections, then try again!</span>
      </p>
      <button
        @click="emit('reset')"
        class="px-8 py-3 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 font-bold text-sm hover:bg-indigo-500/30 transition-all"
      >
        Try Again →
      </button>
    </div>

    <!-- ACTIVE QUESTION CARD -->
    <div v-else-if="currentQuestion" class="space-y-6">
      <div class="p-8 rounded-3xl bg-black/30 border border-white/10">
        <p class="text-lg font-bold text-white leading-relaxed">{{ currentQuestion.question }}</p>
      </div>

      <div class="space-y-3">
        <button
          v-for="(option, idx) in currentQuestion.options"
          :key="idx"
          @click="emit('submit', idx)"
          :disabled="selectedAnswer !== null"
          class="w-full p-4 rounded-2xl border text-left text-sm font-medium transition-all duration-300"
          :class="[
            selectedAnswer === null
              ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-indigo-500/30 cursor-pointer'
              : idx === currentQuestion.correct
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                : selectedAnswer === idx
                  ? 'bg-red-500/20 border-red-500/40 text-red-300'
                  : 'bg-white/3 border-white/5 text-slate-500 cursor-not-allowed'
          ]"
        >
          <span class="font-black text-[10px] mr-3 opacity-50">{{ ['A', 'B', 'C', 'D'][idx] }}</span>
          {{ option }}
        </button>
      </div>

      <transition name="fade">
        <div v-if="selectedAnswer !== null" class="space-y-4">
          <div
            class="p-6 rounded-2xl border"
            :class="isCorrect ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-slate-800/50 border-white/10'"
          >
            <p
              class="text-[10px] font-black uppercase tracking-widest mb-2"
              :class="isCorrect ? 'text-emerald-400' : 'text-amber-400'"
            >
              {{ isCorrect ? '✓ Correct!' : '✗ Not quite…' }}
            </p>
            <p class="text-slate-300 text-sm leading-relaxed">{{ currentQuestion.explanation }}</p>
          </div>

          <div class="flex justify-end">
            <button
              @click="emit('next')"
              class="px-6 py-2.5 rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 font-bold text-sm hover:bg-indigo-500/30 transition-all"
            >
              {{ quizIndex + 1 < quizBank.length ? 'Next Question →' : 'See Results →' }}
            </button>
          </div>
        </div>
      </transition>
    </div>
  </div>
</template>
