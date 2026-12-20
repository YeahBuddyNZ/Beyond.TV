# 0116. A visitor code on the tidy-up race

Date: 20/12/2026. Status: accepted. Builds on ADR 0012 and ADR 0064. Beyond Family's side is its ADR 0096.

## Context

Kyle (20/12/2026): when Auntie Rach is visiting she should be able to join the tidy-up game from her own phone with a
QR code on the TV, suggest things to tidy, and hide ducks and prizes under them for the kids, without signing in to
the family's account or seeing anything private.

## Decision

While the tidy-up race asks Who's tidying? (or runs, for one face), a TV linked to Beyond Family shows a *Visitor code*
button. It asks Beyond Family for a fresh code (`POST /tv/tidy/invite`), good for 10 minutes, and shows it in two
halves with the address `beyondfamily.app/tidy`. On Google TV the code also comes as a QR (the same `Qr` and `QrView`
as Family photos) that opens `beyondfamily.app/tidy/CODE`. LG and Samsung show the code and the address only: there is
no QR encoder in `web/` yet. The button goes away when the race starts and when everybody is done.

Visitors are off until a grown-up turns them on in Beyond Family (Rewards). Off, the TV says where to turn them on and
makes no code. The visitor gets a four hour pass, sees only the tidy list, and what they hide waits for a grown-up's
yes; all of that is Beyond Family's, not the TV's. The TV sends nothing new: the call is the TV's own, as for the
visit code.

## Consequences

- A QR on LG and Samsung needs `Qr.java` ported to ES5 in `web/`; until then visitors type the code.
- The code is on the TV screen for anyone in the room to read, which is the point: being in the room is the trust.
