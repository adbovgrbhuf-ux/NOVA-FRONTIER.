# NOVA FRONTIER — MISSION PROTOCOL
## Game design and production roadmap

### Confirmed direction
- Platforms: Android and PC. Android phone gameplay is landscape-first (horizontal), not portrait. The game requests fullscreen and a landscape orientation lock where the browser supports it, and displays a rotate-device notice while a touch device is held in portrait.
- Genre: single-player 3D science-fiction exploration and story adventure.
- Presentation target: realistic, cinematic environments (not cartoon style).
- Campaign: 10 missions across 6 chapters, with a complete story ending.
- Main ship: NOVA-01.
- No multiplayer, PvP, or co-op.

### Main cast
- Abdullah — Commander
- Adrian — Pilot
- Elena — Scientist
- Sarah — Security
- Marcus — Chief Engineer
- Kareem — Researcher
- Hassan — Operations
- NOVA AI — Ship intelligence and mission support

Abdullah is the central commander and should remain visually consistent with the user-approved reference image in all cinematic appearances. Do not invent a replacement face reference.

### Planned gameplay systems
1. Ship bridge, interior spaces, crew quarters, and exterior exploration.
2. Third-person/first-person exploration controls and camera options.
3. A 3D galaxy map, star systems, planets, and a planet encyclopedia.
4. Story mission flow, objectives, discoveries, and cinematic transitions.
5. Suit oxygen, ship fuel, power, resources, and environmental hazards.
6. Planet-specific weather and gravity.
7. Resource gathering, economy, and trading.
8. Alien lifeform discovery, scanning, and cataloguing.
9. Hangar with vehicles and utility robots.
10. Crew skills, tasks, and relationship systems.
11. Caves, ruins, environmental puzzles, and exploration rewards.
12. Local autosave and offline play.
13. Arabic, English, and Turkish voice/text/subtitle settings, with distinct character voices and synchronized facial animation.

### Campaign structure
The campaign is planned as 10 missions grouped into 6 chapters. Mission names, objectives, dialogue, and story beats must be authored and reviewed before being treated as final canon.

### Current implementation status
The initial repository prototype currently contains:
- A Three.js scene with a basic terrain, distant planetary body, stars, and a signal beacon.
- Keyboard movement and mouse-look controls.
- A simple objective HUD and one beacon interaction.

The following are **not implemented yet**: the full campaign, ship interiors, crew AI, planetary simulation, economy, vehicles, save system, multilingual recorded dialogue, facial animation, and final-quality assets.

### Development roadmap
- Phase 1: stable project structure, input abstraction, scene loading, settings, and save foundation.
- Phase 2: player controller, interaction framework, mission objective framework, and first polished environment.
- Phase 3: NOVA-01 interior, crew presence, and cinematic mission flow.
- Phase 4: planet exploration, resources, hazards, scanning, and discoveries.
- Phase 5: campaign missions, story dialogue, localization, and audio production.
- Phase 6: Android/PC performance, accessibility, QA, and release packaging.

### Quality principles
- Preserve approved story and character continuity.
- Build systems in testable modules rather than one giant file.
- Keep mobile performance in mind without sacrificing the PC target.
- Never label planned features as complete until implemented and tested.

## Implementation update — 2026-12-24
The repository now also includes:
- Structured campaign data for all 10 missions and 6 chapters.
- Crew roster data and role/skill/task assignment foundation.
- An opening cinematic briefing with Arabic, English, and Turkish dialogue text.
- Offline local save/load, discovery journal, save export/import helpers, and settings persistence.
- Interface language selection for Arabic, English, and Turkish, including RTL direction for Arabic.
- Campaign panel showing chapter, mission objective, crew manifest, mission log, and completion progress.
- Initial planet catalog for Kepler Outpost, Vesper-9, Nacre, and Orison.
- Ship resource simulation foundation for fuel, power, oxygen, and alerts.
- Offline inventory/trade validation foundation.
- Android touch movement controls and touch-look input, alongside keyboard/mouse controls.

