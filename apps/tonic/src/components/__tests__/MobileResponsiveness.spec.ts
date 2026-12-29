import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { Fretboard } from '@spectralsuite/core';
import MorphContainer from '../MorphContainer.vue';
import GlobalNav from '../GlobalNav.vue';
import GlobalStatusBar from '../GlobalStatusBar.vue';
import TonnetzLattice from '../TonnetzLattice.vue';
import PocketEngineGrid from '../../modules/pocketengine/layouts/PocketEngineGrid.vue';
import ScaleSleuthPanel from '../../modules/scalesleuth/ScaleSleuthPanel.vue';
import ScaleFretboardPanel from '../../modules/scalesleuth/components/ScaleFretboardPanel.vue';
import ScaleSuggestionsPanel from '../../modules/scalesleuth/components/ScaleSuggestionsPanel.vue';
import GuitarChordPopover from '../../modules/harmonicorbit/components/GuitarChordPopover.vue';
import KeyFamilyPanel from '../../modules/harmonicorbit/components/KeyFamilyPanel.vue';
import OrbitWheel from '../../modules/harmonicorbit/components/OrbitWheel.vue';
import OrbitTonnetzBridge from '../../modules/tonnetz/components/OrbitTonnetzBridge.vue';
import PitchStaircase from '../../modules/bendtrainer/components/PitchStaircase.vue';
import AcademyMap from '../../modules/academy/AcademyMap.vue';
import ForgeChordInfo from '../../modules/chordforge/components/ForgeChordInfo.vue';
import ChordForgePanel from '../../modules/chordforge/ChordForgePanel.vue';
import { useHarmonicOrbitGuitar } from '../../modules/harmonicorbit/composables/useHarmonicOrbitGuitar';

