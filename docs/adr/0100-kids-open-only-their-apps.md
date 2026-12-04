# 0100. A kid opens only their own apps, by voice too

Date: 04/12/2026. Status: accepted. Replaces the "Apps" point of ADR 0095.

## Context

Kyle (04/12/2026), on the Kids profile on his Sony: "Open YouTube in voice still opens YouTube." ADR 0095 let a kid
open any app until a grown-up ticked their apps, and only Beyond TV's own tiles and All Apps checked. A voice ask (the
remote's microphone), a cast from a phone or a link from another app opens the app without the home screen ever
seeing it. Kyle also asked to check every other way round on the TV.

## Decision

- **A kid opens only the apps on their home screen**: the ones a grown-up ticked, or until then the kids' apps the TV
  picks (a teen's for a teen). All Apps lists only those. Grown-ups and Family are unchanged.
- **The watch from ADR 0098 (`SettingsGuard`) checks every app that comes to the front** while a kid is watching. A
  TV app they don't have goes straight back to the home screen with "Ask a grown-up to turn this app on for you."
  That covers voice, casting, links from other apps and the Play Store (so no installing apps either). Never checked:
  the TV's tuner and inputs apps (`HomeApps.LIVE_TV_APPS`), the voice search itself, system parts with no app icon,
  and Beyond TV; the TV's settings are ADR 0098's.
- **Family needs the grown-up PIN** (Kyle chose it on 04/12/2026), once one is set: picking Family from a kid's
  profile or from Family itself asks for it; a grown-up moving to Family doesn't. When the TV comes on with Family
  watching, Who's watching keeps coming back (and apps opened by voice go home) until somebody is picked, so a kid
  can't just stay on Family. Same rule for picking Family on LG and Samsung.
- Same rule on LG and Samsung for Beyond TV's own tiles (`Profiles.mayOpen`); there the TV's voice and casting are the
  TV's own and can't be checked.

## Ways round, checked 04/12/2026

| Way round | Now |
| --- | --- |
| Voice "open YouTube", casting, a link from another app | Back home (this ADR) |
| Voice "open settings", the remote's Settings button | The grown-up PIN (ADR 0098) |
| All Apps, the Play Store | Only their apps; the store is not one of them |
| Switching to Family or a grown-up on Who's watching | The grown-up PIN, once one is set |
| Original home screen, Developer options | The grown-up PIN (ADR 0098) |
| Screen time and bedtime | Already over any app (ADRs 0060, 0095) |
| The remote's Input button, the TV's own buttons, unplugging, a factory reset | Still the TV's: not ours to stop |
| A kid who is left on Family when the TV comes on | Who's watching until somebody is picked; Family needs the PIN |

## Consequences

- A kid's home screen and what they can open now always match; a grown-up who wants more ticks it on the kid's page.
- For up to a second the app shows before going home. Not yet tried on a real TV.
