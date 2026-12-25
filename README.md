# Beaver Keyboard

A small synthesizer for the browser, inspired by the OP-1: two octaves of keys, a drum
machine, a melody editor, a looper, and a beaver who listens.

![Beaver Keyboard in its dark theme, in Expert](public/beaver-keyboard-thumbnail.jpeg)

## Run it

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>. `npm run build`, `npm run lint` and `npm test` do what
they say.

## What it does

- **Three levels.** Basic is for playing: pads, beats and keys. Intermediate is for making a
  beat: the drum grid, waves and tone. Expert is for making a song: melodies, loops, the
  shape of each note and swing.
- **Loops** record what you play by hand, as notes. The beat and the melody keep running
  underneath and are not part of the take.
- **Share** copies a link that holds the beat, melody and sound, or downloads a WAV that
  repeats without a gap.
- **MIDI keyboards** work in browsers that support Web MIDI.
- Everything is saved in the browser. There is no server.

Press <kbd>?</kbd> in the app for the keyboard shortcuts.

## How it is put together

| Where | What |
| --- | --- |
| `lib/store.ts`, `lib/actions.ts` | The song and settings, and everything that changes them |
| `lib/audio/engine.ts` | Voices, drums and effects, shared by live sound and WAV export |
| `lib/audio/transport.ts` | The one clock that beat, melody and loops follow |
| `lib/audio/render.ts` | WAV export |
| `lib/share.ts` | Songs to links and back |
| `components/synthesizer/` | The interface |
| `app/globals.css` | All styles, from colour tokens to phone layouts and motion |

Two rules worth keeping:

- Sounds are scheduled on the audio clock, a little ahead of time. Never start one from a
  timer or a render.
- Keys, pads, steps and keyboard shortcuts respond without animation. Other motion stays
  at 250ms or less.
