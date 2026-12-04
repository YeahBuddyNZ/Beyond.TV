# 0097. The installer opens port 5555 on TVs reached over Wireless debugging

Date: 04/12/2026. Status: accepted.

## Context

ADR 0096 let the installer reach TVs that only do Wireless debugging. On the first one (a Sony BRAVIA, 04/12/2026)
Beyond™ TV installed, but *Home Screen → Beyond™ TV* said "debugging is off on the TV (port 5555 closed)": the
switch, *Original* and the watchdog all go through the TV's own ADB on 127.0.0.1:5555 (`Adb.java`), which those TVs
keep shut.

## Decision

Once the installer is connected over Wireless debugging, it runs `adb tcpip 5555` and carries on through 5555. That
opens the port the app needs, the same as on every other TV, until the TV restarts. Nothing else changes on the TV.

## Consequences

The switch works straight after installing. After a restart, 5555 is shut again on these TVs: Beyond™ TV stays the
home screen, but switching back to *Original* (or the watchdog doing it) needs the installer, or `adb tcpip 5555`,
run once more from a computer. Reaching the TV's own Wireless debugging from the app (pairing with itself) would
remove that and is the follow-up. Not yet tried on a real TV; tested against a stub adb.
