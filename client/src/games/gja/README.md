# Grand Job Auto — Stage 4 visual update

A WiseWorld career adventure built on Stage 3 fixed. Play one shift in Wise Town, print CVs, visit employers and earn an offer before 17:30.

## Integration

Copy the enclosed `gja` folder to `client/src/games/gja/` in the WiseWorld repository. Use the existing lazy route `/play/grand-job-auto`. The module uses the existing React, React Router and Phaser 3.90 dependencies. It requires no server changes. The separate offline build is for local play only.

Run `node --test client/src/games/gja/tests/*.test.js` from the repository root. Run the normal client production build and check the route under the site's own CSP. Append `?debug=gja` to expose the running scene as `window.__gja`.

## Changes

- Skyline.jsx draws the title backdrop with a pixel sunset, elevated train and clock tower. The artwork uses the selected driver and the existing car.
- GrandJobAutoPage.jsx and GrandJobAuto.module.css update the driver and pace selection, HUD, mission panel, mobile controls and destination map. Labels sit above or below fixed pin centres. A destination list provides large buttons for close locations. The mobile mission strip can wait for an interview once invited.
- StreetScene.js adds roof tiles, chimney caps, inset doors, window boxes, shop awnings, glass reflections, cast shadows, foliage, grass and water details. Ground textures and buildings are baked at scene creation. Touch prompts omit the keyboard hint.
- Rush displays its existing duration of roughly 5½ minutes. City takes roughly 10 minutes. Actions can advance the clock and open panels pause it.
- Kept the Stage 3 traffic fixes, chosen pace on replay, pedestrian exclusions, transit network and fares, CSP image loader, debug hook, save format and all 124 PNGs.

## Play

Walk or drive with WASD, arrow keys or the touch pad. Use E, Space or the action button at doors and stops. Select a destination in MAP and press GO for automatic travel. Move manually to cancel. MAP → TRANSPORT includes the £1 buses and £2 Underground. The shift and personal best use local storage under `gja.v1`. Resume starts at home.

## Verification

All 25 Node tests passed. A standalone React 19 and Vite production build passed. Chromium checks at 1280 × 820 and 390 × 844 covered starting, GO to the library, printing, three applications, waiting, buying kit, answering three questions, winning an offer and replaying. Both runs also took bus 12 from Parkside to High Street West and the Underground from High Street to Parkside. The browser checks used the debug hook to position the player for later interactions. They did not walk every route. The complete WiseWorld client and deployment configuration were outside the supplied archive.

The Tiled map lives in data/town.json. Transit coordinates remain in game/transit.js. The four extra drivers retain their original palette variants and outfits still affect the interview through inventory. This update focuses on visuals and navigation.
