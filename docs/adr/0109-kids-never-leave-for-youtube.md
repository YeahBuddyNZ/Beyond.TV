# 0109. Kids never leave for YouTube or a browser, and a blind lock says so

Date: 15/12/2026. Status: accepted. Adds to ADRs 0098 and 0100.

## Context

Kyle (15/12/2026): a client sent him a photo of their kids watching YouTube on their TV running Beyond TV, and asked
for a triple check that kids can't get to a browser or YouTube. Their Sony (BRAVIA, Android 14) logs
"settings lock: couldn't allow usage access: debugging is off on the TV (port 5555 closed)" again and again: newer
Sonys shut the TV's own ADB after a restart, so the app could never turn on the usage access `SettingsGuard` needs.
Without it the guard can't see which app is in front, and ADR 0100's "an app a kid doesn't have goes back home" never
runs: the remote's YouTube button, voice search and casting opened YouTube for anyone.

Going through every way out also found Beyond TV itself opening the YouTube app or other apps for a kid:

- Live TV played a channel in the full YouTube app when *Open channels in the YouTube app* was on (on by itself on
  Android 8), and on a TV with no web player it handed the channel's address to whatever app takes it.
- Karaoke sent a song with no video of its own to the YouTube app's search, or its home.
- Ask Beyond's "open the app it's on", Beyond Family's phone remote and Live TV's app cards opened any app.
- The remote's app buttons, while Beyond TV is in front, opened whatever they were set to.
- Beyond TV's web views (Live TV, karaoke, the games, Ask) had no client, so a link in a page (YouTube's own
  "Watch on YouTube" in the karaoke player, which has focus) went to the YouTube app or the TV's browser.

## Decision

- **Anything Beyond TV opens for a kid passes `People.mayOpen`**: Live TV, karaoke, Ask, Beyond Family's remote, Live
  TV's app cards and the remote's buttons. A kid without YouTube on their home screen never gets the YouTube app from
  Live TV or karaoke: channels play in Beyond TV's own player, and a song with no video of its own is skipped with
  "That song won't play here. Ask a grown-up." Same in `web/karaoke.js`.
- **Web views keep their links** (`SafeWeb`, rule in `Lock.keepIn`, tested): our own pages and YouTube's player load in
  place, nothing else does, and nothing is ever handed to another app.
- **The kids' apps rules move to `Lock`** (`kidApp`, `teenApp`) so `tests/LockTest.java` checks them: YouTube Kids is
  a kid's app, YouTube itself only a teen's (ADR 0019), and no browser or the Play Store ever is.
- **Usage access is allowed whenever we have an ADB shell**: the switch to Beyond TV allows it (with "display over
  other apps") while the TV's own ADB is open, and `install.sh` and `install.ps1` allow it from the computer, which on
  these Sonys is the only time it can happen. Appops stay allowed across restarts.
- **A blind lock says so.** With kids on the TV and the guard unable to see other apps, a grown-up or Family on the
  home screen sees once a day: "The kids' lock can't see other apps on this TV yet, so the remote's YouTube button and
  voice search still open anything. Ask Beyond to finish setting it up." The check-in carries a "kids lock" error, so
  Beyond sees which TVs need it.

## What the app can't stop

The TV's own YouTube app when Beyond TV isn't the home screen (Original), the remote's YouTube button and voice search
on a TV whose lock is blind, a kid on Family or a grown-up's profile when no grown-up PIN is set, a teen's profile
(YouTube by design), YouTube Kids (a kid's app by design until a grown-up unticks it), and a phone or tablet casting.
For those: set the grown-up PIN, untick YouTube Kids on the kid's page if it isn't wanted, and block YouTube for the
TV on the house network (gobeyond.nz/account/network for Beyond clients).

## Not verified

Not run on a real TV in this change: the Sony needs a computer on its network to allow usage access, then a check that
the remote's YouTube button on a kid's profile goes back home.
