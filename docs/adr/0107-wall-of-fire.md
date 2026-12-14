# 0107. Wall of fire replaces the Campfire

Date: 14/12/2026. Status: accepted.

## Context

Kyle saw the Campfire look (ADR 0105) on his TV and said that wasn't what he meant by fire: "I pictured like the
whole screen is covered in almost like little fire, like a single line, and then you could wave colour through it.
And so they would like kind of throb in time to the music, as opposed to being an actual fireplace, more like a wavy,
like a whole page textural thing."

## Decision

The Campfire becomes **Wall of fire** (`web/lights.js`, still id `fire`, so anyone who hearted the Campfire keeps it
as a favourite):

- The whole screen is rows of thin flame lines (76 across and 12 down, 40 by 8 in the light mode), each one a soft
  S-shaped line that leans and licks side to side. Each flame follows a pitch of the song, so the wall throbs with it.
- The rows rise and fall in a slow wave along their length, so the whole thing reads as one wavy texture rather than
  a fire in a place.
- Colour: Beyond's rainbow (ADR 0104) rolls through the wall from side to side as the music plays, and on every beat a
  band of one colour sweeps across, lifting the flames it passes. With a webcam on, a wave of the hand (ADR 0050)
  sends rings of a new colour out from where the hand moved. Nothing new to press or set: it stays remote-first.
- The logs, stones and marshmallow are gone.
- Each colour is drawn as one path (seven strokes, plus a glow and a pale core outside the light mode), so a full wall
  stays cheap on older TVs.
- In silence every flame lies low and still (`tests/lights.test.js`).

## Consequences

Still 34 looks. The Campfire's marshmallow is gone; if a family misses it, it can come back as its own look. Not yet
seen on a real TV: drawn in a browser with a made-up song for the screenshots.
