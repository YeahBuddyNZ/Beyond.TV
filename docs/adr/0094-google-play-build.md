# 0094. A Google Play build of Beyond™ TV

Date: 03/12/2026. Status: accepted.

## Context

Kyle has a Google Play developer account and wants Beyond™ TV on the Play Store for Google TV and Android TV, so
people can find it by searching on the TV instead of typing an address into Downloader (03/12/2026).

The sideloaded app does three things Google Play doesn't allow for an app that came from Play:

- **It updates itself** (`Updater`, ADR 0011). Play's Device and Network Abuse policy: an app from Play may not update
  itself by any means other than Play's own updates, and only stores may hold `REQUEST_INSTALL_PACKAGES`.
- **It installs another app**, Beyond TV Remote Buttons, from its own assets (`RemoteButtons`, ADR 0084).
- **It targets API 33.** Play takes new TV apps and their updates only at API 34 or higher (since 31/08/2025).

There is also Play's AI-generated content rule: an app with an AI feature must let people report an offensive answer
from inside the app. Ask Beyond (ADR 0025, ADR 0068) had no way to.

## Decision

- **`./build.sh --play`** builds the Play version from the same code: `BeyondTV.aab` for the Play Console and
  `BeyondTV-play.apk`, the same build to try on a TV with adb. It differs from the sideloaded build in four ways and no
  others:
  - `Config.PLAY` is true: `Updater` never looks or installs, Settings > Updates says *Through Google Play* and opens
    the app's Play page, and `RemoteButtons.install` does nothing (a TV that already has the Remote Buttons app from a
    sideloaded version keeps it working).
  - The manifest loses `REQUEST_INSTALL_PACKAGES`; the build fails if it is ever there.
  - `remote-buttons.apk` is not in the assets.
  - It targets API 34.
- **The bundle is built without Gradle**, like the APK: aapt2 links the resources again in protobuf form, bundletool
  (1.17.2, downloaded once) makes the base module and validates it, and jarsigner signs it with the same
  `beyondtv.keystore`. Fonts stay uncompressed.
- **One key for both.** In Play App Signing, Kyle uploads the existing Beyond TV key as the app signing key (Play
  Console: *Use existing app signing key*, through Google's PEPK tool) rather than letting Google make a new one. Then
  a TV can move between the sideloaded and Play versions without uninstalling, and the same bundle signature is the
  upload key. Same package name, `nz.gobeyond.tv`, and the same version numbers (100 + the CI run).
- **CI builds the bundle on every run** (artifact `BeyondTV-play`) and on main puts `BeyondTV.aab` in the `tv` release,
  one fixed address for the upload. Nothing is sent to Play from CI: uploading and submitting are Kyle's clicks.
- **Android 14's service types**, in the manifest for both builds: Beyond Family's long wait is `remoteMessaging`,
  screen time's counting is `specialUse` with the reason written in the service. Sideloaded TVs stay on API 33 until
  the Play build has run on an Android 14 TV; then the sideloaded build moves to 34 too, in its own change.
- **Report this answer** in Ask Beyond, on Google TV, LG and Samsung: under every answer, for kids too. It sends the
  question and the answer to the Beyond™ team the way Talk to Beyond does (`/tv/feedback`, against the TV's made-up
  id), never a name.
- The store listing, the data safety and content rating answers and the console steps live in `docs/play/`. The
  privacy policy Play links to is gobeyond.nz/tv/privacy.

## Consequences

- The Play version can't update itself or bring the Remote Buttons app, so on TCL TVs the remote's Netflix, YouTube and
  Prime buttons only change on the home screen, not inside other apps. Sideloading stays the way to get those.
- The switch to Beyond™ TV mode still uses the TV's own ADB, so the person still turns on USB debugging. That is the
  most likely reason for a Play reviewer to push back; the listing and the review notes say exactly what it does and
  that *Original* puts everything back.
- Two builds to keep working. CI builds both on every run, so a change that breaks the Play build fails there.