These are foundations and initial playable interface systems, not a completed full-scale game. The repository still needs full ship and planet environments, mission-specific gameplay and puzzles, third-person camera, complete crew interactions, alien lifeform scanner/catalog, vehicles/robots/hangar, weather and gravity simulation, economy integration into the game loop, recorded voice acting, lip-sync/facial animation, complete localization of every screen, final 2K assets, and device performance/build testing.


## Additional implemented prototype systems
- Android landscape install preference, fullscreen/landscape request after the start gesture, and a portrait rotation notice.
- Expanded Kepler landing zone with scattered rock formations, ruined pillars, and a large ancient arch.
- Live suit oxygen and power readouts with gradual resource consumption, low-resource warning, and periodic offline save.

## Exploration systems foundation — 2026-12-24
- Added a planetary landing-zone environment with rock fields, ruined pillars, and an ancient arch.
- Added a planet environment model with gravity, temperature, weather type, wind, visibility, and a time-varying weather state helper.
- Added a xenobiology discovery catalog and scan-state functions for several possible lifeform discoveries.
- Added a reusable ancient gate puzzle state machine with sequence validation and attempt tracking.
- Integrated suit oxygen and power drain into the live HUD and periodic local save.
- Added Android landscape manifest metadata and runtime fullscreen/orientation-lock requests, with a portrait rotation notice fallback.

These new data/system modules are foundations. The alien catalog and gate puzzle logic still need in-world scan targets, puzzle interfaces, animations, audio, and mission integration. Weather and gravity profiles still need to be connected to each planet's full gameplay scene and movement physics.


## Playable interaction pass — 2026-12-24
- The opening briefing now completes mission 01 and advances the saved campaign.
- The signal beacon can be inspected with E / the mobile INTERACT control and completes mission 02.
- A nearby glowing microfauna marker can be scanned into the xenobiology catalog.
- The ancient archive marker completes mission 03; the nearby gate puzzle accepts the symbol-key sequence 3, 1, 2 and completes mission 04.
- Weather visibility now affects scene fog density during the live scene.
- Completing an interactive mission grants 25 credits. Credits and inventory are saved locally.
- The ship operations HUD has a working Adrian survey assignment button and a structural-alloy purchase button. Trading is rejected until the player has enough mission credits.



## NOVA-01 bridge and navigation prototype
- Added a 3D command bridge interior that can be entered/exited with the bridge button or B key.
- Added a navigation console with four selectable destinations.
- Plotting a route checks fuel and reserves 5%; initiating the jump updates the current planet, saved navigation state, location label, and planetary environment palette/weather profile.
- Fuel is displayed in the HUD and navigation state persists in local saves.
- This is a playable prototype transition using shared terrain geometry and planet-specific environment profiles; unique handcrafted terrain, structures, missions, and landing cinematics for each destination remain in development.


## NOVA-01 ship deck services
- Engine Room console: consumes 1 Structural Alloy from the shared inventory to restore 25% ship power.
- Crew Quarters console: replenishes 20% suit oxygen and 5% ship power while docked inside the ship.
- Vehicle Hangar console: deploys or recalls the Survey Rover and persists its deployed state in the local save.
- Ship interior resource simulation uses sealed-ship oxygen consumption and room-specific power loads; exterior exploration uses the unsealed oxygen rate.
- Android layout remains landscape-first. These are prototype systems and have not yet been validated on physical Android hardware.


## Distinct planetary surface prototypes
- Vesper-9 has volcanic rock fields, glowing thermal vents, and ash-toned terrain.
- Nacre has a shallow ocean surface, translucent water layer, and coastal ice formations.
- Orison has frozen ground, ice spires, and a cold ambient light feature.
- Planet-specific surface groups are switched when the navigation system confirms arrival. Kepler Outpost retains its original beacon, archive, and ruin landmarks.
- These are early procedural biome prototypes, not yet complete standalone planet maps; collision, mission placement, landing cinematics, and physical-device validation remain future work.


