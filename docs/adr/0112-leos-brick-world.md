# 0112. Leo's Brick World

Date: 19/12/2026. Status: accepted. Built on ADR 0111.

## Context

Kyle asked for "a Lego land" for Leo (19/12/2026). LEGO is a trade mark, so the game and everything public call it a
brick world; the bricks are plain coloured bricks with studs, drawn by us.

## Decision

`web/bricks.js`, on the world kit (ADR 0111), under Games › Let's play as "Leo's Brick World" (the TV uses the kids'
names, as with London's Candy Land; public pages say Brick World). The coins are studs. Six places:

- **Build Bench**: a 12 by 8 board. The arrows move a hand, OK puts a brick down or takes it away, down to the
  colours to swap, and All done keeps the build (three bricks or more; the last eight are kept).
- **Follow the Plans**: seven models (house, rocket, car, castle, robot, dino, boat) built brick by brick. ◀ ▶ slides
  the brick, OK drops it, and one that lands a little off pops into place for you with a kind word. Never wrong.
- **Brick Racer**: 40 seconds in three lanes, ▲ ▼ to change. Studs, gold studs and ramps; walls only slow you down.
- **Brick Town**: every model you have finished stands here, with your builds on a wall and your friends strolling.
  A visit there gives two studs once a day.
- **Visit** and the **Rainbow Gate**, from the kit.

Eight friends come as the jar fills (a robot, a puppy, an astronaut, a parrot, a knight, a pirate, a dragon, a
wizard). Points go to whoever is playing on the family scoreboard (`Scores.solo('bricks')`), like Candy Land.

## Consequences

- Android plays it in TableActivity's WebView (start "bricks"); LG and Samsung from `web/`.
- No failing and no game over anywhere, the same as Candy Land.
