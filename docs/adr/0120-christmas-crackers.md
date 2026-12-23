# 0120. Christmas crackers on the Beyond™ Christmas screen

Date: 23/12/2026. Status: accepted. Adds to 0089 (Beyond™ Christmas); nothing in it changes.

## Context

Kyle, 23/12/2026: "Also add a Xmas cracker mode with terrible Xmas jokes." A Christmas cracker is a Kiwi Christmas
table must: two people pull, it bangs, and out fall a paper crown, a little toy and a joke so bad the table groans.
Every Beyond™ TV feature has to start from the TV with the remote (Kyle, 23/10/2026).

## Decision

- **A fourth card on the Christmas screen**, *Christmas crackers* (`web/cracker.js`, opened from `web/xmas.js`), so it
  shows from 1 to 26 December while Christmas touches are on, on Google TV (TableActivity, start "xmas"), LG and
  Samsung alike. The cards are narrower so four fit.
- **Pulling is three presses of OK**: each tug stretches and shakes the cracker, the third one bangs (a sound made on
  the TV in `web/sfx.js`, quiet with Home Settings › Sounds off) with confetti, then a paper crown in one of six
  colours, one of twelve toys and a joke.
- **The punchline waits**: about three and a half seconds, or until someone presses *Tell me!*, then a ba-dum-tss.
  Where the TV can speak (speechSynthesis, most browsers and some TVs; not Google TV's WebView) it reads the joke and
  then the punchline in the TV's language. Quiet with Sounds off.
- **Our own jokes**: 24 written for Beyond™ TV, kind to kids and a bit Kiwi (jandals, pavlova, pōhutukawa, road cones),
  in all five languages. Never copied from a joke book or another app.
- **No repeats until the box is empty**: the jokes already pulled are kept on this TV (localStorage `btv.cracker`),
  then the box fills again, never starting with the joke just told. Nothing is sent anywhere.

## Consequences

Puns don't all survive translation; the other four languages get the nearest groaner. More jokes are a line each in
`JOKES` (`tests/cracker.test.js` checks five languages, no repeats and no em dashes). Not yet tried on a real TV.
