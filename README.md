# Room 00

Your sister Mira vanished during her wedding. You have twenty camera cuts to get her out of the hotel.

## Play locally

Run the following command with Node 24. Open out/index.html in a browser.

~~~sh
node assemble.mjs --verify
~~~

Tap a camera or press 1 or 2. Enter advances. I inspects, Z zooms from cut 11, P pauses and M mutes.

This standalone edition draws its own demo art in art.mjs. The artwork differs from the Genflick edition.
It includes the local game and its rules. Hosted room services require a compatible host.

## Edit the game

For a first change, open game.json and set reflectionsOnly in config to true.
Run node assemble.mjs and reopen out/index.html to try the change.
The game logic lives in src/kits/mystery/game.js.

## Source

Genflick Game Studio game mystery 1.0.0.
The player runs the ordered scripts in an isolated browser frame. The build uses local files only.
The verification command checks the pinned inputs and script syntax before writing the playable.

Shared mechanics used by this game
- Tideglass 1.0.0 in src/kits/camera/

Code license MIT. See LICENSE.
