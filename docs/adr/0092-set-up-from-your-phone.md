# 0092. Set up from your phone

Date: 03/12/2026. Status: accepted.

## Context

Kyle shared a post about Couch TV, where you design your TV's home screen on your phone or computer, press *Send to
my TV* and type a code on the TV, and said "we need to make beyond tv as easy as this!" (03/12/2026). On Beyond™ TV
the same changes (which apps are on the home screen and in what order, light or dark, the screensaver, the town, the
weather and te reo switches) are spread across Home Settings and the App Dock, one remote press at a time. Moving
apps around with arrows on a TV is the slowest of them.

## Decision

- **Beyond™ TV Settings › Set up from your phone** (the third row, after Screensaver) opens a screen with a QR code,
  like Family photos (ADR 0061). The phone opens a page served by the TV itself (`app/assets/design.html`) with a
  little picture of the home screen that changes as you go.
- **What the phone can change:** the apps on the home screen (tick up to eight, arrows to move them; Live TV always
  stays first, ADR 0090), the look (day and night, always light, always dark), the screensaver (pick for me, art, film
  photos, family photos), the town (the same NZ towns as Getting started, ADR 0078), and four switches: weather, te reo
  word of the day, Christmas touches and the remote's clicks.
- **Nothing changes until *Send to my TV*.** Then the TV saves it all at once, says "Done! Your home screen has
  changed." and goes to the home screen two and a half seconds later so you see it straight away.
- **No code to type:** the code is in the QR, so scanning is enough. The address and the four numbers are on the
  screen too, for a phone that can't scan.
- **Only what the TV offered:** `PhoneDesign.read` keeps a theme, screensaver, town or app only if it is one the TV
  listed, at most eight apps, each once. Anything else is dropped; a form with nothing usable is refused.
- **Safety, as Family photos:** the same door (`PhotoDrop`, `GET` and `POST /design`, only when the screen offers a
  design), only while the screen is open and for 20 minutes at most, only phones on the home network, only with the
  code, a form of at most 16 KB, closed after 20 wrong codes. Nothing goes to the internet or to us.
- **Android only for now**, like Family photos: LG and Samsung web apps can't listen for a phone. They can get the same
  page later through Beyond Family.
- Kids' profiles keep their own apps (`People.kidApp`); this sets the grown-ups' home screen, and Settings already
  sits behind the grown-up PIN.
- `PhoneDesign` is plain Java, tested by `tests/PhoneDesignTest.java` in CI with the door itself.

## Consequences

Setting up a TV the way you like it is a scan and a few taps on a phone, which most people find easier than the remote.
The remote still does everything it did: Home Settings and the App Dock are unchanged. The main Settings list has
nine rows, each a little shorter, so it ends where it did.
