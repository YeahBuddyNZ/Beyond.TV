# 0102. Updates never start while somebody is watching

Date: 06/12/2026. Status: accepted.

## Context

Kyle asked that an update never happens while somebody is watching something. Two things could still land on a show,
a channel or a game:

- With *Install updates by themselves* on (ADR 0011 and the Releases notes), the install waited only while the home
  screen was in front. Out in Netflix it went ahead, and in Live TV, karaoke or a game (all Beyond TV screens) it ended
  the screen mid-show, because installing restarts every Beyond TV process.
- The usual prompt is handed to Android's installer from the home screen, and the installer takes a moment to answer.
  Somebody who opened an app or a channel in that moment got *Do you want to install an update?* over it.

## Decision

- Installing by itself happens only while the screen is off (the TV in standby). With the screen on it waits half an
  hour and looks again, and the TV going to standby tries a minute later (`Updater.screenOff`, from `HomeActivity`).
- The installer's prompt goes on screen only when the home screen is still in front, or when the person asked for it
  in Settings › Updates (`Updater.mayPrompt`). Otherwise it is put back, and the next visit to the home screen offers
  it again.
- Looking for an update and downloading it (about a megabyte) still happen in the background whenever they are due:
  they change nothing on screen.

No new setting: this is how updates behave for everybody.

## Consequences

A TV that never goes to standby, with *Install updates by themselves* on, gets the usual one-press prompt on the home
screen instead. A TV whose processor sleeps as soon as the screen goes off installs the next time it is in standby and
awake long enough, or by the prompt. LG and Samsung (`web/`) don't update themselves, so nothing changes there. The
Play build is updated by Google Play (ADR 0094). Not yet tried on a real TV: built and checked by reading the code paths.
