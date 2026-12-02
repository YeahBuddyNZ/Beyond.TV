# 0093. Design your TV before you have it

Date: 03/12/2026. Status: accepted.

## Context

After Set up from your phone (ADR 0092) Kyle said the easy design flow is for people who haven't got Beyond™ TV yet
(03/12/2026). They should be able to pick their apps and look on gobeyond.nz first, and the new TV should come up that
way, with nothing typed on the remote.

## Decision

- **gobeyond.nz/tv/design** is the same editor as the TV's phone page, on any phone or computer: tick and order the
  apps (Netflix, YouTube, Prime Video, Disney+, Apple TV, Paramount+, Spotify, TVNZ+, ThreeNow, Neon, Sky Go, Sky Sport
  Now, Freeview, Plex), the look, the screensaver, the town and the four switches. It is kept in that browser only
  (local storage). No account and nothing sent to us.
- **Getting started (ADR 0078) asks first:** the welcome card gains *Use my phone*. It opens Set up from your phone in
  setup mode, where the QR goes to `gobeyond.nz/tv/design?to=<the TV's own address and code>`.
- **The hand-off:** on gobeyond.nz, *Send to my TV* only shows when `to` is a private address on the home network with
  a port and a four digit code. It opens the TV's own page with the design after the `#`, so the design goes from the
  phone straight to the TV over the home Wi-Fi and never through a server (a `#` is never sent to one). The TV's page
  reads it, clears it from the address, matches each app to one on the TV (`PhoneDesign.KEYS`, by package or name) and
  sends it as if the person had tapped Send. Apps the TV doesn't have yet are listed with a pointer to the Play Store.
- **The checks don't change:** the TV still takes only what `PhoneDesign.read` allows, only with the code, only while
  the screen is open.
- Once a design arrives, Getting started skips the questions it answered (town, te reo, Christmas, sounds) and goes on
  to who's watching and Drop Sky.
- **Android only**, like ADR 0092. LG and Samsung can follow through Beyond Family.

## Consequences

Someone thinking about Beyond™ TV can try it on the website before it is installed, and their first start is a scan and
one tap. The app keys must match on both sides: `PhoneDesign.KEYS` and `APPS` in the website's `lib/tv-design.ts`.
