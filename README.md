# NOVA FRONTIER — MISSION PROTOCOL

A single-player science-fiction exploration game project for Android and PC.

## Current status
This repository starts with a playable **prototype foundation** built with Vite and Three.js. It is not the completed game. The current scene demonstrates basic movement, camera control, a planetary outpost, a beacon interaction, and a simple HUD.

## Run locally
- Install Node.js (18 or newer).
- Run `npm install`.
- Run `npm run dev`.
- Open the local URL printed by Vite.

## Controls
- WASD: move
- Mouse: look around (click the scene to capture the pointer)
- Shift: move faster
- E: inspect the beacon
- Esc: release the pointer

## Project direction
- Platforms: Android and PC
- Mode: single-player story missions
- Visual target: realistic science-fiction presentation
- Story: 10 missions across 6 chapters
- Ship: NOVA-01
- Crew: Abdullah (Commander), Adrian (Pilot), Elena (Scientist), Sarah (Security), Marcus (Chief Engineer), Kareem (Researcher), Hassan (Operations), and NOVA AI.

Planned systems are documented in [GAME_DESIGN.md](docs/GAME_DESIGN.md). Features listed as planned are not represented as completed implementation.

## Current implementation
The project currently contains a Three.js exploration prototype, the 10-mission / 6-chapter campaign data, crew roster, opening briefing dialogue in Arabic/English/Turkish, offline save foundation, campaign UI, initial planet catalog, live suit resources, Android landscape/touch controls, nearby xenobiology scanning, an ancient gate puzzle, mission rewards, a crew assignment control, and a working alloy trade control. This is an in-progress prototype; see [the production roadmap](docs/GAME_DESIGN.md) for implemented and remaining systems.


## Android landscape support
The Android interface is designed for landscape play. The app includes an install manifest requesting landscape orientation and fullscreen display, attempts to request fullscreen and lock landscape after the player's start gesture where the browser allows it, and shows a rotate-device notice in portrait mode. Browser support varies; installing the web app may provide the most consistent launch behavior.


The current prototype includes a 3D NOVA-01 command bridge, fuel-aware route plotting, jump initiation, and saved planet selection. Destination jumps currently switch environment profiles on the shared prototype terrain; unique destination worlds are still being built.


## NOVA-01 ship deck services
- Engine Room console: consumes 1 Structural Alloy from the shared inventory to restore 25% ship power.
- Crew Quarters console: replenishes 20% suit oxygen and 5% ship power while docked inside the ship.
- Vehicle Hangar console: deploys or recalls the Survey Rover and persists its deployed state in the local save.
- Ship interior resource simulation uses sealed-ship oxygen consumption and room-specific power loads; exterior exploration uses the unsealed oxygen rate.
- Android layout remains landscape-first. These are prototype systems and have not yet been validated on physical Android hardware.


## Survey Rover prototype
- A 3D Survey Rover can be deployed from the Vehicle Hangar and appears outside the ship.
- Use the DRIVE SURVEY ROVER control to switch into rover driving mode; WASD or the on-screen directional pad controls movement, and the view follows the rover.
- The rover is sealed for suit-resource simulation and its deployed state is stored in the local save.
- This is an early driving prototype; terrain collision, suspension physics, and real-device gameplay testing remain future work.


## Android APK build
- Android delivery is configured as APK only, using Capacitor.
- The GitHub Actions workflow `.github/workflows/android-apk.yml` builds a landscape-oriented debug APK and uploads it as the `nova-frontier-android-apk` artifact.
- The APK is available only after the Android workflow completes successfully. This repository does not currently provide an AAB or PC release.
