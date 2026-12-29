import { test, expect } from '../fixtures/mock-audio';
import type { Page } from '@playwright/test';

const MOBILE_VIEWPORT = { width: 375, height: 812 };
const DESKTOP_VIEWPORT = { width: 1280, height: 800 };

async function enableAcademyAndAllModules(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem(
      'spectral-suite-enabled-tools',
      JSON.stringify({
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
        academy: true,
      })
    );
    localStorage.setItem('spectral-suite-academy-completed', JSON.stringify(['chord-101']));
  });
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string): Promise<void> {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    scrollWidth,
    `${contextLabel}: documentElement.scrollWidth (${scrollWidth}) should be <= innerWidth (${innerWidth})`
  ).toBeLessThanOrEqual(innerWidth);
}

test.describe('Mobile Responsiveness & Touch Contracts (375x812)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(MOBILE_VIEWPORT);
    await enableAcademyAndAllModules(page);
  });

  test('viewport meta, 100dvh shell, safe-area padding, and >= 44x44px nav/status-bar touch targets', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Tonic' })).toBeVisible();

    // 1. <meta name="viewport"> contains viewport-fit=cover
    const viewportContent = await page.locator('meta[name="viewport"]').getAttribute('content');
    expect(viewportContent).toContain('viewport-fit=cover');

    // 2. Root shell uses 100dvh and safe-area-inset-bottom
    const shellMetrics = await page.evaluate(() => {
      const rootDiv = document.querySelector('#app > div') as HTMLElement | null;
      const bodyStyle = getComputedStyle(document.body);
      const rootStyle = rootDiv ? getComputedStyle(rootDiv) : null;
      return {
        rootClass: rootDiv?.className || '',
        rootMinHeight: rootStyle ? parseFloat(rootStyle.minHeight) : 0,
        bodyMinHeight: parseFloat(bodyStyle.minHeight),
        innerHeight: window.innerHeight,
      };
    });
    expect(shellMetrics.rootClass).toContain('min-h-dvh');
    expect(shellMetrics.rootClass).toContain('pb-[env(safe-area-inset-bottom)]');
    expect(shellMetrics.rootMinHeight).toBeGreaterThanOrEqual(shellMetrics.innerHeight);
    expect(shellMetrics.bodyMinHeight).toBeGreaterThanOrEqual(shellMetrics.innerHeight);

    // 3. GlobalNav and GlobalStatusBar do not overflow horizontally
    const barsOverflow = await page.evaluate(() => {
      const nav = document.querySelector('nav');
      const statusBar = document.querySelector('div.fixed.bottom-0');
      return {
        navScroll: nav?.scrollWidth ?? 0,
        navClient: nav?.clientWidth ?? 0,
        barScroll: statusBar?.scrollWidth ?? 0,
        barClient: statusBar?.clientWidth ?? 0,
        barClass: statusBar?.className ?? '',
      };
    });
    expect(barsOverflow.navScroll).toBeLessThanOrEqual(barsOverflow.navClient);
    expect(barsOverflow.barScroll).toBeLessThanOrEqual(barsOverflow.barClient);
    expect(barsOverflow.barClass).toContain('pb-[env(safe-area-inset-bottom)]');

    // 4. Interactive buttons in GlobalNav have >= 44x44px hit targets
    for (const label of ['Tonic', 'Academy', 'Settings']) {
      const box = await page.locator('nav button', { hasText: label }).first().boundingBox();
      expect(box, `Nav button "${label}" should be rendered`).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    // 5. StatusBar dot buttons have >= 44x44px hit targets
    const dotBoxes = await page.evaluate(() => {
      const statusBar = document.querySelector('div.fixed.bottom-0');
      if (!statusBar) return [];
      const buttons = Array.from(statusBar.querySelectorAll('button[aria-label]')).filter(
        (btn) => !btn.getAttribute('aria-label')?.startsWith('Stop ')
      );
      return buttons.map((btn) => {
        const rect = btn.getBoundingClientRect();
        return {
          label: btn.getAttribute('aria-label'),
          width: rect.width,
          height: rect.height,
        };
      });
    });
    expect(dotBoxes.length).toBeGreaterThan(0);
    for (const dot of dotBoxes) {
      expect(dot.width, `Dot button "${dot.label}" width`).toBeGreaterThanOrEqual(44);
      expect(dot.height, `Dot button "${dot.label}" height`).toBeGreaterThanOrEqual(44);
    }

    await assertNoHorizontalOverflow(page, 'Dashboard');
  });

  test('active-audio badges stay visible inside GlobalNav and GlobalStatusBar at 375px without overflow', async ({ page }) => {
    await page.goto('/');
    await page.getByText('Pocket Engine').first().click();

    const syncBtn = page.getByRole('button', { name: /Enable Sync/i });
    await syncBtn.click();

    // Start Pocket Engine playback via PlayButton
    const playBtn = page.locator('button', { hasText: '▶' }).first();
    await expect(playBtn).toBeVisible({ timeout: 10000 });
    await playBtn.click();

    // Navigate back to Tonic so active-audio badges render in both GlobalNav and GlobalStatusBar
    await page.locator('nav button', { hasText: 'Tonic' }).click();
    await expect(page.getByRole('heading', { name: 'Tonic' })).toBeVisible();

    const navBadge = page.locator('nav button[title*="Audio playing from Pocket Engine"]');
    const barBadge = page.locator('div.fixed.bottom-0 button[title="Audio source: Pocket Engine"]');

    await expect(navBadge).toBeVisible();
    await expect(barBadge).toBeVisible();

    const navBadgeBox = await navBadge.boundingBox();
    const barBadgeBox = await barBadge.boundingBox();
    expect(navBadgeBox).not.toBeNull();
    expect(barBadgeBox).not.toBeNull();
    expect(navBadgeBox!.x).toBeGreaterThanOrEqual(0);
    expect(navBadgeBox!.x + navBadgeBox!.width).toBeLessThanOrEqual(MOBILE_VIEWPORT.width);
    expect(barBadgeBox!.x).toBeGreaterThanOrEqual(0);
    expect(barBadgeBox!.x + barBadgeBox!.width).toBeLessThanOrEqual(MOBILE_VIEWPORT.width);

    const barMetrics = await page.evaluate(() => {
      const nav = document.querySelector('nav');
      const statusBar = document.querySelector('div.fixed.bottom-0');
      return {
        navScroll: nav?.scrollWidth ?? 0,
        navClient: nav?.clientWidth ?? 0,
        barScroll: statusBar?.scrollWidth ?? 0,
        barClient: statusBar?.clientWidth ?? 0,
      };
    });
    expect(barMetrics.navScroll).toBeLessThanOrEqual(barMetrics.navClient);
    expect(barMetrics.barScroll).toBeLessThanOrEqual(barMetrics.barClient);

    // Clean up playback via >= 44px stop button
    const stopBtn = page.locator('nav button[aria-label="Stop Pocket Engine"]');
    const stopBox = await stopBtn.boundingBox();
    expect(stopBox!.width).toBeGreaterThanOrEqual(44);
    expect(stopBox!.height).toBeGreaterThanOrEqual(44);
    await stopBtn.click();
  });

  test('PocketEngine Console and Grid layouts stack cleanly at 375px without page overflow', async ({ page }) => {
    await page.goto('/');
    await page.getByText('Pocket Engine').first().click();

    await page.getByRole('button', { name: /Enable Sync/i }).click();
    await expect(page.locator('button', { hasText: '▶' }).first()).toBeVisible({ timeout: 10000 });
    await assertNoHorizontalOverflow(page, 'PocketEngine Console');

    // Switch to Grid layout via Local Settings
    await page.getByTitle('Local Tool Settings').click();
    await page.getByRole('button', { name: /Console Layout/i }).click();
    await page.getByRole('button', { name: /^Grid/i }).click();
    await page.getByTitle('Local Tool Settings').click();

    // Verify PocketEngineGrid stacks into 1 column at 375px
    const gridColumnsCount = await page.evaluate(() => {
      const grid = document.querySelector('main div.grid');
      if (!grid) return 0;
      return getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length;
    });
    expect(gridColumnsCount).toBe(1);
    await assertNoHorizontalOverflow(page, 'PocketEngine Grid');
  });

  test('HarmonicOrbit, GuitarChordPopover, and TonnetzLattice fit 375px and enforce SVG touch-action', async ({ page }) => {
    await page.goto('/');
    await page.getByText('Harmonic Orbit').first().click();
    await expect(page.getByRole('heading', { name: /Harmonic Orbit/i })).toBeVisible();

    // OrbitWheel SVG touch-action
    const orbitTouchAction = await page.evaluate(() => {
      const svg = document.querySelector('svg[viewBox="0 0 750 750"]');
      return svg ? getComputedStyle(svg).touchAction : '';
    });
    expect(['manipulation', 'none']).toContain(orbitTouchAction);

    // Select C Major and open GuitarChordPopover
    await page.locator('svg text:has-text("C")').first().click({ force: true });
    await expect(page.getByText('Key Family')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'HarmonicOrbit with KeyFamily');

    await page.getByRole('button', { name: /Fretboard Explorer/i }).click();
    const popoverPanel = page.locator('div.fixed', { hasText: 'Fretboard Explorer' }).first();
    await expect(popoverPanel).toBeVisible();

    const popoverBox = await popoverPanel.boundingBox();
    expect(popoverBox).not.toBeNull();
    expect(popoverBox!.x).toBeGreaterThanOrEqual(0);
    expect(popoverBox!.x + popoverBox!.width).toBeLessThanOrEqual(MOBILE_VIEWPORT.width);

    const popoverFretboardTouch = await popoverPanel.locator('svg').first().evaluate(
      (el) => getComputedStyle(el).touchAction
    );
    expect(['manipulation', 'none']).toContain(popoverFretboardTouch);
    await assertNoHorizontalOverflow(page, 'HarmonicOrbit + GuitarChordPopover');

    // Close popover and scroll to top so GlobalNav is visible in viewport
    await popoverPanel.locator('button', { hasText: '✕' }).click();
    await expect(popoverPanel).toBeHidden();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('nav button', { hasText: 'Tonic' })).toBeInViewport();

    // Navigate to Tonnetz Lab
    await page.locator('nav button', { hasText: 'Tonic' }).click();
    await page.getByText('Tonnetz Lab').first().click();
    const tonnetzSvg = page.locator('svg.tonnetz-lattice').first();
    await expect(tonnetzSvg).toBeVisible({ timeout: 10000 });

    const tonnetzTouchAction = await tonnetzSvg.evaluate((el) => getComputedStyle(el).touchAction);
    expect(tonnetzTouchAction).toBe('none');
    await assertNoHorizontalOverflow(page, 'Tonnetz Lab');

    // Navigate to AuraTune (AuraTuneGauge)
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('nav button', { hasText: 'Tonic' })).toBeInViewport();
    await page.locator('nav button', { hasText: 'Tonic' }).click();
    await page.getByText('AuraTune').first().click();
    await expect(page.getByRole('heading', { name: /AuraTune/i })).toBeVisible({ timeout: 10000 });
    await assertNoHorizontalOverflow(page, 'AuraTune (Pre-init)');

    const startTunerBtn = page.getByRole('button', { name: /Start Tuner/i });
    if (await startTunerBtn.isVisible()) {
      await startTunerBtn.click();
    }
    await assertNoHorizontalOverflow(page, 'AuraTune (Active)');
  });

  test('Session View (ChordCapture), ScaleSleuthPanel, ChordForgePanel, and ScaleFretboardPanel work at 375px without overflow', async ({ page }) => {
    await page.goto('/');
    await page.getByText('Session View').first().click();

    const initBtn = page.getByRole('button', { name: /Initialize Audio Engine/i });
    try {
      await initBtn.waitFor({ timeout: 2000 });
      await initBtn.click();
    } catch {}
    await expect(page.getByRole('heading', { name: /Session/i })).toBeVisible({ timeout: 10000 });
    await assertNoHorizontalOverflow(page, 'Session View');

    // Open ScaleSleuthPanel drawer
    await page.getByTitle('Open Scale Sleuth').click();
    await expect(page.getByText('Scale Detective').first()).toBeVisible({ timeout: 10000 });
    await assertNoHorizontalOverflow(page, 'Session View + ScaleSleuthPanel');

    // Close drawer via backdrop click at top edge
    await page.mouse.click(180, 30);

    // Open ChordForgePanel drawer
    await page.getByTitle('Open Chord Forge').click();
    await expect(page.getByRole('button', { name: 'Strum' })).toBeVisible({ timeout: 10000 });
    await assertNoHorizontalOverflow(page, 'Session View + ChordForgePanel');

    // Close ChordForgePanel drawer via backdrop click before navigating
    await page.mouse.click(180, 30);
    await expect(page.getByRole('button', { name: 'Strum' })).toBeHidden({ timeout: 5000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('nav button', { hasText: 'Academy' })).toBeInViewport();

    // Navigate to Academy -> Mode Detective to test standalone ScaleSleuthModule & ScaleFretboardPanel
    await page.locator('nav button', { hasText: 'Academy' }).click();
    await expect(page.getByRole('heading', { name: /Spectral Academy/i })).toBeVisible({ timeout: 10000 });
    await assertNoHorizontalOverflow(page, 'Academy Tree');

    await page.getByRole('button', { name: /Mode Detective/i }).click();
    await expect(page.getByRole('heading', { name: /Scale Sleuth/i })).toBeVisible({ timeout: 10000 });

    // Collapse the LessonRunner bottom-sheet so ScaleSleuthModule is unobstructed
    const panel = page.getByTestId('morph-container-panel');
    await expect(panel).toBeVisible();
    await panel.locator('.md\\:hidden .rounded-full').first().click();

    // Verify ScaleFretboardPanel scrolls inside overflow-x-auto without widening the page
    const fretboardMetrics = await page.evaluate(() => {
      const container = document.querySelector('.fretboard-container') as HTMLElement | null;
      const wrapper = container?.parentElement as HTMLElement | null;
      const svg = container?.querySelector('svg');
      return {
        wrapperOverflowX: wrapper ? getComputedStyle(wrapper).overflowX : '',
        containerOverflowX: container ? getComputedStyle(container).overflowX : '',
        containerScrollWidth: container?.scrollWidth ?? 0,
        containerClientWidth: container?.clientWidth ?? 0,
        svgTouchAction: svg ? getComputedStyle(svg).touchAction : '',
      };
    });
    expect(fretboardMetrics.wrapperOverflowX).toBe('auto');
    expect(fretboardMetrics.containerOverflowX).toBe('auto');
    expect(fretboardMetrics.containerScrollWidth).toBeGreaterThan(fretboardMetrics.containerClientWidth);
    expect(['manipulation', 'none']).toContain(fretboardMetrics.svgTouchAction);

    await assertNoHorizontalOverflow(page, 'ScaleSleuthModule + ScaleFretboardPanel');
  });

  test('MorphContainer renders as a bottom-sheet drawer at 375px and collapses via drag handle and backdrop', async ({ page }) => {
    await page.goto('/');
    await page.locator('nav button', { hasText: 'Academy' }).click();
    await expect(page.getByRole('heading', { name: /Spectral Academy/i })).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: /Building Chords/i }).click();

    const panel = page.getByTestId('morph-container-panel');
    await expect(panel).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(800); // Allow morph transition to settle

    const expandedBox = await panel.boundingBox();
    expect(expandedBox).not.toBeNull();
    expect(expandedBox!.x).toBeLessThanOrEqual(1);
    expect(expandedBox!.width).toBeGreaterThanOrEqual(MOBILE_VIEWPORT.width - 2);
    expect(expandedBox!.y).toBeGreaterThan(100);
    expect(expandedBox!.y + expandedBox!.height).toBeGreaterThanOrEqual(MOBILE_VIEWPORT.height - 2);

    // Collapse via mobile drag handle inside collapse trigger
    await panel.locator('.md\\:hidden .rounded-full').first().click();
    await page.waitForTimeout(800);

    const collapsedBox = await panel.boundingBox();
    expect(collapsedBox).not.toBeNull();
    expect(collapsedBox!.width).toBeLessThanOrEqual(72);
    expect(collapsedBox!.height).toBeLessThanOrEqual(72);

    // Re-expand by clicking FAB
    await panel.click();
    await page.waitForTimeout(800);
    const reExpandedBox = await panel.boundingBox();
    expect(reExpandedBox!.width).toBeGreaterThanOrEqual(MOBILE_VIEWPORT.width - 2);

    // Collapse via mobile backdrop tap (top portion of screen above 75dvh sheet)
    await page.mouse.click(180, 80);
    await page.waitForTimeout(800);
    const collapsedViaBackdrop = await panel.boundingBox();
    expect(collapsedViaBackdrop!.width).toBeLessThanOrEqual(72);
  });
});

