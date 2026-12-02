# 0085. Freeview's channels on the Live TV line-up, over the internet, at their own numbers

- Status: Accepted
- Date: 02/12/2026
- Decided by: Kyle ("Can we have the nz Freeview built in? As there are no aerial channels now. And any other sky apps and channels we can do.", 02/12/2026)

## Context

Kyle's house has no aerial channels any more, and the households dropping Sky are the same. Live TV already had a
Freeview app tile, but only when the app was installed, and only as one tile among the apps: nothing on the TV said
that TVNZ 1, TVNZ 2, Three and the rest are free without an aerial.

Freeview NZ's own app, **Freeview Streaming TV**, streams the free-to-air channels over the internet with no aerial and
no sign-in, on Android TV 8.0 and later (Sony, TCL, Philips, Panasonic, Veon, JVC), 2018+ Samsung and LG and 2017+
Panasonic smart TVs (freeviewnz.tv, "How do I get Freeview Streaming TV?", read 02/12/2026). The channels are the
broadcasters'; nobody may relay them, and ADR 0042 already says we never play a broadcaster's stream in our player.

What Sky has that can be done legally: Sky Open is free on Freeview (channel 8); ThreeNow (now Sky's) carries Three,
Bravo, Rush, eden and HGTV free; Sky Sport Now and Neon are Sky's paid apps without a box; Sky Go is for people who keep
a Sky plan. Sky Sport, Sky Movies, Fox News, History, Jones! and Living stay Sky's to sell (ADR 0042).

## Decision

- In New Zealand, Live TV's line-up starts with Freeview's main channels at their own Freeview numbers: 1 TVNZ 1, 2
  TVNZ 2, 3 Three, 4 Bravo, 5 Whakaata Māori, 6 DUKE, 8 Sky Open, 9 Rush, 10 Te Reo, 18 eden, 19 HGTV, 23 Trackside 1,
  25 Shine TV and 31 Parliament TV (`FREEVIEW` in `web/livetv.js` and `LiveTvActivity.java`, kept the same by
  `tests/livetv.test.js`). Typing 1 on the remote goes to TVNZ 1, as on any NZ TV. Everything else (the aerial, TVNZ+,
  ThreeNow, our channels, the other apps) is numbered from 40, so nothing lands on a Freeview number.
- A Freeview channel shows a full screen card with its name on a colour (no logo: Freeview gives us none to use). OK
  opens the Freeview Streaming TV app, with a note to pick that channel there: the app takes no channel from outside.
  Without the Freeview app, a TVNZ channel opens TVNZ+ and a Three channel opens ThreeNow when the TV has them.
- With neither, OK on Google TV opens the Play Store on the free Freeview app, where the person presses Install
  themselves; on LG and Samsung the card says where to find it. A kid's card asks them to get a grown-up and opens
  nothing. Nothing is ever installed for anyone.
- The Freeview app has no tile of its own any more (its channels are how it opens); TVNZ+ and ThreeNow keep theirs.
- Sky Go joins Sky Sport Now and Neon under *Paid extras* when the TV has it. *Which channels can I get?* says Freeview
  is free here with no aerial, and that without a Sky box there is Sky Sport Now, Neon and Sky Open on channel 8.
- Kids get the Freeview channels too, like the aerial before.
- Outside New Zealand nothing changes.

## Consequences

- A house with no aerial has TVNZ 1 to Parliament TV on the remote's number keys, one OK from playing.
- Channel numbers after the Freeview channels changed (they start at 40). Choose channels keeps working, since it goes
  by key, not number.
- No now and next on the Freeview channels yet: Freeview's guide has no feed we may use. A guide is the next step if a
  licensed one turns up.
- The Freeview list lives in the app, not `channels.json`: it changes when Freeview's line-up does, rarely.
