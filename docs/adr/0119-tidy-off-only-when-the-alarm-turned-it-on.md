# 0119. Tidy-up alarm: the TV turns back off only when the alarm turned it on

Date: 23/12/2026. Status: accepted. Replaces the "Nobody comes: the TV turns itself off" part of 0064; the rest of
0064 stands.

## Context

On 22/12/2026 and 23/12/2026 Kyle's TV switched itself off at 7:20 PM while the family was watching it. The tidy-up
alarm was set for 7:15 PM, every day, with Turn the TV off if nobody comes on. The TV was already on, the race opened
over the show, and nobody pressed a button in the next 5 minutes, because they were watching, not using the remote.
The TV's log says so both nights ("tidy: nobody came, turning the TV off", 06:20 UTC). 0064 assumed that using the
TV means pressing a button. Watching a show doesn't.

## Decision

- **Only a TV the alarm turned on turns itself back off.** On Google TV the alarm notes whether it woke the TV from
  standby (`Tidy.Receiver`), and only then does the race arm the 5 minute turn-off (`TidyActivity.open(.., true)`; the
  home screen reads the same note from `tidy-due` through `Tidy.takeDue` / `Tidy.openDue`). A TV that was already on
  gets the race and stays on.
- **LG and Samsung never turn off for it.** They can't switch themselves on, so the alarm only ever finds a TV that
  was already on (`web/tidy.js` starts the alarm race with `start(minutes, false)`).
- Nothing changes in Beyond Family: Turn the TV off if nobody comes still switches the turn-off on or off, and it
  now means "if the alarm turned the TV on".

## Consequences

A TV left on in an empty house at alarm time stays on with the race (closing itself after an hour, as any forgotten
race does), which is what 0012 did before 0064. The gap 0064 was written for, a TV that woke itself while everyone is
away, stays closed. Not yet tried on a real TV.