## Planet-specific exploration sites — 2026-12-24
- Vesper-9 includes an abandoned research relay structure with a beacon mast.
- Nacre includes a submerged ocean observatory prototype.
- Orison includes a frozen cave entrance and ice-crystal markers.
- Each site is visible only on its corresponding planet and can be scanned with the existing interaction control when the commander is nearby.
- Scans are stored in the local discovery journal and award one research-data point plus 10 credits once per site. Repeated scans do not award duplicate rewards.
- Planet arrival resets the exterior landing position and activates the matching planetary site group.
- These are initial exploration landmarks. Dedicated mission chains, complex cave interiors, underwater traversal, hazards with full gameplay effects, and final art remain future work.


## Orison ice cave exploration prototype — 2026-12-24
- Added a separate cave interior scene with an enclosed chamber, ice formations, ambient lights, a central ancient console, and a return portal.
- The Orison cave entrance opens the interior when the commander interacts nearby. Movement is bounded inside the cave; the player can return to the surface through the portal.
- The console accepts the symbol sequence 2, 3, 1 using the existing number-key puzzle input.
- Solving it records the ancient ice-core discovery, adds 3 research-data points and 30 credits once, and persists the result in the local save.
- This is a first interior-room prototype. Full cave networks, collision geometry, mission dialogue, sound, cinematic transitions, and device QA remain outstanding.


## Vesper-9 research relay interior prototype — 2026-12-24
- Added a separate abandoned research relay interior with a sealed room, central analysis console, wall displays, storage crates, warning lights, and a visible entrance/exit marker.
- The Vesper-9 relay surface landmark now opens the interior when the commander interacts nearby. The player can return to the volcanic surface through the entrance marker.
- Three research terminals contain an evacuation log, thermal analysis, and an Elena field note. Each record is added to the local discovery journal once and grants 1 research-data plus 10 credits; repeat scans do not duplicate rewards.
- The relay is an initial single-room exploration prototype. Multi-room facility traversal, voiced dialogue, cinematic transitions, advanced interactions, and physical Android QA remain future work.

 
## Nacre submerged ocean observatory interior prototype — 2026-12-24
- Added a domed underwater observatory room with a transparent viewing shell, structural supports, pressure hatch, central holographic instrument, and illuminated archive stations.
- The Nacre surface observatory landmark now opens the interior. The commander can return to the surface through the pressure hatch.
- Three archive terminals record a hull-pressure log, Elena's abyssal lifeform scan, and Kareem's signal trace. Each is stored once in the local discovery journal and grants 1 research-data plus 10 credits; repeat scans do not duplicate rewards.
- Interior movement is bounded to the observatory chamber. This is a single-room prototype; underwater traversal, pressure simulation, multi-room access, voiced dialogue, and physical Android QA remain future work.


## Animated planetary xenobiology pass — 2026-12-24
- Added a modular planetary fauna scene with four moving lifeforms: Silica Crawler (Kepler Outpost), Vesper Spore Colony (Vesper-9), Nacre Drifter (Nacre), and Orison Lumen (Orison).
- Each creature has a distinct procedural 3D silhouette, luminous details, and a simple movement/bobbing animation. Fauna is activated only on its matching planetary surface and hidden while the commander is inside a facility or cave.
- The commander can approach a moving organism and use E / INTERACT or the mobile INTERACT control to scan it. Each first scan records its classification and habitat in the xenobiology catalog, grants 1 research-data and 10 credits, and persists through the local save. Duplicate scans do not grant rewards again.
- The campaign panel now includes a Xenobiology Catalog section showing scanned species and progress.
- This is a lightweight procedural fauna prototype, not advanced creature AI. Behaviors, collision, audio, ecosystem simulation, and physical Android performance testing remain future work.


## Wildlife behavior and scan feedback — 2026-12-24
- Planetary creatures now use proximity-aware movement. When the commander approaches, each species smoothly shifts away from the observer while continuing its own ambient path and animation.
- The Nacre Drifter gains additional vertical separation while startled; crawler limbs and drifter fins increase their motion during a retreat response.
- Creature movement uses frame-delta smoothing and remains limited to the currently active planet. Fauna stays hidden in the cave, relay, and observatory interiors.
- Successful first-time xenobiology scans now trigger a short synthesized confirmation tone through the Web Audio API. Audio is created only after the player initiates a scan; unsupported or blocked audio contexts fail gracefully without stopping gameplay.
- This remains lightweight behavior logic rather than advanced autonomous AI. Navigation around obstacles, group behavior, feeding, sleep cycles, and device-specific audio validation are still future improvements.


