# 📌 Pinned Context

> Brand: ⚡ **ASTP - Another Stolen Thunda Product**
> Last pinned: 2026-12-26 22:46
> Session: Released v1.3.0 to GitHub & Netlify (`http://spectral-suite.netlify.app`), ran `/analyze-n-suggest`, and pinned 6 prioritized codebase issues.

## What Was Done
- Initialized Tauri v2 in `apps/tonic/src-tauri/` (`com.spectralsuite.app`, `1280x800`, `devUrl: http://localhost:5173`, `frontendDist: ../dist`).
- Repaired `@babel/helper-create-class-features-plugin` and verified `npx vue-tsc -b`, `npm run build:tonic`, and all 22 Vitest files (166/166 tests).
- Implemented Output-Only fallback and virtual loopback (`BlackHole`) support in `AudioEngine.ts`, `useAudioEngine.ts`, `useInputDiagnostics.ts`, and `DiagnosticsPanel.vue`.
- Fixed clipped scroll containers in `SettingsModal.vue` and `LocalSettingsDrawer.vue`.
- Added background audio source indicator (`useActiveAudioSources.ts` + `App.vue`) for Pocket Engine across tool switches.
- Connected Harmonic Orbit and Tonnetz Lab in a bidirectional 3-panel layout (`OrbitTonnetzBridge.vue` + `TonnetzModule.vue`) and added Progression Ledger **Reset**.
- Shipped `v1.3.0` (`4752310` on `main`, tag `v1.3.0`) and deployed to Netlify (`http://spectral-suite.netlify.app`).
- Verified `cargo check`, built `Spectral Suite.app` and `.dmg` (`npm run tauri:build`), and launched `npm run tauri:dev`.
- Completed `[P0]` fixes: `App.vue` idle RAF/buffer reuse, `FrequencyFlow` buffer reuse, shared `createAudioContext()`, and `TonnetzModule.vue` `matchedPath` typing (`vue-tsc -b` and Vitest pass).
- Added unit tests for `PitchNodePool.ts` (92.85% lines) and `SongDatabase.ts` (61.05% lines); all 24 test files (172 tests) pass with 82.93% overall line coverage.
- Split all 16 source files exceeding 500 lines into focused components and composables; zero files >= 500 lines remain in `apps/tonic/src` or `packages/core/src`.
- Added `.netlifyignore`, pre-allocated `pitch-processor.ts` worklet buffers, reused typed arrays in `usePolyPitch.ts`, `EngineSettings.vue`, and `TrackInputPanel.vue`, and added worklet unit tests (`25` test files, `176` tests passing, `84.02%` line coverage).

## What's Next
- [ ] [P1] Install Windows Visual Studio Build Tools + WebView2 (for Windows builds)
- [ ] [P1] Build platform installers: Windows `.msi`, macOS `.dmg` / `.app`, and optional Linux `.AppImage` / `.deb`
- [ ] [P1] Set up Tauri code signing (Windows + macOS) and configure auto-updates
- [ ] [P1] Verify `SharedArrayBuffer` (COOP/COEP) and `VITE_FORENSIC_PROXY_URL` inside packaged Tauri WebView
- [ ] [P1] `AudioBufferEngine`: Implement circular buffering in `AudioWorklet` and `useRecorder` composable (looping, backing tracks, instant replay)
- [ ] [P1] `UniversalMidiBridge`: Create Event Bus for MIDI normalization and `useMidi` composable for external devices
- [ ] [P2] Install Xcode + iOS Simulator and Android Studio + SDK for Capacitor
- [ ] [P2] Install `@capacitor/core` and `@capacitor/cli`, and initialize Capacitor in `apps/tonic` (`com.spectralsuite.app`, `webDir: dist`)
- [ ] [P2] Add iOS and Android platforms (`npx cap add ios`, `npx cap add android`)
- [ ] [P2] Install `@capacitor-community/audio` and configure mic permissions in iOS `Info.plist` and Android `AndroidManifest.xml`
- [ ] [P2] Build (`npm run build`), sync (`npx cap sync`), and test audio capture on simulators, emulators, and physical devices
- [ ] [P2] Prepare mobile store distribution (App Store Connect, Google Play Console, icons, splash screens, TestFlight / Beta)
- [ ] [P2] `TimbreClassifier`: Implement MFCC analysis in core to identify instruments (Guitar vs Voice vs Noise)
- [ ] [P2] `SignalFlowGraph`: Refactor `AudioEngine` to node-based graph routing with Patch Bay UI
- [ ] [P2] `CloudSyncManager`: Design user data JSON schema and implement Supabase/Firebase sync adapter
- [ ] [P2] DSP Input Processor: Fine-tune Noise Gate threshold logic and add Compressor for dynamic range cleaning
- [ ] [P2] AuraTune: Enable 432Hz tuning option
- [ ] [P3] Monetization: Set up RevenueCat, install `@revenuecat/purchases-capacitor`, configure Pro subscription and paywall UI, and test iOS/Android purchase flow
- [ ] [P3] Academy: Ensure lessons exist for all modules (minimum 3-5 steps each)
- [ ] [P3] Module Wishlist: Scope bugs and improvements for Bend Trainer, Chord Capture, Chord Forge, Frequency Flow, Harmonic Orbit, Melody Mirror, Pocket Engine, Resonance Lab, Scale Sleuth, Tonnetz, and Track Tracer

## Known Issues
- `tauri.conf.json` uses `com.spectralsuite.app` (Tauri recommends changing the `.app` suffix on macOS).

## Hot Files
- `apps/tonic/src/App.vue`
- `apps/tonic/src/modules/tonnetz/TonnetzModule.vue`
- `apps/tonic/src/modules/tonnetz/components/OrbitTonnetzBridge.vue`
- `packages/core/src/audio/AudioEngine.ts`
- `packages/core/src/audio/PitchNodePool.ts`
- `packages/core/src/data/SongDatabase.ts`
- `apps/tonic/src-tauri/tauri.conf.json`

## Session Notes
- Migrated all tasks from `TODO.md` into `PINNED.md` (`TODO.md` deleted).
- Added 6 prioritized codebase health items from `/analyze-n-suggest` (`P1`–`P3`).
- Next session `/onboard` will automatically load `PINNED.md` first.
