# 0083. Christmas on the TV: the sleeps till Christmas, fairy lights, Christmas notes and a tree in the Light show

- Status: Accepted
- Date: 01/12/2026
- Decided by: Kyle ("Can we make sure Beyond TV is full of XMas spirit now its 1st dec", 01/12/2026)

## Context

On 1 December Kyle asked for Beyond™ TV to be full of Christmas spirit. Art mode already had our own Christmas
pictures from 1 to 26 December (`docs/art/seasons.json`, PR #37), but only on the screensaver,
and only when Art mode is on Mixed. The home screen itself, Who's watching and the games did nothing different.
Our rules still apply: everything works from the TV with the remote, no tech words, Beyond's purple stays, Mum is
celebrated, and Christmas is not everybody's: it has to be easy to turn off.

## Decision

From **1 to 26 December on the TV's own clock**, every Beyond™ TV (Google TV, LG and Samsung) has Christmas touches,
on by itself. `web/festive.js` and `Festive.java` are twins and say the same things (tests/festive.test.js and
tests/FestiveTest.java check the same table).

- **The sleeps till Christmas** on the line under the greeting: "🎄 24 sleeps till Christmas" down to "One more sleep
  till Christmas!", "Merry Christmas!" on the day ("Meri Kirihimete! Merry Christmas" with te reo Māori on), and
  "Happy Boxing Day" on the 26th. All five languages.
- **Fairy lights** hung along the top of the home screen: 28 bulbs on a wire that dips between six hooks, in Beyond's
  four dot colours, each twinkling slowly on its own beat. Never a flash, so nothing strobes. On LG and Samsung only
  opacity moves (CSS); on Google TV they are drawn with the sky a few times a second, worked out once and with no
  allocations per frame, so the home screen keeps its 60 frames.
- **Christmas notes on Who's watching**: about a third of the warm notes are Christmas ones ("You're right at the top
  of the nice list", "Merry Christmas to the queen of the house" for Mum, "Feet up with a mince pie" for the grown-ups).
  Every kid draws from the same lines, as before. `WarmNotes.next` and `Warm.next` take a festive flag; out of
  season nothing changes, the same dice still say the same notes.
- **Christmas tree in the Light show**: a twelfth look, a tree of fairy lights where each row is a pitch (the lows at
  the roots) and the star glows with the beat. Dim and still in silence like every look. It stays all year, since a
  tree of lights is fine in July too.
- **Home Settings > Christmas touches** (on by default) turns all of the above off. The seasonal art in Art mode keeps
  its own dates and setting.

## Consequences

The home screen changes by itself on 1 December and goes back on 27 December, with no update needed. Families who
don't celebrate Christmas turn it off once. Not yet seen on a real TV: how the fairy lights look over a film photo
backdrop (they sit on top of the sky, under the greeting) and whether the 🎄 draws on every older TV's font.

Later, each with its own ADR: other seasons the same way (Matariki, Diwali, Easter), Christmas songs in Karaoke and a
Christmas round in Quiz night.
