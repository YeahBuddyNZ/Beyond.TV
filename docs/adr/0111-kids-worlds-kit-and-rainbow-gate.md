# 0111. The kids' worlds share one kit, and a Rainbow Gate joins them up

Date: 19/12/2026. Status: accepted. Adds to ADR 0110.

## Context

Kyle (19/12/2026) asked for a world each for the other kids, a brick world for Leo, a music world for Talia and a
dinosaur and spider world for Milo, "which all join up together". London's Candy Land (ADRs 0056 and 0110) already has a save for each
person, Visit and kind notes. Three more worlds built the same way by hand would be three copies of the same map,
jar, friends, notes and save code to keep in step.

## Decision

- **One kit, `web/worldkit.js`.** A world is a description (its places, friends, colours, notes, stickers and how it
  draws), and `WorldKit.make` turns it into a game with `open()`: the map walked with the arrows, OK to go in, Back to
  the map and then to Games, the jar that fills with the world's coins and brings a new friend at set totals, kind
  words read out, and a save for each person (`btv.<world>.<person id>`), cleaned on load so a broken save never stops
  it opening. Coins only ever go up. Nothing is sent: it all stays on the TV.
- **Every world has Visit and a mailbox**, as Candy Land does: pick someone in the house who has played that world,
  look round their world, and leave one of ten kind notes from a list with a sticker. No typing, so nothing unkind can
  be written. Their mailbox opens first next time and reads the notes out.
- **The Rainbow Gate joins the worlds up.** It is a place on every world's map, Candy Land's included. It lists all
  the worlds with whose they are, and says when one is new to you or has a note waiting for you there. OK walks you
  into that world (it opens on top, then the one you left closes), and Back from there goes back to Games, not to
  the world you came from.
- Each world gets its own ADR for what is in it: Leo's Brick World is ADR 0112.

## Consequences

- A new world is mostly drawing and its own games; the save, jar, notes and gate come free and behave the same.
- Candy Land keeps its own code (it came first) and only gains the gate; moving it onto the kit is possible later.
- `tests/worlds.test.js` walks every world to every place with random arrows, presses 1,500 random keys in each
  place, checks coins never go down, a broken save is cleaned, a note left is read, and the gate travels.