## Xenobiology proximity scanner HUD — 2026-12-24
- Added an in-world HUD alert when a planetary organism is within 22 meters of the commander.
- The alert names the detected species and distinguishes already-catalogued organisms from new discoveries.
- The prompt changes with range: it asks the player to move closer outside the 10-meter scan radius and shows scan-ready guidance inside that radius.
- The scanner HUD is suppressed inside the ship bridge, Orison cave, Vesper relay, and Nacre observatory.
- Creatures now turn to watch the commander at medium range before smoothly retreating at close range. This is a simple awareness response, not a full perception or pathfinding system.
- The interface is styled for the Android landscape HUD. Physical device readability and touch testing remain outstanding.


## Expanded planetary wildlife populations — 2026-12-24
- Increased the surface fauna population from one to two individuals per species across Kepler Outpost, Vesper-9, Nacre, and Orison.
- Individuals of the same species use separate home locations, movement phases, and slightly different movement speeds so the habitats feel less like a single looping marker.
- Scanning remains species-based: cataloguing one individual records that species, and scanning another individual of the same species does not award duplicate research or credits.
- The xenobiology progress display remains four unique species, not eight individual creatures.
- Population density is intentionally limited to keep the procedural prototype lightweight on mobile hardware.


## Planetary surface collision prototype — 2026-12-24
- Added lightweight circular collision footprints for procedural surface rocks on Vesper-9, Nacre, and Orison.
- Commander movement is blocked by rock footprints while remaining able to slide along their edges; the Survey Rover uses a wider collision radius to account for its larger body.
- Rock placement leaves protected clearance around the main surface arrival area and the three major planetary facility entrances.
- Interior locations (NOVA-01 bridge, Orison cave, Vesper relay, and Nacre observatory) bypass the surface collision pass and retain their existing movement bounds.
- This is a lightweight 2D obstacle-avoidance layer, not full 3D physics, terrain deformation, wheel suspension, or collision against every decorative object. Physical Android testing remains outstanding.

- Kepler Outpost's landing-zone rock field now also contributes collision footprints, with clear approach corridors around the signal beacon and ancient archive.


## Survey Rover terrain response prototype — 2026-12-24
- Reorganized the rover model into a sprung body and four independently positioned wheel meshes.
- Added lightweight planet-specific procedural surface sampling. Wheel heights respond independently to the sampled surface while the chassis pitches and rolls gently across uneven ground.
- Added a speed-scaled body bounce and retained wheel rotation, rover steering, and the existing wider rock-collision radius.
- The terrain response is a visual suspension approximation over the current procedural surface; it is not a full suspension solver, tire-contact simulation, or deformable terrain system.
- Desktop and physical Android runtime testing are still required to validate handling, camera comfort, and performance.

## Survey Rover driving controls — 2026-12-25
- Added separate forward/reverse throttle behavior, lower reverse speed, and a Shift boost speed.
- Added a dedicated Space / X brake input and a touch BRAKE control shown only while driving the deployed rover.
- Rover acceleration and coasting use separate response rates to make the vehicle feel heavier than on-foot movement.
- This remains an arcade-style control model; it does not claim tire grip, drivetrain, or full vehicle physics simulation.

## Survey Rover steering and camera response — 2026-12-25
- Replaced rover lateral strafing with yaw-based steering. A/D and left/right touch controls now turn the rover rather than moving it sideways.
- Steering response scales with current speed and reverses steering direction while backing up.
- The front wheel assemblies pivot visually with steering input; the camera yaw follows the rover heading.
- Throttle, reverse, boost, braking, collision handling, and terrain suspension remain integrated. This is still an arcade handling model, not a physically accurate vehicle simulation.

