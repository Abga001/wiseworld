# Grand Job Auto — Phase 2
A playable game module for WiseWorld. This package replaces the phase-one test build, using React, Phaser 3.90 and the existing React Router route. No server, account or new runtime dependency is required.

## Install in your WiseWorld repo
1. Back up the current `client/src/games/gja/` folder (or work on a Git branch).
2. Extract the archive at your repository root, replacing files within `client/src/games/gja/`. Keep your other site files unchanged.
3. From your normal repo root run `npm run setup` if necessary and `npm run dev`. Open `http://localhost:5173/play/grand-job-auto`.
4. Verify on desktop and mobile, then run your existing production build and tests. The handoff already defines the lazy route in App.jsx; no routing change should be needed.
5. When ready for a public launch, add the game card to your Play page using the existing card structure and route. No Play.jsx changes are included in this package; the game can remain a test route until you approve public listing.

## Controls
- Arrow keys / WASD, or hold the on-screen directional buttons, to walk or drive.
- E, Space, or ACT at a marked door / near the car.
- MAP to select a destination; GO on the waypoint to auto-walk/drive along a collision-aware street route at ordinary movement speed. Manual movement cancels routing.
- Print five CVs for free, apply to three or more employers, wait for a call, buy the requested kit, attend at the right time, and pass the interview before 17:30.
- The notice board near the park includes a suspicious advert; reporting it earns reputation.
- Each fresh local date seeds a reproducible hiring mix and shuffled interview choices. Score and the in-progress shift save locally to `gja.v1`. On resume the character spawns at home rather than restoring its exact position.
- CRT scanlines are optional (desktop toggle); reduced-motion preferences disable the scanlines and animated meter transition.
- No data is sent to a server by this module: analytics moments are local custom window events, preserving the handoff's event convention.

## Main source files
- GrandJobAutoPage.jsx — menu, responsive HUD, mission map, job cards, shop, interview, results.
- GrandJobAuto.module.css — game styling.
- game/createGame.js — Phaser boot and event bridge.
- game/scenes/StreetScene.js — town graphics, sprites, collisions, camera, walking/driving.
- game/map.js — map geometry, positions, and route planning.
- data/shiftContent.js — editable fictional places, clothes, timing, tips, and questions.
- data/shiftEngine.js — pure shift logic, validation, local persistence and scoring.
- assets/ — transparent PNG frames cropped and keyed from your supplied two sprite sheets, plus four colour variants of the red racer.
- tests/shift.test.js — ten Node tests for deterministic daily shifts, budget, CVs, interviews, scams, clock, and route planning.
- data/phase1Jobs.js — original data retained for reference.

## Verification
Standalone React/Vite development preview and production build passed. Browser smoke test on desktop: start, travel to library, print CVs, apply at three employers, receive call-back, buy smart-casual kit, arrive and pass all three interview questions, see 65 REP and offer screen. A 390 × 844 CSS viewport was inspected for portrait layout, start screen, and controls. The full real WiseWorld monorepo was not supplied so this package has not been built against the complete Azure-hosted website.

Run isolated tests from repo root:
```sh
node --test client/src/games/gja/tests/shift.test.js
```

## Prototype boundaries
The other four driver choices use palette variants of the supplied racer rather than bespoke suit/hi-vis/medical uniforms. Shop clothing is represented in the inventory and interview checks, not composited onto the sprite. Town facades are original procedural pixel art. Traffic is simplified arcade traffic. All vacancies are fictional learning content; real application requirements and interview timelines vary. The private preview is independent of the real WiseWorld site. Public deployment and Play-page listing should be done in your own repo after review.

## Stage 1: the bigger town (added by Claude)
- The town is now a Tiled map: `data/town.json`. Open it in Tiled (mapeditor.org, free) and drag things about. No code changes needed.
  - **roads**: polylines with a `width` property (80 main, 64, 52 lanes). Curves are smoothed automatically. An ellipse is a roundabout.
  - **water**: polylines with a `width` (the river) or ellipses (ponds). Roads over water become bridges.
  - **parks**, **districts** (name shows in the HUD, optional `tint`), **paths** (park footpaths).
  - **buildings**: rectangles. Name one after a place id (`library`, `cafe`, `tech`...) to make it interactive; its door is the middle of the bottom edge, so put a road just below it. `style` = shop, office, houses, clinic, warehouse; `sign` = text on the front.
  - **props**: points of class `carStart`, `crossing`, `bench`, `busstop`.
- After editing, run `node --test client/src/games/gja/tests/shift.test.js`. It checks no building sits on a road and every door can be reached on foot and by car.
- Sprites in `assets/` are cut from the Gemini sheets: racer, F1 car, bus, lorry, taxi (8 directions each) and hatchbacks in four colours (moving and parked). The other four drivers are colour variants.
  - **carparks** layer: rectangles that fill with parked hatchbacks (nose-in or nose-out).
  - Traffic mix and speeds: `VEHICLES` near the bottom of `StreetScene.js`. Buses keep to main roads and pause at bus stops; lorries keep to the docks, South Road and the Avenue. Traffic follows the roads on the left and waits if you're in its way. Bumps only count when you drive yourself.
- `game/map.js` turns the map into shapes, an 8px collision grid and the route finder. `game/scenes/StreetScene.js` draws it.
