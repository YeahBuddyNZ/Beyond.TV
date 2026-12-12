# 0103. gobeyond.nz's own pictures as Light show looks

Date: 12/12/2026. Status: accepted.

## Context

Kyle asked to bring the Beyond core visuals to Beyond TV, "and a bunch more amazing visuals", and then added "so they
go to the music". There is no product called Beyond Core: the nearest match is the picture on gobeyond.nz/progress,
where Beyond's repos orbit a faceted violet core, and the rest of the website's look around it (the hero's
constellation of linked points over a perspective grid floor, and the hex and circuit board with ice pulses running
down its traces). The Light show (ADR 0041, 0044, 0070) is where Beyond TV already draws music as light.

## Decision

Seven new looks in the Light show (`web/lights.js`), after Galaxy and before the Christmas tree, so 19 in all:

- **Beyond core**: the faceted violet core from gobeyond.nz/progress with twelve planets in the website's colours and
  a ring of 69 ice dots. The system turns with the music, each planet glows with its own pitch, the core swells with
  the lows and sends out a ring of ice on each beat.
- **Constellations**: the website hero's points of light that link up when close, drifting with the music over a grid
  floor that runs towards you as fast as the music is loud.
- **Circuit board**: bundles of traces in from the right with hexagons along them; pulses of ice run down every third
  trace with the music and the hexagons light with their pitch.
- **Southern lights**: three curtains of aurora over hills, each column as tall as its pitch.
- **Warp speed**: stars fly at you as fast as the music is loud.
- **Hologram globe**: a sphere of ice dots, each latitude breathing out with its pitch, a scan line climbing it.
- **Koru**: four fern fronds in Beyond's four colours that unfurl as their part of the music swells.

Like every look they move only to sound and lie still in silence (`tests/lights.test.js` draws every look, full and
light, with music and in silence). Everything is laid out from fixed seeds, so every TV draws the same picture. No new
setting, permission or network call: they are more looks in the same picker, changed with ◀ ▶, hearted with ▲.

## Consequences

The picker gets longer; favourites (▲) and the all-looks row (▼) keep it quick to reach the one you want. The new
looks are plain 2D canvas like the others (no WebGL), so LG, Samsung and older Google TVs draw them, and the light mode
draws fewer of everything on slow TVs.
