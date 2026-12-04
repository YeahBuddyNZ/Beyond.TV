# 0096. The installer says why it can't reach the TV, and pairs over Wi-Fi when port 5555 is shut

Date: 04/12/2026. Status: accepted.

## Context

Kyle ran `install.sh` for a Sony BRAVIA on a client's UniFi network (04/12/2026). It sat at "a box asks Allow USB
debugging?" for three minutes and no box came. The network was fine (same subnet, no client isolation, no rule
between the two), and the installer's own search had found nothing on port 5555: the TV wasn't listening there. The
installer couldn't tell "the door is shut" from "the box is waiting for you", so it said the same thing for both.
Android 11 and newer can debug over Wi-Fi with a pairing code instead (Developer options › Wireless debugging), on a
port of its own, and some newer TVs only open that.

## Decision

- `install.sh` and `install.ps1` read what adb says on each try and say, once each time it changes, which case it is:
  the box is waiting (with what to do when it doesn't show: wake the TV, Revoke USB debugging authorisations), the
  TV is there but its debugging port is shut (switch USB debugging off and on), nothing answers at that address, or
  (Mac) the computer isn't allowed on the local network.
- After 20 seconds of "shut", they offer Wireless debugging: the person types the pairing address and code the TV
  shows, then the address and port it debugs on. Enter skips it. The TV's address can also be typed with a port.
- When the search finds nothing, they say so before asking for the address.

Nothing changes on the TV that the person doesn't do with the remote; pairing is the TV's own screen.

## Consequences

Newer TVs that never open 5555 can be installed without a cable. Not yet tried against a real TV that only does
Wireless debugging, and `install.ps1` was not run here (no PowerShell in the sandbox).
