# 📌 Pinned Context

> Brand: ⚡ **ASTP - Another Stolen Thunda Product**
> Last pinned: 2026-12-26T20:39:57-05:00
> Session: Initialized Tauri v2 in `apps/tonic`, wrote ADR-001 and walkthrough docs, and migrated `TODO.md` to `PINNED.md`.

## What Was Done
- Installed `@tauri-apps/cli` (`2.13.1`) as a devDependency in `apps/tonic`.
- Initialized Tauri v2 in `apps/tonic/src-tauri/` (`com.spectralsuite.app`, `1280x800`, `devUrl: http://localhost:5173`, `frontendDist: ../dist`).
- Added `tauri`, `tauri:dev`, and `tauri:build` scripts to `package.json` and `apps/tonic/package.json`.
- Verified `npm run type-check --workspace apps/tonic` passes cleanly.
- Created `docs/adr/ADR-001-tauri-desktop-setup.md` and `docs/walkthroughs/2026-12-26-tauri-desktop-setup.md`.
- Migrated all roadmap items from `TODO.md` into `PINNED.md`.

## What's Next
- [ ] [P0] Accept Xcode license (`sudo xcodebuild -license`) and verify `cargo check` in `apps/tonic/src-tauri`
- [ ] [P0] Run `npm install` at repo root to repair missing `@babel/helper-create-class-features-plugin/lib/index.js` and verify `npm run build:tonic`
- [ ] [P0] Test Tauri dev mode (`npm run tauri:dev`) and production build (`npm run tauri:build`)
- [ ] [P1] Install Windows Visual Studio Build Tools + WebView2 (for Windows builds)
- [ ] [P1] Build platform installers: Windows `.msi`, macOS `.dmg` / `.app`, and optional Linux `.AppImage` / `.deb`
- [ ] [P1] Set up Tauri code signing (Windows + macOS) and configure auto-updates
- [ ] [P1] Verify `SharedArrayBuffer` (COOP/COEP) and `VITE_FORENSIC_PROXY_URL` inside packaged Tauri WebView
- [ ] [P2] Install Xcode + iOS Simulator and Android Studio + SDK for Capacitor
- [ ] [P2] Install `@capacitor/core` and `@capacitor/cli`, and initialize Capacitor in `apps/tonic` (`com.spectralsuite.app`, `webDir: dist`)
- [ ] [P2] Add iOS and Android platforms (`npx cap add ios`, `npx cap add android`)
- [ ] [P2] Install `@capacitor-community/audio` and configure mic permissions in iOS `Info.plist` and Android `AndroidManifest.xml`
- [ ] [P2] Build (`npm run build`), sync (`npx cap sync`), and test audio capture on simulators, emulators, and physical devices
- [ ] [P2] Prepare mobile store distribution (App Store Connect, Google Play Console, icons, splash screens, TestFlight / Beta)
- [ ] [P2] `AudioBufferEngine`: Implement circular buffering in `AudioWorklet` and `useRecorder` composable (looping, backing tracks, instant replay)
- [ ] [P2] `UniversalMidiBridge`: Create Event Bus for MIDI normalization and `useMidi` composable for external devices
- [ ] [P2] `TimbreClassifier`: Implement MFCC analysis in core to identify instruments (Guitar vs Voice vs Noise)
- [ ] [P2] `SignalFlowGraph`: Refactor `AudioEngine` to node-based graph routing with Patch Bay UI
- [ ] [P2] `CloudSyncManager`: Design user data JSON schema and implement Supabase/Firebase sync adapter
- [ ] [P2] DSP Input Processor: Fine-tune Noise Gate threshold logic and add Compressor for dynamic range cleaning
- [ ] [P3] Monetization: Set up RevenueCat, install `@revenuecat/purchases-capacitor`, configure Pro subscription and paywall UI, and test iOS/Android purchase flow
- [ ] [P3] Academy: Ensure lessons exist for all modules (minimum 3-5 steps each)
- [ ] [P3] AuraTune: Enable 432Hz tuning option
- [ ] [P3] Module Wishlist: Scope bugs and improvements for Bend Trainer, Chord Capture, Chord Forge, Frequency Flow, Harmonic Orbit, Melody Mirror, Pocket Engine, Resonance Lab, Scale Sleuth, Tonnetz, and Track Tracer

## Known Issues
- `cargo check` in `apps/tonic/src-tauri` failed because the local Xcode license has not been accepted (`sudo xcodebuild -license`).
- `npm run build:tonic` failed because `node_modules/@babel/helper-create-class-features-plugin/lib/index.js` is missing.
- `TODO.md` previously referenced `apps/director`, which no longer exists (`apps/tonic` is the active unified dashboard).

## Hot Files
- `apps/tonic/src-tauri/tauri.conf.json`
- `apps/tonic/src-tauri/Cargo.toml`
- `apps/tonic/package.json`
- `package.json`
- `apps/tonic/vite.config.ts`
- `packages/core/src/audio/AudioEngine.ts`
- `docs/adr/ADR-001-tauri-desktop-setup.md`

## Session Notes
- Migrated all tasks from `TODO.md` into `PINNED.md`.
- Priority order from `TODO.md`: 1. Tauri (Desktop), 2. Capacitor (Mobile), 3. Core Architecture, 4. Monetization.
- Next session `/onboard` will automatically load `PINNED.md` first.