## Survey Rover instrument panel and lighting — 2026-12-25
- Added a live rover dashboard while the player is driving: speed in km/h, ship power reserve, motor temperature estimate, and brake/boost status.
- Added paired forward spotlights that activate during rover control and rear brake lamps that brighten while braking.
- Motor temperature is a lightweight gameplay estimate that rises under acceleration/boost and cools while stopped or braking; it is not a measured thermal simulation.
- Dashboard visibility follows rover driving mode and is laid out for the landscape HUD. Device readability and physical Android lighting/performance checks remain outstanding.

## Survey Rover battery and hangar charging — 2026-12-25
- Added a persistent rover battery level, saved with the vehicle state and restored on the next session.
- Battery consumption increases under boost, is lower during ordinary travel, and continues at a small rate while the active rover systems are on.
- The live instrument panel now reports rover battery rather than ship power, and the speed unit is explicitly km/h.
- When the rover is deployed and the commander is inside the NOVA-01 hangar, the battery recharges gradually. An empty battery prevents further powered driving and displays a return-to-hangar warning.
- This is a lightweight gameplay resource model; it is not an electrical engineering or battery-temperature simulation.


## Survey Rover ground scanner — 2026-12-25
- Added a rover-only planetary ground scanner with three authored signal nodes on each of the four current planetary surfaces: Structural Alloy deposits, Energy Crystal veins, and ancient signal traces.
- While driving, the HUD reports the nearest undiscovered signal, its approximate compass direction, and distance. Signals are detected within 48 meters and can be recovered within 15 meters.
- Desktop scanning uses R; the landscape touch HUD includes a dedicated SCAN button. A short 2.5-second cooldown prevents repeated rapid scans.
- First-time recovery records the node in the local discovery journal. Alloy and crystal deposits add one matching existing inventory item; ancient traces add two research-data points. Each recovery also grants its configured credits and cannot be claimed twice.
- Scanner signals are limited to the current planet and are hidden when the commander leaves rover control. The system reuses the existing inventory, credits, research-data, and local-save structures.
- This is a lightweight proximity-based discovery prototype. Signal nodes are authored gameplay points rather than a geologically simulated resource field; direction is approximate, and physical Android touch/performance testing remains outstanding.


## Survey Rover resource extraction feedback — 2026-12-25
- Successful recovery of an undiscovered ground-scanner deposit now creates a short 3D extraction burst at the deposit location. The effect uses a pulsing ground ring, a glowing resource core, and rising fragments; its tint differs for alloy, crystal, and ancient-trace discoveries.
- Added synthesized confirmation tones with distinct note patterns for alloy, crystal, and artifact recovery. Audio is created only after the player's scan interaction, using the browser Web Audio API; no external audio assets are required.
- Effects self-expire and dispose their temporary geometries and materials to limit accumulated scene resources.
- This is a visual/audio feedback prototype rather than a full drilling animation or persistent physical deposit model. It still requires runtime and Android device testing.


## Survey Rover articulated extraction arm — 2026-12-25
- Added a mechanical articulated arm on the rover's starboard rear quarter, with a shoulder joint, reinforced boom, hydraulic detail, elbow, forearm, drill housing, rotating drill bit, and a work light.
- A successful ground-scanner recovery triggers a short deploy, drilling, and retract sequence. The arm animates through the rover update loop and returns to its stowed position when complete.
- The extraction arm is a visual gameplay interaction prototype. It does not yet physically deform terrain, attach to a resource node, or implement force/kinematic simulation; Android device validation is still required.


## Survey Rover six-wheel running gear — 2026-12-25
- Updated the rover model from four wheel assemblies to a six-wheel layout with three axles.
- Suspension terrain sampling now evaluates all six wheel positions, averages the left and right sides independently, and derives pitch from the front and rear axles.
- Front axle steering pivots remain active; all six wheels receive individual terrain height adjustment and rolling animation.
- This remains a procedural visual suspension approximation, not a full independent wheel physics simulation.


