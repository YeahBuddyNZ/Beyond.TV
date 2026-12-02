# 0090. Two rows of round buttons, and Live TV first on the shelf

- Status: Accepted
- Date: 02/12/2026
- Decided by: Kyle ("These icons are cut off. Can we leave the main ones up the top then new ones on a second row? Or
  figure out a better layout?" and "We could put live tv always on the far left icon down the bottom.", 02/12/2026)

## Context

The round buttons at the top right of the home screen grew one at a time (Family wall, Today, Our week, Christmas,
Notes, the election, Bedtime, Tonight's sky). They sat in one row from the right edge, so on a linked TV in December
at night there were up to 15, and the row ran into the greeting and off the screen. Kyle's photo from his TV showed
the names clipped and the buttons cut off.

## Decision

- **Two rows.** The everyday buttons stay along the top: Ask Beyond (or Talk to Beyond), Find, HDMI Inputs, Games,
  Settings (Make it yours for kids on LG and Samsung) and whoever's watching. The newer and now-and-then ones go on a
  second row under them, against the same right edge: Family wall, Today, Our week, Christmas, Notes, the election,
  Bedtime and Tonight's sky. The second row sits under the date line and above Tonight at home.
- **Names.** A top-row button's name shows under it, as before, and the date line steps aside while it does (now on
  LG and Samsung too). A second-row button's name shows at the left end of that row, so it never covers a button or
  Tonight at home.
- **The remote.** Left and right stay on a row. Up from the tabs (or from the screens and the shelf when there are no
  tabs) goes to the nearer row, the second; up again goes to the top row. Down goes back the same way. The nearest
  button across is the one that takes focus.
- **Live TV** leaves the top and is always the first tile on the shelf, far left, in Beyond's violet with the Live TV
  symbol. It can't be moved or taken off, and moving another app never passes it; the saved shelf order is only the
  apps. Kids get it too.
- Same on Google TV (`HomeView.makeLightButtons`, `moveLight`, `setShelf`) and LG and Samsung (`web/home.js`
  `topButtons`, `move`, `pickShelf`): change one, change both.

## Consequences

Every button fits on any screen, with room for a few more on the second row before it needs another look. Live TV,
the button most people want, is one press from where the home screen starts. Nothing a person set is lost: the shelf
keeps its order and apps, with Live TV in front.
