# Audio

One shared Web Audio context plays every sound in the room and on the laptop's desktop
(`src/Application/Audio/AudioManager.ts`). Most cues are synthesised in code
(`src/Application/Audio/AudioSources.ts`); four are short recordings in `static/sounds/`.

## When sound plays

- **Default on, after a real gesture.** Nothing is created while the page loads or the camera flies
  in. The first trusted click, tap or key press creates and resumes the context, silently. The
  bottom-right **Sound** button turns it off (and back on); that choice holds until the page is left.
- Every cue needs a trusted input event, except the passing Star Destroyer, which can follow a
  hover and only plays if sound is already running.
- Requests while the context is suspended or the tab is hidden are dropped, never queued. Hiding the
  tab stops current sounds; leaving the page silences everything and waits for a new gesture.
- The laptop's desktop (a same-origin iframe) asks for its cues by `postMessage`; only its own
  frame, three cue names (`tap`, `dismiss`, `xp`) and an active user activation are accepted.
- At most four voices at once, one new cue per 60 ms; reversing a drawer stops its earlier slide.

## Cues

| Cue | Source | Trigger |
|---|---|---|
| `tap`, `dismiss` | Synth: short sine ticks | Buttons in the room and on the desktop; window close |
| `drawer-open`, `drawer-close` | Synth: filtered noise slide | A drawer actually opening or closing |
| `typewriter` | Synth | Resident Evil 4 poster |
| `flyover` | Synth: low rumble | Star Destroyer poster (click or hover) |
| `wind` | Synth: soft air and leaf crackle | Ghost of Tsushima poster |
| `hum` | Synth: low hum | 911 poster / kyber crystal niche |
| rain loop | Synth | Weather app set to Rain |
| `engine` | `porsche-start.mp3` (synth fallback until it loads) | LEGO Porsche headlights coming on |
| `brew` | `coffee-brew.mp3` | Double-click on an empty mug |
| `xp` | `mc-xp.mp3` | Switching the desktop to its Minecraft theme |
| `drink` | `mc-drink.mp3` | Clicking the mug while the Minecraft theme is on |

Recording-only cues (`brew`, `xp`, `drink`) stay silent until their file has loaded. Sources and
licences of the recordings are in [ASSETS.md](ASSETS.md). **The two Minecraft sounds are Mojang's and
not licensed: replace or remove them before any public deploy.**

## Levels

- The four recordings are loudness-normalised to about −20 LUFS (mono, 96 kbps, metadata
  stripped); the untouched originals are kept, untracked, in `assets-source/sounds/pre-normalize/`.
- `TRIM` in `AudioManager.ts` then sets each cue's level so they land close together: each cue was
  rendered offline and measured by its loudest 300 ms window. Feature cues aim for about −26 dBFS
  before the master gain (0.55), the rain loop sits a little under that, and UI ticks stay quiet.
- Listening level is still device-dependent and has not been checked by ear on many speakers.

## Checks

`node tools/check-audio.js` (also part of `npm test`) exercises the real manager and synth recipes
with a mock audio context: the lazy context, default-on via the first trusted gesture, muting and the
mute/resume race, suspension, visibility, voice and rate limits, node cleanup and the desktop bridge's
validation.
