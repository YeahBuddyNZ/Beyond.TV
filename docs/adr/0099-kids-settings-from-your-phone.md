# 0099. Kids' settings from your phone, behind the grown-up PIN

Date: 04/12/2026. Status: accepted.

## Context

Set up from your phone (ADR 0092) lets a grown-up arrange the home screen on their phone and tap *Send to my TV*.
Kids' accounts (ADR 0095) put each kid's apps, Live TV, screen time and bedtime on one page on the TV, behind the
grown-up PIN. Kyle asked for the kids' controls on the phone page too (04/12/2026), since ticking apps for three or
four kids with the remote is slow. The phone page is open to anyone in the house who scans the code on the TV,
kids included, so the kids' part needs the same lock as the TV's own page.

## Decision

- **A Kids section on the phone page**, under the home screen's switches, with one card per kid: screen time a day,
  bedtime (until 6:30 am), Live TV (kids' channels or off), and their apps (*Let the TV pick kids' apps*, or ticks).
  The same choices as `WhoActivity.kidRules`, taken from `ScreenTime.CHOICES` and `ScreenTime.BEDTIMES`.
- **Behind the grown-up PIN.** The page only says whether the TV has a PIN and how many kids it has. Kids' names and
  settings come from `POST /kids` once the PIN is right. With no PIN on the TV yet, the phone picks one (typed twice)
  and it becomes the TV's grown-up PIN when the kids' settings are sent; anyone at the TV could do the same in
  Manage people, so this opens nothing new. *Send to my TV* carries the PIN again and the TV checks it before it
  changes anything for a kid.
- **Five wrong PINs** and the kids' part stops answering until *Set up from your phone* is opened again on the TV.
  The four-number code in the QR still guards everything, with its own twenty tries (ADR 0061).
- **Only what the TV offered:** `PhoneDesign.readKids` drops a kid the TV doesn't have, a time or bedtime it doesn't
  offer, and apps it doesn't have, like the rest of the form. Tested in `tests/PhoneDesignTest.java`.
- **Still optional.** Everything stays on the TV's own page with the remote (Kyle's rule, 23/10/2026). Nothing new is
  stored or sent off the TV: the phone and the TV talk over the house's Wi-Fi only, as in ADR 0092.

## Consequences

Google TV only for now, like the rest of Set up from your phone. The PIN goes from the phone to the TV over the
house's Wi-Fi without encryption, as the TV's code already does; it never leaves the house. Setting kids' rules
from the Beyond Family app is still a separate, later step.
