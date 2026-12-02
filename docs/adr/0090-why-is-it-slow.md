# 0090. Why is it slow?: a check for the TV's connection and memory, Free up memory and Restart the TV

- Status: Accepted
- Date: 02/12/2026
- Decided by: Kyle ("Streaming is still very very slow. Can we research how to do this better." and "Do we need to look at clearing memory or something.", 02/12/2026)

## Context

ADR 0086 made Live TV notice stalls and try again, but only in Beyond™ TV's own player. On Android 8 (Sony's 2015
Bravias) channels open in the TV's YouTube app by default (ADR 0065), so YouTube's own player does the buffering and
Beyond TV can't see or change it. Kyle's Sony still stutters.

What the TV's log (ADR 0034) showed on 02/12/2026: from 25/11 the TV's weather lookup timed out about 45 times, mostly
in the evening, each time unable to finish a secure connection within 6 seconds, while the same lookup from the cloud
took 0.3 seconds. That points at the TV's connection (Wi-Fi where the TV is, or the router at busy times), but the log
couldn't say for sure: it never recorded Wi-Fi or cable, the signal, the internet's speed or free memory. A 2015 TV
also has little memory, and apps left running in standby take it from YouTube.

## Decision

- **Why is it slow?** (`SpeedActivity`, Google TV) opens from *Slow or stuttering? Check the TV* in Live TV's guide
  (grown-ups' guide only, like *Choose channels*). In about 15 seconds it measures: cable or Wi-Fi, and for Wi-Fi its
  signal (dBm) and band (2.4 or 5 GHz), never the network's name; the download speed from Cloudflare's speed test
  server (8 seconds at most, counted from the first byte); how long YouTube takes to answer (`generate_204`, the
  quickest of three after one that sets the connection up); free and total memory; free storage.
- **What would help**, worst first, from `SpeedCheck.java` (plain Java, `tests/SpeedCheckTest.java`): not online;
  Wi-Fi weaker than -70 dBm (a cable, or the router closer); the 2.4 GHz band (join the 5 GHz one); under 8 Mbit/s (a
  live HD channel wants about 5 all the time); YouTube slower than 150 ms to answer (restart the router, then the TV);
  under 250 MB of free memory or Android saying memory is low (Free up memory, or Restart); under 500 MB of storage
  (remove apps). Otherwise: the TV looks fine, so a channel that still stutters is that channel's stream.
- **Free up memory** runs `am kill-all` (closes apps waiting in the background, never the one on screen) and
  `pm trim-caches` (empties apps' caches; never their data) through the TV's own ADB, only if the TV already allows
  Beyond TV's key: it never asks from here. Without it, it says to unplug the TV for a minute.
- **Restart the TV** asks with a second press, then restarts through the TV's own ADB (`svc power reboot`). A restart
  clears an old TV's memory properly; standby doesn't.
- **The log.** Each check writes one line of numbers to the TV's log (`AppLog.w`), and so does freeing memory. Opening
  a channel in the YouTube app logs free memory at that moment, and Live TV's player logs when a stream stalled and it
  moved on, without the channel's name. The README's Privacy section and the website say so.

Not on LG and Samsung: their web apps can't read the Wi-Fi signal or free memory, or close other apps, and there
the channels play in our own player, which ADR 0086 already watches.

## Consequences

- When a TV is slow we can see why from its log instead of guessing, and the person gets one plain next step.
- Free up memory and Restart only work once the TV allows Beyond TV's debugging key (as switching to Beyond TV
  already needs). Neither changes a setting, uninstalls anything or clears an app's data, and *Original* is untouched.
- The speed test downloads up to about 40 MB from Cloudflare each time someone runs it, and nothing else is sent
  there. Nothing runs by itself.
