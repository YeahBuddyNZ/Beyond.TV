# 0089. Beyond™ Christmas: NZ Christmas scenes, Santa watch and an advent calendar

- Status: Accepted
- Date: 02/12/2026
- Decided by: Kyle ("Can we make the xmas backgrounds better. Maybe some NZ beach scenes. Then santa watch, and fun
  things, think Beyond Xmas", 02/12/2026)
- Builds on: [0083](0083-christmas-on-the-tv.md)

## Context

ADR 0083 gave the TV Christmas touches (sleeps till Christmas, fairy lights, Christmas notes, a tree in the Light
show). Kyle wanted more: better Christmas backgrounds, with New Zealand beach scenes, a Santa tracker the kids can
watch, and more fun. He sent stock pictures as ideas only; we never use them. Our rules still apply: everything starts
from the TV with the remote, no phone needed, no tech words, Mum is celebrated, and it all turns off with Christmas
touches.

## Decision

From 1 to 26 December, while Christmas touches are on, the home screen gets a **Christmas** button (the corner
buttons on LG and Samsung, the light buttons on Google TV). It opens **Beyond™ Christmas**, one screen with three
cards. It is a web screen (`web/xmas.js`), so Google TV opens it in `TableActivity` (`xmas`) and LG and Samsung in
the app itself: one copy, no twin to keep in step.

- **Christmas scenes.** Four pictures we drew in code (`tools/xmas_art.js`, 2560 x 1440): *Christmas at the beach*
  (pōhutukawa, a sandcastle in a Santa hat, a chilly bin and jandals), *By the fire* (fireplace, stockings, tree and
  presents), *A snowy night* (moon, Santa's sleigh, a cabin and a snowman) and *Kiwi in the bush* (a kiwi in a Santa
  hat under a ponga lit with fairy lights and glow-worms). Picking one shows it full screen with its own lights
  twinkling and something moving (sea glitter, firelight, falling snow, glow-worms), so it can stay on as the room's
  Christmas picture. The pick is kept on the TV. The same four replace the old Christmas pictures in Art mode
  (`docs/art/seasons.json`), so they reach every TV with no update.
- **Santa watch.** A world map (dots, drawn from Natural Earth by `tools/santa_map.js`) with day and night, and Santa's
  route over 56 places, each at its own local midnight on Christmas morning, New Zealand first (Gisborne). Before
  Christmas Eve it says how long until take-off and what the elves are doing; on the night it shows the sleigh moving,
  the next stop, presents delivered and how long until he reaches your house (your local midnight), with a gentle
  "he only comes when everyone is asleep". It is worked out on the TV from the clock: nothing is fetched, nothing sent.
  It is for fun and says so in its tone; we never claim it is real tracking.
- **Advent calendar.** 24 doors, one a day from 1 December (doors you missed stay open to catch up, never ahead).
  Each has a Christmas fact, a riddle, something to do together or a kind thing to do, some for Mum by name
  ("make {Mum} a cuppa"), and some with a button to the fairy lights, the scenes or Santa watch. Which doors are open
  is kept on the TV.
- All words in the five languages, no em dashes. `tests/xmas.test.js` checks the route, Santa's phases, the doors, the
  words and the scenes in two time zones.

## Consequences

Kids can check on Santa and open a door each day from the TV alone. The old Christmas art (pōhutukawa, pavlova and
others) is replaced; seasonal art still turns off with Art mode's own setting. Not yet seen on a real TV: whether
the scenes load quickly from GitHub Pages on a slow connection (each is about 200 to 450 KB) and how smooth the
twinkles are on older LG and Samsung TVs (about 30 frames a second on a canvas, cached glows, nothing per frame).

Ideas for later, each with its own ADR: Christmas songs in Karaoke, a Christmas round in Quiz night, and the Santa
watch on the phone in Beyond™ Family.
