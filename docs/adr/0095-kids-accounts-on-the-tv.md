# 0095. Kids' accounts, set up on the TV: apps, Live TV, screen time and bedtime

Date: 04/12/2026. Status: accepted.

## Context

Kyle asked to build kids' accounts into Beyond™ TV (04/12/2026). Kids' profiles already existed (ADR 0019): a ★ on
Who's watching, the kids' apps on their shelf, family-friendly picks, no HDMI inputs or TV settings, and the grown-up
PIN in front of anything grown-up. Screen time a day came later (ADR 0060). What was missing was a grown-up deciding
what each kid gets: the TV picked a kid's apps by name on its own, a kid could still open any app from All Apps,
Live TV's kids' channels were always there, and there was no bedtime. Kyle's standing rule (23/10/2026) is that
everything starts from the TV with the remote; the phone is extra.

## Decision

- **One page per kid, on the TV.** Who's watching › Manage people › a kid › *Apps, Live TV and bedtime*, behind the
  grown-up PIN like the rest of Manage people. Adding a kid goes straight on to it after *Save*. It holds:
  - *Screen time a day* (moved here from the edit page; the rules are ADR 0060's).
  - *Bedtime*: none, 7:00, 7:30, 8:00, 8:30 or 9:00 pm.
  - *Live TV*: kids' channels, or off.
  - *Apps on their home screen*: every app on the TV, ticked or not, with *Let the TV pick kids' apps* to go back.
- **Apps:** until a grown-up ticks anything, nothing changes from before: the TV puts the kids' apps on the shelf
  (a teen's for a teen) and every app still opens. Once a grown-up has picked, the kid's shelf and All Apps hold only
  those apps, and opening any other says kindly to ask a grown-up.
- **Live TV off** takes the Live TV tile off the kid's shelf and the drawer, and Live TV says it is off if it is
  reached another way (Ask Beyond, Continue).
- **Bedtime** runs from the kid's bedtime until 6:30 the next morning. Five minutes before, a gentle note; at bedtime
  the same kind card as screen time, in their colour, with goodnight words ("Time for bed, Aroha. What a great day!
  Time for teeth, pyjamas and a story.") over the app on Google TV, and in place of the app on LG and Samsung. The
  buttons are the same: OK, *Grown-up: 15 more minutes* (15 minutes from now, tonight only), *Ask a grown-up* with
  Beyond Family, or *Switch who's watching*. The line under the greeting says "🌙 bed at 8:00 pm" in the last hour
  (for a kid without a daily limit) and "🌙 bedtime" after. This is separate from the Bedtime night light (ADR 0063),
  which anyone can start.
- **Kept on this TV, never sent.** Apps and Live TV sit with the other things only this TV keeps about a person
  (`People` extras on Google TV, kept through Beyond Family's syncs by `merge` in `web/profiles.js`); bedtimes sit
  with the screen time limits. None of it goes in the daily check-in.
- **Twins:** `WhoActivity.kidRules` and `kidRules` in `web/profiles.js`; the bedtime sums in `ScreenTime.java` and
  `web/screentime.js`, tested by `tests/ScreenTimeTest.java` and `tests/screentime.test.js`. Change one, change both.

## Consequences

It is a family tool, not a lock, as ADR 0060 says: the TV's own Settings and input button still work for anybody who
knows them, and a kid can switch profiles if there is no PIN. Turning a grown-up into a kid and back clears their
limits, bedtime, apps and Live TV choice. Setting these from the Beyond Family app can come later, through a new ADR.
