# 0104. Wild Light show looks to shout, roar and sing into

Date: 12/12/2026. Status: accepted.

## Context

After the gobeyond.nz looks (ADR 0103), Kyle asked to "think wild. Think speaking a voice into it... Think 7 year old
boy and their dreams", and to keep them all a colour show.

## Decision

Seven more looks in the Light show (`web/lights.js`), after Koru and before the Christmas tree, 26 in all. They answer
any sound, and are made for a voice in the room (a USB microphone or webcam, *Listen to the room*):

- **Dragon's breath**: the louder you roar, the wider its jaw and the bigger the fire; really loud is rainbow fire.
- **Volcano**: rumbles and glows with the lows, blows its top on each beat.
- **T-rex stomp**: walks to the music, stomps on the beat (the screen shakes), roars back when you shout.
- **Thunderstorm**: rainbow lightning on each beat, clouds lit in colours, rain as heavy as it is loud.
- **Voice rocket**: sing high and it climbs, sing low and it dives (the pitch from Piano notes, ADR 0071), with a
  rainbow trail; the louder, the faster it flies past the planets.
- **Talking robot**: its mouth is your voice, its eyes grow with the noise, its ears spin.
- **Deep sea**: jellyfish pulse and swim up with their part of the music, bubbles rise, a shark cruises past.

They are colourful (a rainbow from Beyond's colours and the website's), plain 2D canvas like the others, and lie still
in silence (`tests/lights.test.js`). Sparks, fire and bubbles are only born from sound, so a quiet room soon empties.
No new permission, setting or network call.

## Consequences

The voice looks need a microphone that hears the room. The remote's microphone can't (ADR 0050); the Light show
already says so plainly and offers Keep the beat instead.
