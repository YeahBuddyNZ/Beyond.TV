# 0098. Settings for grown-ups: the PIN in front of every way out, Family included

Date: 04/12/2026. Status: accepted.

## Context

Kyle asked (04/12/2026): "Can we restrict going to the TV settings from the main Beyond TV account so the kids can't
change the settings and go back to the original one without an adult pin." Until now only a kid's own profile met the
grown-up PIN in front of Settings (ADRs 0019 and 0095). Family, the shared profile most TVs sit on, went straight into
Beyond TV's Settings (where *Home Screen › Original* gives the TV back its own home screen) and into the TV's own
settings (Developer options, Apps, the default home screen). And the remote's Settings button, the TV's quick panel or
a voice ask open the TV's settings without asking Beyond TV at all.

An Android app can't stop the system's own Settings button: the TV handles it before any app hears it. The only true
lock is a device owner app with lock task (kiosk) mode, which Android only allows on a TV that has just been reset,
before any Google account, and which would also block the way back. Neither fits a family TV.

## Decision

- **Once a grown-up PIN is set, Settings need it whoever is watching, Family included.** That covers Beyond TV's
  Settings (and so *Home Screen › Original*), the TV's settings tile, Manage people and Beyond Family linking, and the
  TV's settings app or original home screen opened from All Apps. After the PIN they stay open for ten minutes, until
  somebody else is picked on Who's watching. With no PIN set yet (Kyle, 04/12/2026: "Set a pin on the family account
  also"), a grown-up or Family opening any of them is asked to *Set a grown-up PIN first*, then they open; a kid still
  switches to a grown-up first. Manage people stays open without a PIN, since that is where it is set. Setting the PIN
  says so ("PIN saved. Settings ask for it now.").
- **A watch for the ways in we don't control** (`SettingsGuard`, a foreground service in `:home`, started each time
  the home screen is left). While Beyond TV is the home screen, it looks each second at which app
  just came to the front (Android's usage events). If that app is the TV's settings (any package ending in
  `settings`, `tvsettings` and the like) or a TV home screen (Google TV's, the older Android TV launchers, the one
  recorded at the switch), the grown-up PIN comes up over it. The right PIN opens it again; Back goes to the home
  screen. Original mode stops the watch: the TV is the family's own again.
- **Permissions through the TV's own ADB, once, never asking**: usage access (`appops set ... GET_USAGE_STATS allow`)
  and display over other apps (as screen time does, ADR 0060). The key was already allowed for the switch.
- Rules in `Lock.java` (no Android, tested by `tests/LockTest.java` in CI); the same settings rule in
  `web/profiles.js` (`guardSettings`) for LG and Samsung, where Beyond TV can only guard its own Settings and Manage
  profiles (webOS and Tizen keep their own settings button).

## What a determined kid can still do

- See the TV's settings for up to a second before the PIN covers them.
- Use the TV's own buttons on the set itself, unplug it, or factory reset it (which removes Beyond TV completely).
- Change things from a phone app that controls the TV (Google Home, the maker's remote app) if they have one signed in.
- On a TV where usage access can't be allowed (the TV's ADB is shut and the key not yet allowed), only Beyond TV's own
  ways in are locked; the TV's Settings button still opens.
- On LG and Samsung, the TV's own settings button is the TV's: only Beyond TV's Settings are locked.

## Consequences

- Grown-ups type the PIN for Settings too, once every ten minutes at most. Kyle's ask, and a small cost.
- A TV with no PIN asks for one the first time anybody opens Settings, even before the switch. Whoever sets it first
  owns it: if a kid on Family got there first, a grown-up can't change it without it.
- One more quiet foreground service with a "Settings for grown-ups only" note the TV doesn't show on the home screen.
- The Play build asks for usage access the same way; its listing says what it is for (parental controls).
- Not yet tried on a real TV: the first run is Kyle's Sony after the next update.
