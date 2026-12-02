# 0088. The best free channels from around the world on Live TV, in rows by what they are

- Status: Accepted
- Date: 02/12/2026
- Decided by: Kyle ("Can we research the best best worldwide channels for free then install them.", 02/12/2026)

## Context

Live TV had 20 free 24/7 channels (ADR 0042, ADR 0053, ADR 0065): mostly world news, plus FOX Weather, NASA, Lofi
Girl and one kids' channel, PBS KIDS. People dropping Sky want more than news: kids' shows, nature, music and sport,
for free and without a box.

The rule stays ADR 0042's: only a channel's own official stream, played in YouTube's own player with its ads, never a
relayed broadcaster stream and never an IPTV or m3u list. Free movie channels (Plex, Samsung TV Plus, LG Channels)
stay in their own apps on the *More free channels* row; we found no official 24/7 movie channel on YouTube we could
point to with confidence. No sports body runs a 24/7 live stream either, so sport is a mix of their own uploads, like
NZ Sport.

On 02/12/2026 every channel below was read the way `tools/live_now.py` reads it: each one had a live stream on air and
YouTube's oEmbed said it may play outside YouTube (SkylineWebcams was left out because its stream may not). Each is
the broadcaster's or studio's own verified channel.

## Decision

- 29 more channels in `docs/live/channels.json`, the app copies kept the same (`NEWS` in `web/livetv.js` and
  `LiveTvActivity.java`, checked by `tests/livetv.test.js`):
  - World news: CBS News 24/7 (USA), CBC News (Canada), TalkTV (UK).
  - World sport (new row, `sport`): our *World Sport* mix of the latest uploads of Formula 1, the NBA, World Rugby, the
    ICC, the Olympics, FIFA and Red Bull, picked by the clock like the NZ mixes.
  - Nature, space and documentaries (new row, `nature`): NASA (moved here), Sen (Earth from the space station in 4K),
    Explore Nature Cams (explore.org's bears, eagles and more), Monterey Bay Aquarium, Cornell Bird Cams, National
    Geographic, Animal Planet, and our *Documentaries* mix of DW Documentary, BBC Earth, Free Documentary and Smithsonian.
  - Live around the world (new row, `world`): EarthCam's city cameras and Virtual Railfan's train cameras.
  - Music (new row, `music`): Lofi Girl (moved here), Chillhop Radio and Cafe Music.
  - Weather (`more`, now only FOX Weather).
  - Kids: Bluey, Peppa Pig, PAW Patrol, Sesame Street, Numberblocks, Hey Duggee, The Wiggles, Pocoyo, Masha and the
    Bear, Teletubbies, Super Simple Songs, Baby Shark (Pinkfong), WB Kids (Tom and Jerry, Looney Tunes) and Mr Bean,
    beside PBS KIDS. A kid's profile still sees only the kids' row.
- The line-up runs nz, featured, news, sport, nature, world, music, more, kids (`GROUPS`). A TV on an older version puts
  a group it doesn't know in World news until it updates (every 30 minutes), so nothing goes missing.
- A list may now hold 80 channels (it was 60). `live_now.py` gets 8 minutes in `pages.yml` (it took 2 for all 53).
- A channel that stops streaming simply drops off the line-up, as before, and comes back when it is live again.

## Consequences

- Kids' channels are mostly 24/7 marathons the studios run themselves; when a studio ends one, that tile goes until it
  starts another. Adding or dropping a channel is a line in `channels.json` and the two app copies, no ADR needed.
- National Geographic and Animal Planet stream whatever their channel streams (sometimes crime shows on Nat Geo), so
  they sit with the grown-ups, not the kids.
