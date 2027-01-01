# Room 00

Can the same apparent subject produce a clue, a spoiled exposure and a repeat?

[Read the Genflick study](https://genflick.com/blog/research/room-00-mirror-photography-game) · [Try the experiment](world/study/README.md) · [Open the 3D source](world/game-worlds/mystery/index.ts) · [Standalone starter](#standalone-starter)

## Play the 3D world

Use Node.js 24.12 or later and a browser with WebGL 2. From the repository root run

~~~sh
cd world
npm ci --ignore-scripts
npm start
~~~

Open the local URL printed in the terminal. Click the game to focus it. Walk with W A S D and aim by dragging or using the arrows. Press E for the shutter, Z for zoom and R for the replay.

This edition builds [replacement textures](world/materials/mystery.mjs) locally. The world is silent. You can inspect cue events in the browser console. The article describes other builds, so art, mechanics and timings can differ.

## Try one edit

Disable the bouquet hazard and keep the camera and subject fixed. Compare the exposure result and film remaining with the original attempt.

After playing once with the defaults, stop the server with Ctrl+C. Save the following in [`world/settings.json`](world/settings.json) and run `npm start` again from `world/`. Open the new URL.

~~~json
{"seed":1231,"locale":"en","config":{"dangerousBouquet":false}}
~~~

Keep the seed fixed. Set `config` back to `{}` to use the [defaults and allowed values](world/game-worlds/mystery/world.json). Check the active settings in the browser console with `study.sample().config`.

## Follow the action in code

- [`silver.ts`](world/game-worlds/mystery/silver.ts) Locate the standing mirror and follow the reflected scene through the frame.
- [`optics.ts`](world/game-worlds/mystery/optics.ts) Compare view and develop. Mark which projected subject survives the finder bounds when a flower enters the photograph.
- [`case.ts`](world/game-worlds/mystery/case.ts) Check proof and verdict after a repeat. Frames spent and distinct clues can diverge.

The [player](world/player.mjs) connects the game to the renderer and the study tools. For a static copy, run `npm run build` from `world/`. The [builder](world/build.mjs) prints file hashes and writes `out/<sha256>/`. Serve that folder over HTTP with its assets and notices intact.

## Check the published calculation

From the repository root, with Node alone, run

~~~sh
node world/study/recount.mjs
~~~

The [walkthrough](world/study/README.md) explains the observations, the calculation and how to compare a run of your own.

[MIT license](LICENSE) · [Third-party notices](world/THIRD_PARTY_NOTICES.txt)

## Standalone starter

**Room 00** has its own controls and build. Run the starter commands below from the repository root. Its `game.json` and `out/` are separate from the 3D world in `world/`.

Your sister Mira vanished during her wedding. You have twenty camera cuts to get her out of the hotel.

### Play locally

Run the following command with Node 24. Open out/index.html in a browser.

~~~sh
node assemble.mjs --verify
~~~

Tap a camera or press 1 or 2. Enter advances. I inspects, Z zooms from cut 11, P pauses and M mutes.

This standalone edition draws its own demo art in art.mjs. The artwork differs from the Genflick edition.
It includes the local game and its rules. Hosted room services require a compatible host.

### Edit the game

For a first change, open game.json and set reflectionsOnly in config to true.
Run node assemble.mjs and reopen out/index.html to try the change.
The game logic lives in src/kits/mystery/game.js.

### Source

Genflick Game Studio game mystery 1.0.0.
The player runs the ordered scripts in an isolated browser frame. The build uses local files only.
The verification command checks the pinned inputs and script syntax before writing the playable.

Shared mechanics used by this game
- Tideglass 1.0.0 in src/kits/camera/

Code license MIT. See LICENSE.