## Survey Rover obstacle footprint alignment — 2026-12-25
- Planetary obstacle resolution now uses the rover's world center instead of the trailing camera position, preventing the collision proxy from being offset behind the vehicle.
- The rover collision radius was increased to better approximate the six-wheel chassis footprint; on-foot collision retains its smaller radius.
- Movement still slides around circular obstacle footprints using the lightweight multi-pass resolver. This is not full oriented-box or wheel-by-wheel collision physics and needs hands-on gameplay validation.


## Procedural planetary ground elevation — 2026-12-25
- Replaced the flat surface mesh on Vesper-9, Nacre, and Orison with a subdivided ground mesh carrying subtle deterministic height variation.
- The vertex-height function uses the same broad and fine procedural sampling pattern and planet roughness values as the Survey Rover suspension prototype, keeping visible terrain variation aligned with wheel-height sampling.
- Ground normals are recalculated after displacement for more natural lighting across the surface.
- This is a lightweight height-field visual prototype; it does not add terrain deformation, cliff traversal, or full character-ground physics. Kepler Outpost retains its existing landing-zone terrain.

## Planetary landmark approach detailing — 2026-12-25
- Expanded the Vesper-9 relay, Nacre observatory, and Orison cave entrance with six low-profile illuminated approach markers around each site.
- Added small service crates, status lamps, and a subtle cable detail to give the facilities more environmental scale and make their entrances easier to identify.
- Details are attached to each planet-specific site group, so they appear only when the matching planet is active and inherit the existing site's visibility behavior.
- The additions are decorative set dressing; they do not change site interaction ranges, discovery rewards, collision, or interior transitions. Physical Android visual/performance testing remains outstanding.

## Planetary geological landmark pass — 2026-12-25
- Added sixteen deterministic candidate formations to each procedural surface biome, with planet-specific silhouettes: dark volcanic outcrops on Vesper-9, layered mineral pillars on Nacre, and tall ice spires on Orison.
- Formation placement is seeded for repeatable world layouts and skips protected landing/facility approach zones.
- Each visible formation contributes a lightweight circular obstacle footprint so the commander and Survey Rover can navigate around the larger landmarks.
- These are procedural environment props over the existing height-field surface, not destructible geology or a full terrain/physics simulation. Android performance and in-game navigation still require runtime testing.

## Visible planetary resource deposits — 2026-12-25
- Added visible 3D surface markers at the authored Survey Rover scanner coordinates on Vesper-9, Nacre, and Orison.
- Structural Alloy sites use metallic fragments, Energy Crystal sites use luminous crystal clusters, and ancient signal traces use a distinct floating relic marker.
- The marker coordinates are sourced from the same ground-scanner node catalog, so the visible deposit and the scanner's detected target share one location definition.
- Markers are attached to their planet's surface group and therefore switch visibility with planetary arrival. They are visual landmarks; discovery rewards and one-time collection remain governed by the existing scanner save state.
- Kepler Outpost scanner nodes remain functional but do not yet have these new visible deposit props. This pass does not add physical mining simulation or change scanner ranges.

## Animated planetary resource beacons — 2026-12-25
- Resource deposit landmarks now provide a subtle live signal animation while their planetary surface is active.
- Beacon rings rotate and pulse in scale/opacity; ancient relic markers rotate and float gently; mineral fragments receive restrained motion.
- Animation updates use the existing frame delta and elapsed world time, and inactive planetary groups are skipped to limit unnecessary work.
- The animation is presentation feedback only. Scanner range, discovery state, rewards, and saved inventory behavior remain unchanged.

## Survey Rover 3D scanner bearing guide — 2026-12-25
- Added a world-space guidance beam between the driven Survey Rover and its nearest undiscovered ground-scanner signal while the signal is inside the scanner's 48 m detection radius.
- The destination is marked by a pulsing ground ring and a small vertical beacon; the existing HUD continues to provide the compass-sector label and exact approximate distance.
- The guide is hidden when the player leaves rover-driving mode, no undiscovered signal is in range, or the rover changes to a state where the scanner HUD is not active.
- The target marker uses the same deterministic terrain-height function and the same scanner node coordinates as the visible planetary deposits.
- This is a visual navigation aid only; it does not change scan range, resource rewards, collision, or discovery persistence. Mobile runtime and visual validation remain outstanding.

