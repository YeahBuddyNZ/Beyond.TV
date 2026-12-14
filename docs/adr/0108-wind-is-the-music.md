# 0108. Wind turbines in 3D, where the wind is the music

Date: 14/12/2026. Status: accepted.

## Context

Kyle sent a photo of the Wind turbines look (ADR 0105) on his Sony and asked: "Can we make this more 3d and wind factor
to the music. Like wind is the music and sound. Like sound waves." The first version was flat: three turbines side by
side on two hills, turning with how loud the music was.

## Decision

The Wind turbines look in `web/lights.js` is redrawn, same place in the list, same id (`turbine`), so favourites keep it:

- **Depth.** A night sky with a moon, then four hills from far to near, each a little darker, with mist between them so
  far things fade. Eight turbines stand on them, small and faded at the back, one big one at the front. The music
  sways the view gently, and near hills slide further than far ones, so it reads as 3D. Still in silence.
- **Shaded turbines.** Round towers lit on the moon's side, the nacelle as a box with a lit top, the rotor turned
  towards us, each blade with a lit and a shaded half that changes as it turns, coloured tips, a shadow on the hill.
  Spinning fast, the rotor blurs into a disc of light.
- **The wind is the music.** Five ribbons of wind blow across the scene, each one part of the sound: the low notes
  sweep along near the ground (in Beyond purple), the high notes up in the sky. Each ribbon's waves are its part of the
  song travelling left to right, as fast as the music is loud, with the sound's own wave drawn into it, and bits of air
  riding along. A beat is a gust: a swell rolls across from the left and pushes each turbine round as it passes.
- The battery and the town stay: the music charges the battery, the houses light up (now drawn with sides and roofs).

Plain 2D canvas, no new canvas features (so LG, Samsung and older Google TVs draw it), the light mode drops the glow,
the rotor blur and half the stars. Still in silence (`tests/lights.test.js`). Nothing new to allow, no setting, no
network call.

## Consequences

It draws more than before (eight turbines, five ribbons). If a TV can't keep up, the Light show's own check drops to the
light mode by itself, as with every look.
