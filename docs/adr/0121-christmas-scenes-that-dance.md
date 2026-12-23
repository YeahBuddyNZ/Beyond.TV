# 0121. Christmas scenes that dance, and carols on the piano

Date: 23/12/2026. Status: accepted. Adds to 0089 (Beyond™ Christmas), 0083 (Christmas touches) and the Light show; nothing in them changes.

## Context

Kyle, 23/12/2026, with a photo of the fireside scene on his Sony: "Can you add a light show and move these scenes with
the mic sound." Then: "Can you also play Xmas music. With piano as the sound." Every Beyond™ TV feature has to start
from the TV with the remote (Kyle, 23/10/2026).

## Decision

- **The four Christmas scenes become Light show looks** (`web/lights.js`): *Christmas by the fire*, *Christmas at the
  beach*, *A snowy Christmas night* and *Kiwi Christmas in the bush*. They move with the sound like every other look:
  the flames throb, the stockings and the snowman sway, presents hop on the beat, gulls flap, jandals tap, the sleigh
  flies, the waves wash, the lights pulse with the music and embers or snow come with each beat. In silence nothing
  moves (the Light show's rule).
- **Cut from the same drawings**: `tools/xmas_art.js` marks each moving part in the SVG and writes a stage picture
  without them, each part as a PNG and where it sits (`web/xmasscenes.js`), next to the Christmas art on GitHub Pages
  (`docs/art/christmas/`). The full pictures for Art mode stay as they were.
- **Only at Christmas**: the four looks show from 1 to 26 December while Christmas touches are on (`Festive.on`);
  the rest of the year the Light show has its usual 34.
- **From the Christmas screen**: a *Dancing scenes* card, and OK on any scene, open the Light show on that scene.
- **Piano carols** (`web/carols.js`), a sound of their own in the Light show, first on its list in December: five old
  carols long out of copyright (Jingle Bells, Silent Night, We Wish You a Merry Christmas, Deck the Halls, Joy to the
  World), the tune and a simple left hand played on the TV by a small piano made in Web Audio. Nothing is downloaded,
  recorded or sent; OK skips to the next carol. The microphone, the TV's sound and Keep the beat work as before.

## Consequences

Every scene picture is about 2 MB more on GitHub Pages; the TV fetches only the scene it shows. The piano is a simple
synth, not a sampled piano. A new moving part is a `part()` in `tools/xmas_art.js` and a rerun of the tool;
`tests/lights.test.js` checks the looks, their parts, the season and the carols' bars. Not yet tried on a real TV.
