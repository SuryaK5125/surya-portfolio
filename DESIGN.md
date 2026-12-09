# Design pass: "After class, golden hour"

Experimental, uncommitted design pass on the 3D desk scene.

## Brief
- Subject: Surya Kalimuthu, B.Tech IT at NIT Kurukshetra. Builds backend and distributed systems, cubes, and loves cars, games and Japanese print design (all visible on the desk and wall).
- Audience: recruiters and engineers. Job: get hired, and be remembered.
- Constraints: static hosting, no AI-generated assets, everything procedural or already licensed, keep every existing interaction.

## Concepts considered
| Concept | Anchor | Orig | Fit | Feasible | Portable (low=good) |
|---|---|---|---|---|---|
| Golden hour after class: low sun through an unseen window, pane shadows and dust only in the beams, laptop as the second light | A student's desk, used after lectures, filled with things he loves | 4 | 5 | 4 | 2 |
| Night shift terminal: room dark, lit only by the laptop and a lamp | Backend engineer | 3 | 4 | 3 | 4 |
| Speedcube timer as the clock: scene lighting follows a solve timer | Speedcuber | 5 | 3 | 2 | 1 |

Picked: golden hour. It turns the flat studio into a room with a time of day, and it carries real shadows instead of glow tricks.

## Concept card
```
Idea:        Late-afternoon sun crosses Surya's desk through a window you never see.
Metaphor:    A quiet room at 5 pm, after lectures, before the night's work.
Signature:   Window-pane light raking the wall and desk, with dust that exists only inside the beams, drifting.
Emotion:     Warm, calm, lived-in. "Someone was just here."
Motion verb: Drift, like dust in light. Slow, eased, never snapping.
Screenshot:  The three-quarter desk view with pane shadows across the posters and the laptop glowing.
```

## Art direction
- Palette:
  - Wall, smoked sage: `#7d8a84`
  - Shadow side of the room: `#3f4744`
  - Floor, charcoal: `#2b2d2c`
  - Sunlight, warm: `#ffcf98`
  - Skylight fill, cool: `#9fb3c4`
  - UI ink: `#f3eee6` on `#141615` scrims
- Type: Inter Tight (name, labels) and JetBrains Mono (meta and keys). Both OFL, self-hosted.
- Shape: square corners everywhere, 1px hairlines.
- Motion: one ease family (`cubic-bezier(.22,.61,.36,1)`), 240–600 ms for UI, and a 90 s drift for the sun.
- Post: a vignette and a warm grade as a DOM overlay, because the laptop screen is live HTML under a transparent canvas, so a WebGL composer can't sample it.
- Idle: dust motes drift and the sun's pane shadows creep slowly. Both stop under reduced motion.

## Pass 2: living golden hour, window and mug

- Window: three tall casement panes of unequal width (196, 158, 214 mm) with vertical mullions only, staggered a few mm and leaning 1.2 degrees, like an old frame. It is fixed in the room; the sun moves.
- Golden hour is permanent. Each visit picks the sun's azimuth (-4.5 to +3 degrees), elevation (-2 to +2.2 degrees), warmth (two warm whites) and intensity (95 to 104 percent). From there it wanders on non-repeating two-octave value noise (about 1 degree over minutes), and a rare thin cloud dims it by up to 15 percent and cools it slightly. Reduced motion holds the arrival state.
- Shadows: contact-hardening soft shadows (PCSS) from the sun's angular size, so contact edges stay crisp and the window bars land softly on the wall.
- Mug: charcoal-espresso stoneware, hand thrown (ripples, out of round, slight lean), dipped glaze over a raw speckled clay foot, brown break at the rim, iron spots. Black coffee a finger below the lip with a warm meniscus.
- Steam: two camera-facing sheets of domain-warped, upward-advected noise. Never loops, lit by the same window-ray test as the dust, warm and brighter when back-lit, cool grey in shade.

## Pass 3: nameplate

- Kept as the original: Courier New, white, 16px, on separate content-width black boxes that grow with the typewriter reveal (style.css). Three redesigns were tried (film subtitle, terminal, spec sheet) and set aside in favour of the original look.
