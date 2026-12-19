# 0113. Talia's Music World

Date: 19/12/2026. Status: accepted. Built on ADR 0111.

## Context

Kyle asked for a music world for Talia (19/12/2026), joined up with the other kids' worlds.

## Decision

`web/tunes.js`, on the world kit (ADR 0111), under Games › Let's play as "Talia's Music World" (public pages say
Music World). The coins are gold notes. Six places:

- **Piano Pond**: eight lily pads are the keys, C to C. Free play (▲ ▼ swaps bells, flute and robot sounds), or an
  old favourite with the next pad glowing: Twinkle Twinkle Little Star, Mary Had a Little Lamb, Hot Cross Buns, Ode to
  Joy and Row, Row, Row Your Boat. All are traditional or long out of copyright; only the notes are used, no words.
  A wrong pad just plays its note.
- **Drum Hut**: 40 seconds of beats coming down three lanes, ◀ boom, OK clap, ▶ tss. A beat missed goes by.
- **Song Maker**: eight steps by five notes of a pentatonic scale, so any song sounds nice. It loops while you make
  it and is kept in the save.
- **Star Stage**: your song plays with lights while you sing to a crowd of your friends; OK strikes a pose, ◀ ▶ the
  outfit, ▲ ▼ the lights. Visit shows someone's stage and song.
- **Visit** and the **Rainbow Gate**, from the kit.

Eight friends come as the jar fills (a songbird, a drumming monkey, a piano kitten, a singing unicorn, an elephant,
a DJ owl, a rock star llama, a music fairy). Points go to whoever is playing (`Scores.solo('tunes')`).

## Consequences

- Sounds are made by the TV's own Web Audio (the same tones as Candy Land); nothing is downloaded or recorded, and
  no microphone is used.
- No failing and no game over anywhere.
