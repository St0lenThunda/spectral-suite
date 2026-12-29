<script setup lang="ts">
/**
 * MorphContainer
 * 
 * This is a shared UI component that manages a "Morphing" transition.
 * It allows a small UI element (like a Floating Action Button) to expand
 * smoothly into a large panel (like a sidebar or a lesson runner).
 * 
 * This pattern is useful for keeping the interface clean while providing
 * quick access to deep functionality without a page reload.
 */

/**
 * Prop Definitions
 * 
 * @param isMorphed - Boolean state: true = FAB (collapsed), false = Panel (expanded)
 * @param expandedClass - Custom CSS classes for the expanded state
 * @param collapsedClass - Custom CSS classes for the collapsed state
 * @param mobileSheet - Whether to render as a bottom-sheet drawer on mobile (< md)
 */
withDefaults(defineProps<{
  isMorphed: boolean;
  expandedClass?: string;
  collapsedClass?: string;
  mobileSheet?: boolean;
}>(), {
  mobileSheet: true
});

/**
 * Event Definitions
 * We use 'update:isMorphed' to support Vue's v-model two-way binding.
 */
const emit = defineEmits<{
  (e: 'update:isMorphed', value: boolean): void;
}>();

/**
 * Toggles the morph state.
 * When the user clicks the FAB or the Panel header, we emit the new state
 * back to the parent component.
 */
const toggleMorph = (value: boolean) => {
  emit('update:isMorphed', value);
};
</script>

<template>
  <div class="fixed inset-0 z-[60] pointer-events-none">
    <!-- Single root wrapper keeps external v-show directives clean while isolating backdrop and morphing container pointer events. -->
    <!-- Mobile-only Backdrop when expanded as a bottom sheet -->
    <div
      v-if="!isMorphed && mobileSheet && !expandedClass"
      class="fixed inset-0 bg-black/50 backdrop-blur-xs md:hidden pointer-events-auto"
      @click="toggleMorph(true)"
    ></div>

    <!-- 
      The Morphing Container:
      We use 'fixed' positioning so the element floats above all other content.
      The 'ease-[cubic-bezier(...)]' is a "bouncy" animation curve that makes
      the expansion feel organic and premium rather than mechanical.
    -->
    <div
      data-testid="morph-container-panel"
      class="fixed transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] z-[60] overflow-hidden group/morph"
      :class="[
        isMorphed
          ? (collapsedClass || 'w-16 h-16 left-4 sm:left-6 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-22 rounded-full bg-emerald-600 shadow-2xl shadow-emerald-500/40 cursor-pointer pointer-events-auto')
          : (expandedClass || (mobileSheet
            ? 'inset-x-0 bottom-0 top-auto h-[75dvh] max-h-[85dvh] w-full rounded-t-[2rem] border-t border-white/10 bg-slate-900 shadow-3xl pointer-events-auto pb-[env(safe-area-inset-bottom)] md:inset-x-auto md:left-0 md:bottom-16 md:top-16 md:h-auto md:max-h-none md:w-full md:max-w-md md:rounded-none md:border-t-0 md:border-r md:pb-0'
            : 'left-0 bottom-16 top-16 w-full max-w-md bg-slate-900 border-r border-white/10 shadow-3xl pointer-events-auto'))
      ]"
    >
      <!-- 
        Collapsed State (FAB):
        Shown when isMorphed is true. We use 'animate-in' from Tailwind
        to provide a smooth entry when the panel collapses back into the button.
      -->
      <div
        v-if="isMorphed"
        class="w-full h-full flex items-center justify-center animate-in zoom-in-50 duration-500"
        @click="toggleMorph(false)"
      >
        <slot name="collapsed">
          <!-- Default FAB Content: A diamond icon that scales up on hover -->
          <span class="text-2xl transform group-hover/morph:scale-125 transition-transform duration-300">💠</span>
        </slot>
      </div>

      <!-- 
        Expanded State (Panel):
        Shown when isMorphed is false.
      -->
      <div
        v-else
        class="h-full flex flex-col"
      >
        <!-- 
          Header / Morph Trigger:
          Clicking the header or mobile drag handle collapses the panel back into the FAB.
        -->
        <div 
          @click="toggleMorph(true)"
          class="cursor-pointer"
        >
          <div
            v-if="mobileSheet && !expandedClass"
            class="w-full flex justify-center pt-2.5 pb-1 md:hidden shrink-0"
          >
            <div class="w-12 h-1.5 rounded-full bg-white/20"></div>
          </div>
          <slot name="header" />
        </div>

        <!-- Main Content Area with its own scroll behavior -->
        <div class="flex-1 overflow-hidden">
          <slot />
        </div>

        <!-- Optional Footer slot for action buttons -->
        <div v-if="$slots.footer">
          <slot name="footer" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.shadow-3xl {
  box-shadow: 0 50px 100px -20px rgba(0, 0, 0, 0.5);
}
</style>
