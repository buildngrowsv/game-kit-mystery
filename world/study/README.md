# Room 00 · Development study

Can the same apparent subject produce a clue, a spoiled exposure and a repeat?

[Read the Genflick study](https://genflick.com/blog/research/room-00-mirror-photography-game) · [Run the 3D world](../../README.md#play-the-3d-world) · [Source tour](../../README.md#follow-the-action-in-code)

## Recount the published sample

**Room 00 · fifth portrait build**

For three photographs of the same reflected mark, measure x and y from the centre in units of half the square. Test the crop, the bouquet hazard and duplicates among the two preceding exposures. Each press spends one of 20 frames.

From the repository root run

~~~sh
node world/study/recount.mjs
~~~

The [recount](recount.mjs) applies [the calculation](measure.mjs) to `observations` in [sample.json](sample.json). It checks every result against `expected` before printing `reference`. This works offline with Node alone. It verifies the arithmetic on the recorded values without launching the game.

**Reading the result** · Read the outcomes in order. The three exposures give burn, accepted, repeat. The roll has 17 frames left.

The sample starts after projection, with one candidate per photograph. It does not test reflection rays, competing subjects, expired exposures or saving. A burned frame spends film without crediting the mark.

## Run your own comparison

Use the [local player](../player.mjs). It uses replacement artwork and silent cues. Gameplay rules and pacing can also vary by revision. Treat this run as a new observation.

Append `?fresh=1&seed=1231&locale=en&quality=balanced` to the local URL. Reload it for each fresh attempt. This skips reading and writing progress. For a save check, omit `fresh=1` and reload the same browser history entry after a checkpoint. Keep the viewport and [settings](../settings.json) fixed unless a step calls for a change.

Walk with W A S D and aim by dragging or using the arrows. Press E for the shutter, Z for zoom and R for the replay.

### Set up the scene

1. Use a fresh roll, centred standing mirror, timer off, dangerous bouquet, two-exposure memory and 2× zoom setting. Try seed 1231 and a portrait viewport of 390 by 844. Keep the opening camera still.

### Establish a baseline

1. At the entrance, press E before the trolley moves. Keep the roses and tray in the square. Record which warning and thumbnail appear.
2. Press Z once to narrow the view. Without moving, press E again and make a third exposure immediately afterwards. Inspect all three results in order.

### Change the action

1. Repeat with a fresh roll after disabling only the bouquet hazard. Which shot becomes the first accepted mark? Check the next two frames for a repeat.
2. Restore the original rules. Step sideways until the reflected mark remains in the square but shifts away from its centre. Compare a frame containing the flowers with one where they just clear the crop.

### What to watch

- Check the square inside the finder for flowers in both direct and reflected views. Look for a burn, a repeat or a new clue. A flower outside that square can be visible on the wider screen.
- A spoiled exposure can spend film. Only a successful mark can cause a repeat when that mark next appears. Read the evidence list after each exposure.

### What to measure

- For each frame write down zoom, subject, visible flowers, prior successful marks and result. If testing responsiveness, time the gap from shutter input to the first visible print separately for the first and subsequent shots.

### Limits of the comparison

- The opening camera move uses its own reel. Its photographs do not solve the case. A moving subject or another clue closer to the centre can change the selected mark.

### Inspect the game

Once the game is running, type `study.snapshot()` in the browser console. Read `lens.magnification` at the shutter. Compare the newest entry in `film` with `evidence` and `remaining` after each exposure.

~~~js
console.log(study.sample())
console.log(study.stats())
console.table(study.stats().audio.recent)
console.table(await study.record(5))
~~~

- `study.sample()` combines settings, current game state, renderer statistics and recent game events. Read `study.stats()` alone for the camera, frame count, quality and dropped ticks.
- The [silent cue monitor](../src/lib/game-studio/worlds/audio/index.ts) retains the last 32 cue calls. Match each `key` and `timeMs` to the action. You can map a key in `cue()` to your own licensed sound, respecting pause and stop requests.
- Start `study.record(5)` and return focus to the game. It samples distinct active frames for five seconds at a target of ten samples per second. Gaps can hide events. For exact tick measurements, log the relevant update in the linked game source and restart the server.
- Use `study.pause(true)` to hold the picture and `study.pause(false)` to release it. Pausing resets input, so keep pauses out of timed runs.

### Compare with your own data

Copy [sample.json](sample.json) to `my-data.json` in the repository root. Replace only `observations`, preserving its structure, units and order. The console probes supply context. Transcribe the required fields and measure any missing ones before running

~~~sh
node world/study/recount.mjs my-data.json
~~~

Read `comparison` beside `reference`. Keep a separate note of the build hash printed at startup, settings, browser, viewport and input times. The revision in the report identifies the published sample.
