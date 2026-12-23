# 0122. A truer piano and twelve carols

Date: 24/12/2026. Status: accepted. Adds to 0121 (Christmas scenes that dance); nothing in it changes.

## Context

Kyle, 24/12/2026, after hearing the carols: "Can the piano sound more like piano and not like a 16 bit processor",
then "Can you add jingle bell rock and carol of the bells and a lot more with a change song".

## Decision

- **The piano is worked out like a real one** (`tone` in `web/carols.js`): two or three strings a hair apart in tune,
  overtones a little sharp as stiff steel strings give, the bright ones dying first, a quick first fade then a long
  ring, the knock of the felt hammer, and a small room of echo (a ConvolverNode, left out where the TV has none).
  Each note is worked out once on the TV, every three semitones, and played a little faster or slower for the notes
  between, as sampled pianos do; a few are made each tick so the picture never stalls. Soft notes are darker as well
  as quieter. Still nothing downloaded, recorded or sent.
- **Twelve carols**: Carol of the Bells (Leontovych's Shchedryk, 1916), Good King Wenceslas, Away in a Manger, Hark!
  The Herald Angels Sing, The First Noel, God Rest Ye Merry, Gentlemen and Angels We Have Heard on High join the five.
  The left hand plays minor chords too.
- **Changing song is plain**: each carol shows its name with "3 / 12" and "OK for the next one", and the help line
  for carols starts with *OK next carol*.
- **Not Jingle Bell Rock**: written in 1957 and still under copyright, so we can't put it on the TV. Every tune here is
  long out of copyright.

## Consequences

Working out the notes costs the TV about a third of a second of work in all, spread over the first seconds of a song
(more on slow TVs). The melodies are written by hand from the old tunes; a wrong note is a fix in `SONGS`.
`tests/lights.test.js` checks every carol's bars, chords, range and names. Not yet heard on a real TV.
