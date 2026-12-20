# 0117. The volcano, levels, a mailbox that stands out, and your own character in another world

Date: 21/12/2026. Status: accepted. Builds on ADR 0111, ADR 0114 and ADR 0115.

## Context

Kyle (20/12/2026): make the mailbox easier to see; the Dino World's player wants to go to the volcano and to have
more levels and games once the others are done; and when you go through the Rainbow Gate into someone else's world
you should stay as your own character.

## Decision

- **The mailbox** on every world's map (the kit's Visit place, and Lolly Land's own) is drawn bigger, on a soft glow.
  When notes are waiting, an envelope bounces above it with a red badge counting them, and sparkles go round it.
- **Locked places.** A kit place can have `locked(w)` and `lockedTalk`. A locked place still shows on the map and can
  be walked to; arriving says why it is locked and what wakes it, and OK says it again instead of going in.
- **The volcano** is a fifth place in the Dino and Spider World, locked until each of the other four games has been
  finished once (a dinosaur woken in the Fossil Dig, a Dino Dash run, a web spun, an egg hatched). Asleep, it shows a
  padlock and the four games as pictures, bright once played. The first time it can wake it says so out loud and
  starts to erupt on the map. Inside is **Volcano Catch**: 40 seconds of the volcano throwing gems into one of five
  lanes, the landing spot glowing; left and right move a dino carrying a basket a lane at a time. A caught gem is a
  gem; a dropped one just bounces away. About one throw in twelve is a golden egg, which hatches a baby dino into
  the Nest. Nothing to read: it is spoken, and its help is button pictures, as ADR 0115.
- **Levels.** Each Dino World game has a level from how many times it has been finished: 1, going up one every two
  goes, to 5 (`level(n)` in `dinos.js`), shown as five stars top right. A new level is said out loud. Higher levels
  are a little quicker (Dino Dash runs 10% faster a level with logs and gems closer together; Volcano Catch throws
  faster), the dig hides more gems, and the Web Weaver has three bigger webs. A web now counts when it is finished,
  not when you leave it. Nothing gets harder enough to lose: there is still no losing.
- **Your own character in another world.** Going through the Rainbow Gate passes who you came as
  (`WorldKit.travel(to, after, as)` and `open(start, after, as)`). In a world that isn't your own, the map draws you
  as your own world's character with your own look from your save there (`WorldKit.character`), and going on
  through another gate keeps it. Lolly Land does the same. Coming into your own world, you are yourself.
- Saves gain `volcanos` and `volcanoSeen` (btv.dinos.<id>); older saves start at 0.

## Consequences

The younger player has something to work towards in their own world and something new once they have done it all,
without needing to read. Levels change the pace only a little, so a hard day never becomes a lost game. Any world
can lock a place later with the same two fields. A visitor's look is read from their own save, so it is never
copied into the world they visit.
