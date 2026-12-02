# 0084. The remote's app buttons move into a small app of their own, so Play Protect lets Beyond TV install

- Status: Accepted
- Date: 02/12/2026
- Decided by: Kyle (photo of the TV's "App blocked to protect your device", 02/12/2026)

## Context

On 02/12/2026 Kyle's TV showed Google Play Protect's "App blocked to protect your device. This app can request access
to sensitive data. This can increase the risk of identity theft or financial fraud." for Beyond TV, with only a
*Got it* button. That is Play Protect's enhanced fraud protection: it blocks an app installed from outside the Play
Store by another app (a browser, a file manager, Downloader, or an app installing its own update) when the app asks
for one of a few powers that scams misuse: reading SMS, reading notifications, or an accessibility service. Installs
over ADB are not checked this way.

Beyond TV's manifest has not changed in the last few releases. What it has had since the remote's app buttons came in
is `RemoteKeyService`, an accessibility service that only filters the remote's Netflix, YouTube and other app buttons
(on TCL, Vestel, KTC, Sony and Formovie). Google turning the check on for the TV is the change, so every TV doing a
fresh install or taking an update would hit the same block.

## Decision

- Beyond TV itself carries no accessibility service. `build.sh` stops the build if one comes back.
- The key filter is a second, small app, **Beyond TV Remote Buttons** (`keys/`, package `nz.gobeyond.tv.keys`), signed
  with the same key and built with the same version number. It has no internet and nothing else: the filter, and a
  receiver for what each button opens, which takes that only from an app signed with our key
  (`nz.gobeyond.tv.permission.REMOTE_BUTTONS`, signature level).
- Beyond TV carries it in its assets and installs it through the TV's own ADB (`RemoteButtons.install`, the same way
  updates install by themselves), only where the buttons are ours (`RemoteKeyCodes.supported()`) and only in Beyond TV
  mode. Then it turns the filter on in place of the old one and sends the button choices (`RemoteButtons.push`, also on
  every change in Settings > Remote Buttons). *Original* turns the filter off and uninstalls the small app.
- On a TV that had the old filter turned on, the first check after the update (`ensureRemoteServiceNow`) swaps it for
  the new one; the old entry is always taken out of the list.
- The brand key codes and the default apps live in `RemoteKeyCodes`, built into both apps, so the two never disagree.

## Consequences

- Beyond TV and its updates install again where Play Protect's check is on. A TV already blocked needs one install
  that gets past it (Play Protect's scanning paused for a moment, or `adb install` from a computer); after that the
  updater works as before.
- The small app only goes on through ADB, which the TV has already allowed for the switch. If that ever fails, the
  remote's app buttons still work while the home screen is in front (`RemoteKeys` in `HomeActivity`), just not from
  inside other apps; the check runs again at the next boot or update.
- Play Protect may still scan the small app; it holds only the key filter and asks for nothing else.
- Not yet tried on a TV with Play Protect's check on: the first real install is the test.