## Kepler Outpost visible resource deposits — 2026-12-25
- Added visible 3D markers for the three existing Kepler Outpost ground-scanner nodes: Structural Alloy, Energy Crystal, and Ancient Signal.
- The markers reuse the scanner catalog's exact coordinates and the same metallic, luminous-crystal, and floating-relic styles used on the other planetary surfaces.
- Kepler's deposit group is activated by the existing planet visibility switch and participates in the shared beacon animation update.
- The existing Kepler landing zone and terrain remain intact; this adds a separate marker group rather than replacing its ground mesh or scenery.
- These are visual discovery landmarks only; scanning, rewards, and saved one-time collection behavior are unchanged. Runtime and Android visual validation remain outstanding.


## Ground-scanner deposit collection state — 2026-12-25
- Visible resource deposit markers now reflect the saved discovery journal: an uncollected alloy, crystal, or ancient-trace marker remains visible, while a deposit disappears from the surface after its first successful recovery.
- The state is restored from the local save when the planetary world is initialized and refreshed immediately after a successful rover scan.
- Scanner range, rewards, inventory, and one-time discovery rules are unchanged. This is a presentation-state improvement; physical mining and Android device validation remain outstanding.


## Planetary deposit recovery progress HUD — 2026-12-25
- Added a per-planet recovery counter to the Survey Rover ground-scanner panel, showing recovered deposits against the total authored scanner nodes on the active world.
- The counter is derived from the same scanner node catalog and the saved discovery-entry IDs used by one-time resource recovery, so it updates immediately after a successful scan and restores after loading a local save.
- The readout remains visible in the rover scanner panel while driving; it does not change scanner range, resource rewards, or discovery rules.


## Campaign resource recovery journal — 2026-12-25
- Added a Resource Recovery Log to the campaign panel, listing all authored ground-scanner deposits across Kepler Outpost, Vesper-9, Nacre, and Orison.
- Each planet shows its recovered count and each deposit is marked RECOVERED or UNSEARCHED using the same persistent discovery IDs as the scanner.
- The journal includes the overall recovery total and is rebuilt from the local save, so it remains consistent after reloads and planet travel.
- This is a campaign-panel record only; scanner mechanics and resource rewards are unchanged.


## Android APK packaging pipeline — 2026-12-25
- Added Capacitor Android packaging configuration with application ID `com.kiteblend.novafrontier` and the Vite production output directory.
- Added a GitHub Actions workflow that builds the web bundle, generates the Android project, synchronizes the bundled game, enforces landscape orientation, and assembles a debug APK.
- The workflow uploads `app-debug.apk` as the `nova-frontier-android-apk` build artifact when the full Android build succeeds.
- This is an APK-only delivery path; no Android App Bundle (AAB) or PC release is configured here.
- The APK is not yet verified until the Android workflow completes successfully and its artifact is available. Physical-device installation and gameplay validation remain outstanding.

### Xenobiology scan reactions
- Successful scans now trigger a short creature response: the specimen turns toward the scanner, briefly brightens its aura, and performs a subtle scale pulse.
- The existing expanding ground scan ring remains synchronized with the response.
- The response is visual feedback only; it does not change creature health, mission rewards, or catalog progression.


## Vesper-9 ancient sentinel encounter — 2026-12-25
- Added a fully procedural 3D hovering sentinel with a faceted armored shell, three articulated-looking side struts, illuminated control core, rotating halo, and animated signal ring.
- The sentinel becomes available only after campaign mission 06 is reached and only on Vesper-9; its disabled state is stored in the existing local discovery journal.
- The encounter is resolved through close-range interaction with the exposed control core, not graphic combat. Successful deactivation grants 2 research data and 20 credits once, and completes mission 06 when it is the active mission.
- Added a proximity notification and updated mission 06 field objectives to describe the actual encounter.
- This is a procedural gameplay prototype, not a rigged enemy AI, ranged combat system, or cinematic boss encounter. Android runtime, collision feel, and performance still require device testing.
