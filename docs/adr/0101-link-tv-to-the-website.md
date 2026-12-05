# 0101. A TV links straight to the Beyond website, and a grown-up chooses the kids' channels there

Date: 05/12/2026. Status: accepted.

## Context

Kids' accounts (ADR 0095) are set up on the TV. Kyle wanted a grown-up to choose, from the website, which Live TV
channels a kid's profile can watch, with most channels off by default, and without needing the Beyond Family app (a
household with no Beyond Family could not link a TV at all).

## Decision

A TV can link to gobeyond.nz on its own. Settings › *Beyond website* says hello to `gobeyond.nz/api/tv/hello`, keeps the
secret it gets back, and shows a six-letter code. A grown-up types it on the Beyond TV card at
`gobeyond.nz/account/network`. From then on the TV asks `/api/tv/settings` at start-up and every ten minutes.

The first setting is the kids' channels. A kid sees only the kids' channels on the allow-list. Until a grown-up
chooses, the allow-list is a built-in six: Bluey, PBS KIDS, Sesame Street, Numberblocks, Hey Duggee and The Wiggles
(`KIDS_DEFAULT`, the same list on the website, in `web/sitelink.js` and in `SiteLink.java`; `tests/sitelink.test.js`
checks they agree). Everyone else's channels are not touched. A grown-up who unlinks the TV on the website (or the
TV in Settings) puts the kid back on the built-in six. An empty choice is a choice: a kid then sees no channels.

The TV tells the site only its own made-up id, the secret's hash is all the site keeps, and the TV's name ("Sony TV").
Nothing about what anybody watches.

## Consequences

Linking needs no Beyond Family household. A TV can be linked to both. Beyond Family's own channel controls (ADR 0095's
Live TV tick on the TV) still apply on top: the TV shows the channels both allow. Only the Android build and the web
build (LG and Samsung) have it; both are twins. Not yet tried on a real TV: the code, the settings row and the
filter are tested with stubs and the website's doors with the real database.
