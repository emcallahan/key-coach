# Key Coach

A beginner keyboard practice app that runs in the browser. Pick a song, and it lights up the key to play, shows the note on a staff with its letter name, and listens through your phone or computer mic to check each note you play.

## Modes

- **Practice**: waits on each note. Right notes turn green, wrong ones turn red with a hint like "E is one white key to the left."
- **Free play**: lights up and names whatever key you play. Handy for finding middle C.
- **Check a recording**: grades a voice memo or video of you playing the song and lists the spots to work on.

Turn your phone sideways for a big-keyboard layout that fills the screen with two-plus octaves. The full-screen button hides the browser bars on Android; on iPhone, add the page to your Home Screen to get the same effect. The screen stays awake while it's listening.

Built-in songs are public-domain tunes. Add your own by typing notes (`E4 D4 C4:2`, where C4 is middle C) or importing a MIDI file.

## How it hears notes

Everything runs locally in the page, with no server and no sign-up. The mic signal is downsampled to 16 kHz. A new note is detected from a spike in spectral flux (new energy appearing across the spectrum) or a jump in loudness from quiet, which catches fast and overlapping playing, including repeated notes. The note's pitch is read from the energy that appeared since the key strike, by matching harmonic patterns, so notes still ringing underneath don't confuse it. YIN pitch detection drives the live "Hearing" readout. One note at a time, so melodies work and chords don't.

The mic needs the page served over https (GitHub Pages works) or opened as a local file in Chrome.

## Development

`index.html` is generated. Edit the files in `src/`, then run:

```
python3 build.py              # writes index.html
node test/test_core.js        # pitch detection tests on synthetic piano audio
node test/make_media.js       # test WAVs and a MIDI file for the browser test
python3 test/ui.py            # drives the page in headless Chrome with a fake mic (needs playwright)
```
