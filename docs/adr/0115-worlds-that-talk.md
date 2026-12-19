# 0115. The kids' worlds say what to do, and the Dino World works without reading

Date: 20/12/2026. Status: accepted. Builds on ADR 0111 and ADR 0114.

## Context

Kyle (19/12/2026): the Dino and Spider World is for a child who can't read yet, so it has to make sense without
words, and every child's world should say its challenges out loud, always in that one.

## Decision

Every world (Lolly Land, Brick World, Music World, Dino and Spider World) says each place out loud as you walk up
to it (its name and what it is), and says what to do there as you go in: which buttons, and what the challenge is.
On the world kit a place's `talk` holds those words (or a function of the place's state, so a finished game says
how to play again); Lolly Land keeps its own `TALK`. The voice is the TV's own speech, as before, and is quiet with
game sounds off, except in a world marked `young`.

A world marked `young` (only the Dino and Spider World for now) is for a child who can't read yet:

- the voice is always on, even with game sounds switched off, because the words on screen mean nothing to its player;
- the help at the bottom is pictures of the remote's buttons (the arrows, the round OK button, Back) each beside a
  picture of what it does (a shovel, a jump, the spider, an egg, a little map for Back), not words, and spoken
  help says "the middle button" rather than OK;
- after 9 seconds with nothing pressed it says what to do again, then after another 14 and 14, and stops;
- counts are pictures: bones found and still to find, a track the dino runs along to a flag, little webs, little
  dino heads;
- in the Fossil Dig, five empty digs in a row make the nearest bone still in the ground sparkle; in the Web Weaver
  a dotted line runs from the spider to the glowing dot.

## Consequences

Older children's worlds still show the word help, now with the challenge spoken too. A world becomes `young` with
one flag; the kit draws the button pictures (`D.keys`). `tests/worlds.test.js` checks every place has spoken help
in five languages, and that the Dino World speaks on arrival, on going in, and again when nothing is pressed.
