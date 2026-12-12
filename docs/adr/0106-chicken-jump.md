# 0106. Chicken jump, a game in the Light show

Date: 12/12/2026. Status: accepted.

## Context

Kyle asked for "a chicken activated jumping game. Sound activated jumping."

## Decision

Chicken jump is a look in the Light show (`web/lights.js`), after Present pop, 34 in all. Being a look, it gets every
way the Light show hears sound for free: the room through a USB microphone or webcam, the TV's own sound, Beyond Music,
and Keep the beat (each tap of OK is a beat, so a TV with no microphone can still play).

- Any noise makes the chicken run across a farm; a sudden loud bit (a shout, a clap, a beat) makes it jump, higher the
  louder.
- Hay bales and fences come along; clearing one is a point, eggs up high are two, touching one is a bonk ("Bok!",
  feathers) and the score starts again. The best score this time shows on the right. Nothing is saved.
- Quiet, the chicken lands and waits, so it lies still in silence like every look (`tests/lights.test.js`).

Its tip goes in the Light show's How to play guide.

## Consequences

It is found in Games › Light show, with ◀ ▶ or the ▼ row; ▲ hearts it so it comes first for that person. A tile of its
own in Games (and Google TV's native Games screen) is a later step if Kyle wants it there.
