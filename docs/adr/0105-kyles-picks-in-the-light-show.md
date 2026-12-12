# 0105. Kyle's picks in the Light show

Date: 12/12/2026. Status: accepted.

## Context

Kyle liked the wild looks (ADR 0104) and asked for more: "a wind turbine that creates energy. A fire. A party of
people. Shark white eating fish. Xmas ones. Snowflakes."

## Decision

Seven more looks in the Light show (`web/lights.js`), after Deep sea and before the Christmas tree, 33 in all:

- **Wind turbines**: three turbines with rainbow blades turn with the music; sparks of energy race along the power line
  to a row of houses, and a battery fills as you play. It slowly empties when the music stops, then lies still.
- **Campfire**: seven flames, one per pitch, sparks on the beat, and a marshmallow that browns a little with every song,
  then pops into rainbow sparks and starts again.
- **Party people**: a crowd that bounces to its own part of the song, arms up on the loud bits, a disco ball and
  confetti on the beat.
- **Great white**: a shark that chases a shoal of rainbow fish; its jaw opens with the music, it lunges on the beat
  and snaps up a fish when one is in reach.
- **Santa's sleigh**: Santa and the reindeer fly over a snowy town with the music, Rudolph's nose glows with the bass,
  and the beat drops a present.
- **Snowflakes**: big six-armed snowflakes, each a pitch, growing, turning and going rainbow with their part.
- **Present pop**: seven presents whose lids jump with their part of the song; the beat pops one open in confetti.

The Christmas ones show all year, like the Christmas tree. Same rules as before: plain 2D canvas, colourful, still in
silence (`tests/lights.test.js`), nothing new to allow, no setting, no network call.

## Consequences

33 looks makes the row under ▼ longer; favourites (▲) keep the ones a person likes first.