test.describe('Desktop Layout Preservation (1280x800)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await enableAcademyAndAllModules(page);
  });

  test('preserves desktop side-panel MorphContainer and multi-column grids', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Tonic' })).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Desktop Dashboard');

    // MorphContainer renders as left side-panel on desktop
    await page.locator('nav button', { hasText: 'Academy' }).click();
    await expect(page.getByRole('heading', { name: /Spectral Academy/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: 'Path' }).click();
    await page.getByRole('button', { name: /Building Chords/i }).click();

    const panel = page.getByTestId('morph-container-panel');
    await expect(panel).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(800);

    const desktopBox = await panel.boundingBox();
    expect(desktopBox).not.toBeNull();
    expect(desktopBox!.x).toBeLessThanOrEqual(1);
    expect(desktopBox!.width).toBeLessThanOrEqual(460);
    expect(desktopBox!.y).toBeGreaterThanOrEqual(60);

    // PocketEngineGrid keeps multi-column desktop layout
    await page.locator('nav button', { hasText: 'Tonic' }).click();
    await page.getByText('Pocket Engine').first().click();
    await page.getByRole('button', { name: /Enable Sync/i }).click();
    await expect(page.locator('button', { hasText: '▶' }).first()).toBeVisible({ timeout: 10000 });

    await page.getByTitle('Local Tool Settings').click();
    await page.getByRole('button', { name: /Console Layout/i }).click();
    await page.getByRole('button', { name: /^Grid/i }).click();
    await page.getByTitle('Local Tool Settings').click();

    const pocketGrid = page.locator('.grid.lg\\:grid-cols-4').first();
    await expect(pocketGrid).toBeVisible();
    const desktopGridCols = await pocketGrid.evaluate(
      (el) => getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length
    );
    expect(desktopGridCols).toBeGreaterThanOrEqual(3);
  });
});
