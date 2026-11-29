# 0082. Shape of light: trace the couch with the remote and light up just that

- Status: Accepted
- Date: 29/11/2026
- Decided by: Kyle ("Yes please", 29/11/2026, on a projector that lights up the outline of the couch)

## Context

Kyle is looking at a small Android 11 projector (about NZ$107, 720p, no camera) and asked for projection mapping:
trace round the couch, or anything else in the room, and play glow, outline and colour effects inside or round it.
Our standing rule is that everything starts from the TV with the remote alone; the phone is an extra. Cheap projectors
are low-end Android boxes, so it has to be light. Projection mapping apps usually find the outline with a camera; this
projector has none, and most TVs don't either.

## Decision

`web/lightshape.js` is **Shape of light**, a button in the Light show's picker, on Google TV (`TableActivity`, through
the Light show), LG and Samsung.

- **Tracing with the remote.** The picture goes black and a bright cross moves with the arrows, faster while an arrow
  is held. OK puts a dot down; lines join the dots, and a faint line shows the way back to the first. Back takes the
  last dot away. OK on the first dot (it lights up amber when the cross is close enough) closes the shape. Up to 40 dots.
- **Lighting it up.** Seven effects, changed with ◀ ▶: Glow line, Running lights, Colour fill, Rainbow, Sparkles,
  Halo (light round the shape with the inside kept black, so nobody on the couch gets light in their eyes) and Sweep.
  Eight colours with ▲ ▼: Beyond's four dots drifting from one to the next, purple, lilac, amber, coral, blue, green
  and warm white. Everything outside the shape stays black, so the projector throws light only on the shape.
- **One shape, kept on this TV**, as fractions of the screen so it survives a different resolution. If the projector
  moves, *Fix my shape* opens the dots again (Back takes them away one at a time, OK puts new ones down) or *Trace a new shape* starts
  again. Nothing is sent anywhere.
- **Light on low-end hardware.** One 2D canvas, a handful of strokes and fills a frame. A TV Google TV reports as low
  power (`BeyondTable.lowPower`: Android 9 to 11, low RAM) draws at half size, at 30 frames a second, without the
  widest glow. Leaving (Home, another app, the screen off) ends it, like the Light show (ADR 0073).

## Consequences

It works on any TV, but only means something through a projector. Not yet seen through a real projector: how bright
the effects look on a grey couch, and how fine the cross needs to be at 720p, are guesses until then.

Later steps, each with its own ADR when they come: moving one dot rather than taking dots away, more than one shape,
effects that follow the Light show's music, and a phone's camera (Beyond Family) taking one photo of the projected
grid so the outline is found for you. The camera stays an extra; tracing with the remote stays the way that always works.
