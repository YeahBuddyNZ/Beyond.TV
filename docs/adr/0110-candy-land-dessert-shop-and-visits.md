# 0110. Candy Land: a Dessert Shop that grows, a save for each person, and kind notes between worlds

Date: 19/12/2026. Status: accepted. Adds to ADRs 0056 and 0057.

## Context

Kyle (19/12/2026) asked for an upgrade to London's Candy Land (public name Lolly Land), "especially the candy shop":
let her make and design her best desserts, with a proper shop counter and her standing at it. He then asked for
something "that gets better and better and saves to the kids profile, so if they change something it stays on their
profile", and for a way for the others to "come in and leave positive notes for the others for next time".

Until now the whole game was one save on the TV (`btv.candy`), so whoever played last changed it for everyone, and
the Sweet Shop was a shelf of fixed treats.

## Decision

- **The Sweet Shop is now the Dessert Shop.** A kitchen makes a dessert in four steps (base, flavour, sauce, then up
  to five toppings with sprinkles), all with ◀ ▶ and OK, and names it ("Strawberry Cupcake"). It goes into the shop's
  cabinet (up to 12). The counter shows the player in an apron behind it, with the cabinet below, a till counting the
  day's six friends and the friend's wish in a bubble. A friend mostly asks for one of your own desserts; any other is
  still a lovely surprise, never a mistake. The first visit opens the kitchen; the last tile, New dessert, opens it again.
- **The shop grows with sales and never shrinks**: Little stall, then Cosy shop at 10 sales, Sweet boutique at 30 and
  Grand dessert parlour at 60. Each level unlocks bases, sauces and toppings, a bigger cabinet, and dress (fairy
  lights, a menu board, gold). The dessert sold most wears a Best seller ribbon.
- **One save per person** (`btv.candy.<person id>`), from who is watching (`Scores.who`, `Profiles.current`). The
  first real person to open it after this update keeps the old shared save (`btv.candy.claimed` records who). The
  Family profile plays a save of its own, which nobody else's changes. Still on the TV only, nothing is sent.
- **Visit, the eighth place** (a mailbox on the map): pick someone else in the house who has played, walk into their
  shop, and leave one of ten kind notes from a list and a sticker, signed with your name. It only adds a note to
  theirs (up to 12 kept), nothing else of theirs changes, and it earns the visitor three sparkles. Next time they
  open Candy Land, the mailbox opens first and reads the notes out. No typing, so nothing unkind can be written.

## Consequences

- Kids each keep their own shop, desserts and friends, and come back to a shop that has grown.
- Stars still come only from Daily chores; if the Family profile spends a kid's stars at the Star Stall, the prize
  goes into the Family save. Left as it is for now.
- Other worlds (a brick world, a music world, a dinosaur and spider world) can join the same Visit and notes:
  `keyOf`, `others`, `leaveNote` and `openMail` in `web/candy.js` are the places to hook in.
- `tests/candy.test.js` covers the kitchen, levels, the per-person save and claim, and visits.
