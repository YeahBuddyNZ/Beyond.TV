# 0085. Steady Live TV: the player watches for stalls, tries again, then tries the channel's other streams

- Status: Accepted
- Date: 02/12/2026
- Decided by: Kyle ("Beyond tv we need to work on buffering to make say like Fox News work better", 02/12/2026)

## Context

Live TV's channels are the broadcasters' own free 24/7 YouTube streams, played in YouTube's own player (ADR 0042,
0053, 0065). On LG and Samsung, and on Google TV with *Open channels in the YouTube app* off, that player sits inside
Beyond™ TV, and when a stream stalls it just spins: the person sees a circle going round, or YouTube's "Video
unavailable", and has to guess what to do. Big US channels like LiveNOW from FOX run several live streams at once, and
the busiest one is not always the steadiest from New Zealand. Fox News itself is not free (only Sky sells it in NZ):
LiveNOW from FOX and FOX Weather are the free FOX channels on the line-up.

We can't change how YouTube's player buffers (it picks its own quality and buffer; its old quality setting no longer
does anything), and we never pull a broadcaster's stream into a player of our own (ADR 0042). What we can do is watch
how YouTube's player is going and act like a person would: give it a moment, start it again, try another stream.

## Decision

- **Backup streams.** `tools/live_now.py` (hourly, ADR 0053) keeps up to two of a channel's other live streams, busiest
  first, in `now.json` as `also`. A channel's streams, best first, are: the video it streams now, those backups, then
  YouTube's own pick for the channel (`embed/live_stream?channel=`). A mix channel is one stream.
- **The player says how it's going.** The embed carries `enablejsapi=1` and our page's address, and YouTube's iframe API
  (already used by karaoke) reports playing, buffering, ended and errors. On Google TV the page passes these to the app
  (a `Beyond.state` bridge, each load numbered so an old page is never heard); on LG and Samsung `web/livetv.js` hears
  them itself. If the API can't load, nothing changes: the channel plays as before, unwatched.
- **The rules** (`Steady.java` and `steadyStep` in `web/livetv.js`, twins, tested the same way in
  `tests/SteadyTest.java` and `tests/livetv.test.js`): a stall of 3 seconds shows a small note, "Just a moment, getting
  the picture going". 10 seconds loads the same stream again once (a fresh start often clears it). If it still won't
  go, or a stream errors, ends, or stalls four times in two minutes, the next stream plays with "Trying a smoother
  stream". A stream that hasn't started gets 20 seconds. When none will play: "This channel isn't coming through well
  right now. Press ▲ or ▼ for another one." The note goes as soon as the picture plays. Nothing else on screen
  changes, and up, down, numbers and OK keep working the whole time.
- When a channel opens in the TV's YouTube app (the default on Android 8, Kyle's Sony), YouTube's app does its own
  buffering and none of this applies; it still gets the busiest stream.

## Consequences

A stalled channel fixes itself or says so in plain words, instead of a spinner. It costs one extra script (YouTube's
iframe API, cached after the first channel) and a one second clock only while a channel is playing. A backup stream
can be a different live programme from the same channel (a press conference, say): it is still that channel, live,
and the banner still says which channel it is. Not yet tried on a real TV with a bad connection: the sandbox's
YouTube refuses to play (error 150), which showed the "isn't coming through" note working end to end, but not a stall
being cleared.
