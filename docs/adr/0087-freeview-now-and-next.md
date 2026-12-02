# 0087. Freeview channels say what's on now and next

- Status: Accepted
- Date: 02/12/2026
- Decided by: Kyle ("Can we have the nz Freeview built in?", 02/12/2026; the Freeview guide was next on his Live TV list)

## Context

ADR 0085 put Freeview's channels on Live TV at their own numbers, as cards that open the Freeview Streaming TV app.
Every other channel on Live TV says what's on now and next (ADR 0058); the Freeview ones said only their name.
Freeview publishes a public TV guide at freeviewnz.tv, eight days ahead, server rendered.

## Decision

- `tools/freeview_guide.py` reads Freeview's guide for today and tomorrow in the website build, every hour, and writes
  `docs/live/freeview.json`: for each of our Freeview channels, programme titles and start times from the one on now,
  twelve at most. Nothing else from the guide (no descriptions, pictures or ratings). When the guide can't be read,
  the last file stays, and the step never stops the website.
- The TVs read it beside the channel list (kept for next time). A Freeview tile shows what's on now; the banner, the
  corner and the card show now and up next with its time. A guide more than 36 hours old is not shown, and the tiles go
  back to what ADR 0085 shows.
- Nothing else changes: still no logos (ADR 0085), still never played here.

## Consequences

- If Freeview changes its guide page, the guide quietly stops after 36 hours; the channels still open.
- `web/livetv.js` (`guideOf`, `withGuide`) and `LiveTvActivity.guideOf` are twins; `tests/livetv.test.js` checks the
  guide rules and that the script reads every channel in `FREEVIEW`.