describe('Mobile Responsiveness & Touch Isolation Contracts (R1–R3)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  describe('MorphContainer.vue (R3 Bottom-Sheet Drawer)', () => {
    it('renders mobile bottom-sheet drawer by default when expanded, with desktop md: classes and drag handle inside trigger', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const wrapper = mount(MorphContainer, {
        props: { isMorphed: false },
        attrs: { 'data-extra': 'lesson-runner' },
        slots: {
          header: '<div data-testid="slot-header">Header</div>',
          default: '<div>Body</div>',
          footer: '<div>Footer</div>',
        },
      });

      // Single-root wrapper inherits fallthrough attrs & v-show directly without Vue warnings
      expect(wrapper.attributes('data-extra')).toBe('lesson-runner');
      const panel = wrapper.get('[data-testid="morph-container-panel"]');
      expect(warnSpy).not.toHaveBeenCalled();

      const panelClass = panel.attributes('class') || '';
      // Mobile bottom-sheet classes
      expect(panelClass).toContain('inset-x-0');
      expect(panelClass).toContain('bottom-0');
      expect(panelClass).toContain('rounded-t-[2rem]');
      expect(panelClass).toContain('h-[75dvh]');
      expect(panelClass).toContain('max-h-[85dvh]');
      expect(panelClass).toContain('pb-[env(safe-area-inset-bottom)]');
      // Desktop side-panel overrides
      expect(panelClass).toContain('md:left-0');
      expect(panelClass).toContain('md:bottom-16');
      expect(panelClass).toContain('md:top-16');
      expect(panelClass).toContain('md:max-w-md');

      // Mobile-only backdrop collapses on click
      const backdrop = wrapper.find('.md\\:hidden.fixed.inset-0');
      expect(backdrop.exists()).toBe(true);

      // Drag handle sits inside the collapse header trigger
      const dragHandle = panel.find('.md\\:hidden .rounded-full');
      expect(dragHandle.exists()).toBe(true);

      warnSpy.mockRestore();
    });

    it('emits update:isMorphed(true) when clicking drag handle/header or mobile backdrop, and update:isMorphed(false) on FAB click', async () => {
      const wrapper = mount(MorphContainer, {
        props: { isMorphed: false },
        slots: {
          header: '<div>Header</div>',
          default: '<div>Body</div>',
        },
      });

      const backdrop = wrapper.get('.md\\:hidden.fixed.inset-0');
      await backdrop.trigger('click');
      expect(wrapper.emitted('update:isMorphed')?.[0]).toEqual([true]);

      const dragHandle = wrapper.get('[data-testid="morph-container-panel"] .md\\:hidden .rounded-full');
      await dragHandle.trigger('click');
      expect(wrapper.emitted('update:isMorphed')?.[1]).toEqual([true]);

      await wrapper.setProps({ isMorphed: true });
      const panel = wrapper.get('[data-testid="morph-container-panel"]');
      expect(panel.attributes('class')).toContain('bottom-[calc(5.25rem+env(safe-area-inset-bottom))]');

      await panel.get('div').trigger('click');
      expect(wrapper.emitted('update:isMorphed')?.[2]).toEqual([false]);
    });

    it('supports mobileSheet=false (legacy desktop side panel) and custom expandedClass', () => {
      const legacy = mount(MorphContainer, {
        props: { isMorphed: false, mobileSheet: false },
      });
      const legacyClass = legacy.get('[data-testid="morph-container-panel"]').attributes('class') || '';
      expect(legacyClass).toContain('left-0');
      expect(legacyClass).toContain('bottom-16');
      expect(legacyClass).not.toContain('rounded-t-[2rem]');
      expect(legacy.find('.md\\:hidden.fixed.inset-0').exists()).toBe(false);

      const custom = mount(MorphContainer, {
        props: { isMorphed: false, expandedClass: 'custom-expanded-sheet' },
      });
      expect(custom.get('[data-testid="morph-container-panel"]').attributes('class')).toContain('custom-expanded-sheet');
    });

    it('supports v-show visibility toggling on the single root element', () => {
      const wrapper = mount(MorphContainer, {
        props: { isMorphed: false },
        attrs: { style: 'display: none;' },
      });
      expect((wrapper.element as HTMLElement).style.display).toBe('none');
    });
  });

  describe('GlobalNav.vue & GlobalStatusBar.vue (R2 Touch Targets & Active Audio Badges)', () => {
    const sampleTool = {
      id: 'auratune',
      name: 'AuraTune',
      description: 'Tuner',
      icon: '🎵',
      color: 'from-sky-500 to-blue-600',
    };

    it('GlobalNav provides >= 44px hit-target classes and keeps active-audio badge visible on mobile', async () => {
      const stopSpy = vi.fn();
      const wrapper = mount(GlobalNav, {
        props: {
          showNavs: true,
          currentModule: 'dashboard',
          currentTool: null,
          academyEnabled: true,
          activeConsumers: 1,
          isInitialized: true,
          isOutputOnly: false,
          isLoopbackActive: false,
          activeSources: [
            { id: 'pocketengine', name: 'Pocket Engine', icon: '⏱️', detail: '120 BPM', stop: stopSpy },
          ],
        },
      });

      const nav = wrapper.get('nav');
      expect(nav.attributes('class')).toContain('px-2');

      // Nav action buttons have 44x44px hit target classes on mobile
      for (const label of ['Tonic', 'Academy', 'Settings']) {
        const btn = wrapper.findAll('button').find((b) => b.text().trim() === label);
        expect(btn, `Nav button ${label} should exist`).toBeDefined();
        expect(btn!.attributes('class')).toContain('min-w-11');
        expect(btn!.attributes('class')).toContain('min-h-11');
      }

      // Active-audio badge is visible without hidden md:flex
      const badgeNavBtn = wrapper.get('button[title*="Audio playing from Pocket Engine"]');
      const badgeWrapper = badgeNavBtn.element.parentElement!;
      expect(badgeWrapper.className).toContain('flex');
      expect(badgeWrapper.className).not.toContain('hidden');
      expect(badgeNavBtn.attributes('class')).toContain('min-w-11');
      expect(badgeNavBtn.attributes('class')).toContain('min-h-11');

      const stopBtn = wrapper.get('button[aria-label="Stop Pocket Engine"]');
      expect(stopBtn.attributes('class')).toContain('min-w-11');
      expect(stopBtn.attributes('class')).toContain('min-h-11');
      await stopBtn.trigger('click');
      expect(stopSpy).toHaveBeenCalledTimes(1);
    });

    it('GlobalStatusBar applies safe-area padding, >= 44px dot/action hit targets, and visible active-audio badge', async () => {
      const stopSpy = vi.fn();
      const wrapper = mount(GlobalStatusBar, {
        props: {
          showNavs: true,
          currentModule: 'dashboard',
          currentTool: sampleTool,
          activeTools: [sampleTool],
          activeConsumers: 1,
          isInitialized: false,
          inputGain: 1,
          activeSources: [
            { id: 'pocketengine', name: 'Pocket Engine', icon: '⏱️', detail: '120 BPM', stop: stopSpy },
          ],
          isToolProducingAudio: (id: string) => id === 'pocketengine',
        },
      });

      const bar = wrapper.get('div.fixed.bottom-0');
      const barClass = bar.attributes('class') || '';
      expect(barClass).toContain('pb-[env(safe-area-inset-bottom)]');
      expect(barClass).toContain('overflow-hidden');

      const gainInput = wrapper.get('input[aria-label="Global Input Gain"]');
      expect(gainInput.attributes('class')).toContain('h-11');

      const dotBtn = wrapper.get('button[aria-label="AuraTune"]');
      expect(dotBtn.attributes('class')).toContain('min-w-11');
      expect(dotBtn.attributes('class')).toContain('min-h-11');
      expect(dotBtn.find('span.rounded-full').exists()).toBe(true);

      const dashBtn = wrapper.get('button[aria-label="Tonic Dashboard"]');
      expect(dashBtn.attributes('class')).toContain('min-w-11');
      expect(dashBtn.attributes('class')).toContain('min-h-11');

      const badgeBtn = wrapper.get('button[title="Audio source: Pocket Engine"]');
      expect(badgeBtn.attributes('class')).toContain('min-w-11');
      expect(badgeBtn.attributes('class')).toContain('min-h-11');

      const stopBtn = wrapper.get('button[aria-label="Stop Pocket Engine"]');
      expect(stopBtn.attributes('class')).toContain('min-w-11');
      expect(stopBtn.attributes('class')).toContain('min-h-11');
      await stopBtn.trigger('click');
      expect(stopSpy).toHaveBeenCalledTimes(1);
    });

    it('GlobalNav bounds 2-3 simultaneous activeSources in a min-w-0 overflow-x-auto container with academyEnabled=true', () => {
      const noop = () => {};
      const wrapper = mount(GlobalNav, {
        props: {
          showNavs: true,
          currentModule: 'dashboard',
          currentTool: null,
          academyEnabled: true,
          activeConsumers: 2,
          isInitialized: true,
          isOutputOnly: false,
          isLoopbackActive: false,
          activeSources: [
            { id: 'pocketengine', name: 'Pocket Engine Long Name', icon: '⏱️', detail: '120 BPM Poly', stop: noop },
            { id: 'chordforge', name: 'Chord Forge Long Name', icon: '🎸', detail: 'Cmaj9#11', stop: noop },
            { id: 'tonnetz', name: 'Tonnetz Synth Drone', icon: '🕸️', detail: 'A440 Continuous', stop: noop },
          ],
        },
      });

      const nav = wrapper.get('nav');
      const firstBadgeBtn = wrapper.get('button[title*="Audio playing from Pocket Engine"]');
      const badgePill = firstBadgeBtn.element.parentElement!;
      const badgesContainer = badgePill.parentElement!;

      // Multiple shrink-0 badges must live inside a dedicated min-w-0 overflow-x-auto wrapper
      // (not directly inside <nav>) so right-side Tonic/Academy/Settings buttons stay on-screen at 375px.
      expect(badgesContainer).not.toBe(nav.element);
      expect(badgesContainer.className).toContain('overflow-x-auto');
      expect(badgesContainer.className).toContain('min-w-0');
    });

    it('GlobalStatusBar bounds 3 simultaneous activeSources with long names inside its overflow-x-auto container', () => {
      const noop = () => {};
      const wrapper = mount(GlobalStatusBar, {
        props: {
          showNavs: true,
          currentModule: 'dashboard',
          currentTool: sampleTool,
          activeTools: [sampleTool],
          activeConsumers: 3,
          isInitialized: true,
          inputGain: 1,
          activeSources: [
            { id: 'pocketengine', name: 'Pocket Engine Long Name', icon: '⏱️', detail: '120 BPM Poly', stop: noop },
            { id: 'chordforge', name: 'Chord Forge Long Name', icon: '🎸', detail: 'Cmaj9#11', stop: noop },
            { id: 'tonnetz', name: 'Tonnetz Synth Drone', icon: '🕸️', detail: 'A440 Continuous', stop: noop },
          ],
          isToolProducingAudio: () => true,
        },
      });

      const bar = wrapper.get('div.fixed.bottom-0');
      expect(bar.attributes('class')).toContain('overflow-hidden');

      const badgeBtn = wrapper.get('button[title="Audio source: Pocket Engine Long Name"]');
      const leftScrollContainer = badgeBtn.element.parentElement!.parentElement!;
      expect(leftScrollContainer.className).toContain('overflow-x-auto');
      expect(leftScrollContainer.className).toContain('max-w-[54%]');

      const stopBtn = wrapper.get('button[aria-label="Stop Tonnetz Synth Drone"]');
      expect(stopBtn.attributes('class')).toContain('min-w-11');
      expect(stopBtn.attributes('class')).toContain('min-h-11');
    });
  });

  describe('Touch Isolation & Responsive SVG Sizing (R3)', () => {
    it('TonnetzLattice applies touch-none when interactive, touch-manipulation when static, and responsive SVG sizing', async () => {
      const wrapper = mount(TonnetzLattice, {
        props: { interactive: true },
      });
      const svg = wrapper.get('svg');
      expect(svg.attributes('class')).toContain('w-full');
      expect(svg.attributes('class')).toContain('h-auto');
      expect(svg.attributes('class')).toContain('max-w-full');
      expect(svg.attributes('class')).toContain('touch-none');
      expect(svg.attributes('class')).not.toContain('touch-manipulation');

      await wrapper.setProps({ interactive: false });
      expect(svg.attributes('class')).toContain('touch-manipulation');
      expect(svg.attributes('class')).not.toContain('touch-none');
    });

    it('Fretboard, OrbitWheel, OrbitTonnetzBridge, PitchStaircase, and AcademyMap apply touch-action isolation', () => {
      const fretboard = mount(Fretboard);
      expect(fretboard.get('svg').attributes('class')).toContain('touch-manipulation');

      const orbitWheel = mount(OrbitWheel, {
        props: {
          activeKeys: [],
          selectedKeyIdx: null,
          selectedType: 'major',
          showDegrees: true,
          showGlow: false,
          getSegmentStyle: () => ({
            fill: '#000',
            stroke: '#fff',
            isFamily: false,
            isSelected: false,
            color: '#fff',
            fillOpacity: 1,
            textOpacity: 1,
          }),
        },
      });
      expect(orbitWheel.get('svg').attributes('class')).toContain('touch-manipulation');

      const bridge = mount(OrbitTonnetzBridge, {
        props: {
          selectedTriad: ['C', 'E', 'G'],
          selectedTriadType: 'major',
          lastTransform: null,
          mode: 'wheel',
        },
      });
      expect(bridge.get('svg').attributes('class')).toContain('touch-manipulation');

      const staircase = mount(PitchStaircase, {
        props: {
          stairSteps: [{ cents: 0, label: '0c', isTarget: false, isBluesZone: false }],
          bendCents: 0,
          isOnTarget: false,
          isInBluesZone: false,
          startingNote: 'G3',
          showLegend: false,
        },
      });
      expect(staircase.get('svg').attributes('class')).toContain('touch-manipulation');

      const academyMap = mount(AcademyMap);
      expect(academyMap.get('svg').attributes('class')).toContain('touch-none');
    });
  });

  describe('R1 & R2 Responsive Grids, Popovers, and Overflow Controls', () => {
    it('PocketEngineGrid stacks to grid-cols-1 on mobile and scopes col-span-2 to sm:', () => {
      const noop = () => {};
      const wrapper = mount(PocketEngineGrid, {
        props: {
          isPlaying: false,
          tempo: 120,
          timingOffset: 0,
          stats: { perfect: 0, rush: 0, drag: 0, total: 0 },
          subdivision: 1,
          polySubdivision: 0,
          isFlashEnabled: false,
          isFlashing: false,
          gapIntensity: 0,
          isSettingsOpen: false,
          isLadderEnabled: false,
          ladderIncrement: 5,
          ladderInterval: 4,
          ladderGoal: 200,
          stealthBarsOn: 4,
          stealthBarsOff: 2,
          isStealthEnabled: false,
          accentPattern: [3, 2, 2, 2],
          currentPulse: 0,
          grooveHistory: [],
          pocketPosition: 50,
          pocketColor: 'bg-emerald-500',
          tendency: 'Balanced',
          avgOffset: 0,
          togglePlay: noop,
          updateTempo: noop,
          updateSubdivision: noop,
          updatePolyrhythm: noop,
          updateGapIntensity: noop,
          updateLadder: noop,
          updateStealth: noop,
          cycleAccent: noop,
          applyPattern: noop,
          reset: noop,
          onSettingsToggle: noop,
        },
      });

      const grid = wrapper.get('div.grid');
      const gridClass = grid.attributes('class') || '';
      expect(gridClass).toContain('grid-cols-1');
      expect(gridClass).toContain('sm:grid-cols-2');

      const html = wrapper.html();
      expect(html).toContain('col-span-1 sm:col-span-2');
      expect(html).not.toMatch(/(?<![a-z]:)\bcol-span-2\b/);
    });

    it('ScaleSleuthPanel stacks content vertically on mobile and uses responsive CAGED grid with >= 44px buttons', () => {
      const wrapper = mount(ScaleSleuthPanel, {
        props: {
          staticNotes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
          isMaximized: true,
        },
      });

      const html = wrapper.html();
      expect(html).toContain('flex-col sm:flex-row');
      expect(html).toContain('flex-col md:flex-row');
      expect(html).toContain('w-full md:w-80');
      expect(html).toContain('grid-cols-3 sm:grid-cols-5');
      expect(html).toContain('min-h-11');
    });

    it('ScaleFretboardPanel uses overflow-x-auto without min-w-[600px] on the header and keeps >= 44px Play button', () => {
      const wrapper = mount(ScaleFretboardPanel, {
        props: {
          selectedScale: 'C Major',
          scaleNotes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
          detectedNotes: ['C'],
          showPlayedNotes: true,
          showScaleNotes: true,
          showDegrees: false,
          degreeLabels: {},
          showCAGED: false,
          cagedRange: undefined,
          playbackNote: null,
          isPlaying: false,
          playingScaleName: null,
        },
      });

      const root = wrapper.get('div');
      expect(root.attributes('class')).toContain('overflow-x-auto');

      const header = root.get('div');
      expect(header.attributes('class')).toContain('flex-wrap');
      expect(header.attributes('class')).not.toContain('min-w-[600px]');

      const playBtn = wrapper.get('button');
      expect(playBtn.attributes('class')).toContain('min-h-11');
    });

    it('ScaleSuggestionsPanel stacks cards 1-col on mobile (grid-cols-1 sm:grid-cols-2 lg:grid-cols-4)', () => {
      const wrapper = mount(ScaleSuggestionsPanel, {
        props: {
          potentialScales: [
            { name: 'C Major', notes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], intervals: ['1P'], score: 1 },
          ],
          selectedScale: 'C Major',
          showDegrees: false,
          isPlaying: false,
          playingScaleName: null,
        },
      });

      const grid = wrapper.findAll('div').find((d) => (d.attributes('class') || '').includes('grid-cols-1'));
      expect(grid).toBeDefined();
      expect(grid!.attributes('class')).toContain('sm:grid-cols-2');
    });

    it('GuitarChordPopover adapts width to viewport (w-[calc(100vw-2rem)] max-w-[600px]) and provides >= 44px touch controls', () => {
      const { clearToggledChords, toggleChord } = useHarmonicOrbitGuitar();
      clearToggledChords();
      toggleChord('C', '#818cf8');

      const wrapper = mount(GuitarChordPopover, {
        props: {
          isOpen: true,
          familyChords: [{ degree: 'I', name: 'C', type: 'Major', hexColor: '#818cf8' }],
        },
      });

      const panel = wrapper.get('div.fixed');
      const panelClass = panel.attributes('class') || '';
      expect(panelClass).toContain('w-[calc(100vw-2rem)]');
      expect(panelClass).toContain('max-w-[600px]');
      expect(panelClass).not.toMatch(/(?<!max-)\bw-\[600px\]/);

      const closeBtn = wrapper.findAll('button').find((b) => b.text().trim() === '✕');
      expect(closeBtn).toBeDefined();
      expect(closeBtn!.attributes('class')).toMatch(/min-w-11|w-11/);
      expect(closeBtn!.attributes('class')).toMatch(/min-h-11|h-11/);

      clearToggledChords();
    });

    it('KeyFamilyPanel, ForgeChordInfo, and ChordForgePanel use responsive single-column mobile grids', () => {
      const keyFamily = mount(KeyFamilyPanel, {
        props: {
          selectedKeyIdx: 0,
          activeKeys: [
            { note: 'C', major: 'C', ii: 'Dm', iii: 'Em', vi: 'Am', dim: 'Bdim', signature: '0', fact: 'Home' },
            { note: 'G', major: 'G', ii: 'Am', iii: 'Bm', vi: 'Em', dim: 'F#dim', signature: '1♯', fact: 'Bright' },
          ],
          currentTriadNotes: ['C', 'E', 'G'],
          familyChords: [
            { degree: 'I', name: 'C', type: 'Major', desc: 'Tonic', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
          ],
        },
      });
      expect(keyFamily.html()).toContain('grid-cols-1 sm:grid-cols-2');

      const chordInfo = mount(ForgeChordInfo, {
        props: {
          detectedChord: 'C',
          selectedPitchClasses: ['C', 'E', 'G'],
          bassNote: 'C',
          selectedNotesCount: 3,
        },
      });
      expect(chordInfo.html()).toContain('grid-cols-1 sm:grid-cols-2 md:grid-cols-4');

      const forgePanel = mount(ChordForgePanel, {
        props: { isMaximized: true },
      });
      expect(forgePanel.html()).toContain('w-full md:w-60');
    });
  });
});
