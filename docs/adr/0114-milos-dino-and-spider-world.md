# 0114. Milo's Dino and Spider World

Date: 19/12/2026. Status: accepted. Built on ADR 0111.

## Context

Kyle asked for a dinosaur and spider world for Milo (19/12/2026), joined up with the other kids' worlds.

## Decision

`web/dinos.js`, on the world kit (ADR 0111), under Games › Let's play as "Milo's Dino and Spider World" (public
pages say Dino and Spider World). The coins are gems. Six places:

- **Fossil Dig**: a 10 by 6 patch of ground dug square by square with the arrows and OK. Every bone found earns a
  gem, a few squares hide a bonus gem, and when the last bone is found the dinosaur wakes up and roars (T-rex,
  triceratops, stegosaurus, brachiosaurus and pterodactyl in turn) and goes to live at the Dino Nest.
- **Dino Dash**: 40 seconds riding a T-rex through the jungle, OK or ▲ to jump logs and grab gems. Bumping a log
  only slows you for a moment.
- **Web Weaver**: a friendly spider spins five webs dot to dot, the arrows taking it to the next dot and the dot
  to reach glowing. Every dot can be reached from every other.
- **Dino Nest**: four eggs, ◀ ▶ to pick and OK to warm. Eggs also warm by themselves while you are away (fully in
  four minutes of the TV's clock, only ever up to just before hatching), so a hatch is always a press of yours.
  The dinos from the dig and the babies live here; Visit shows someone's nest.
- **Visit** and the **Rainbow Gate**, from the kit.

The spiders are drawn round and friendly with big eyes, nothing scary. Eight friends come as the jar fills
(three spiders and five dinosaurs). Points go to whoever is playing (`Scores.solo('dinos')`).

## Consequences

- No failing and no game over anywhere.
- All four of Kyle's kids now have a world, and the Rainbow Gate on each map lists the other three.
