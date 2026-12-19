# 0117. Kind notes reach the other TVs in the house, and two TVs can play Four in a row

Date: 20/12/2026. Status: accepted. Builds on ADR 0111 and ADR 0115.

## Context

Kyle (20/12/2026): the kids can't send notes to each other, and when two TVs are connected they should be able to
play games together. Each kids' world kept everyone's save, and the notes left on a visit, only on the TV it was
played on, so a note left in the lounge never reached a bedroom TV.

## Decision

The TVs of one house talk through Beyond™ Family, which already knows the house and each TV (the TV's own device
key, as for the sync). Nothing goes TV to TV directly, so it works across Wi-Fi networks and needs no setup.

- **Notes.** Leaving a kind note sends it to Beyond Family by a ref made on the TV (so a retry never doubles it), for
  that world and that person. Opening a world asks for its notes and the house's saves; a new note lands in the right
  person's mailbox on every TV, and the mailbox opens by itself if it is for whoever is playing. Reading a note marks
  it seen everywhere. A note sent while the internet is down waits on the TV and goes later.
- **Visiting.** Each TV also sends a copy of the player's save (without the mailbox, at most once every 4 seconds),
  so Visit shows the latest world of someone who plays on another TV, and lists them even if they have never played
  on this one.
- **Two TVs.** Four in a row (Games › Let's play) is the first game for two TVs: pick the two TVs and the TV joins a
  game another TV of the house has open, or opens one and waits. If both open one at once, the newer one joins the
  older. Moves go through Beyond Family, checked by turn, and Back on either TV ends it for both ("The other TV
  left"). It also plays against Kea, or two people on one remote, with no Beyond Family at all.
- Beyond Family keeps notes for 60 days and finished games for a day. Only kind notes (a picked sentence and
  sticker, never free text), the world saves and the game's moves are sent; never what anybody watches.
- A TV that is not linked, or a Beyond Family without these endpoints yet, keeps everything on the TV as before.

On Google TV the web games run in `TableActivity`, which passes only `/tv/worlds` and `/tv/play` calls on to
`Family.call`; LG and Samsung call Beyond Family themselves (`Family.talk`). `web/link.js` is the one place that
talks to Beyond Family for both.

## Consequences

A note sent from one TV shows on the other the next time that world opens (or straight away if it is open). More
two-TV games can use the same lobby (`Link.play`). `tests/link.test.js` and `tests/fourrow.test.js` run two TVs
against a stand-in Beyond Family.
