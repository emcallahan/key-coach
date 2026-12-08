# Key Coach

A beginner keyboard practice app that runs in the browser. Pick a song, and it lights up the key to play, shows the note on a staff with its letter name, and listens through your phone or computer mic to check each note you play.

## Modes

- **Practice**: waits on each note. Right notes turn green, wrong ones turn red with a hint like "E is one white key to the left."
- **Free play**: lights up and names whatever key you play. Handy for finding middle C.
- **Check a recording**: grades a voice memo or video of you playing the song and lists the spots to work on.
- **Progress**: practice streak, minutes per day for the last two weeks, and each song's recent scores.

Practice has two styles. **Wait for me** waits on each note. **Play along** moves at the speed you set after a four-beat count-in and scores each note as on time, early, late or missed, with your average timing at the end. In either style, **Loop a part** repeats just the notes you pick.

Feedback goes to [GitHub Issues](https://github.com/emcallahan/key-coach/issues); the link in Settings fills in your browser and screen size.

Turn your phone sideways for a big-keyboard layout that fills the screen with two-plus octaves. The full-screen button hides the browser bars on Android; on iPhone, add the page to your Home Screen to get the same effect. The screen stays awake while it's listening.

The staff switches between treble clef, bass clef and the grand staff (both together) depending on the song's range, or you can pick one in Settings. A Bass clef group has note-finding drills and left-hand versions of the easy songs.

Built-in songs are public-domain tunes. Add your own by typing notes (`E4 D4 C4:2`, where C4 is middle C) or importing a MIDI file.

## Privacy

Everything happens in your browser. The microphone sound is analyzed on your device and never recorded or uploaded, and your songs, scores and settings are kept in your browser's local storage. There are no accounts, cookies, analytics or third-party requests; even the fonts are served from this repo. Settings has a backup button to download or copy your songs and scores.

## First run and setup

New visitors get a three-step intro, then a sound check: play middle C three times and Key Coach confirms it can hear the keyboard and sets the mic sensitivity. If the mic can't start, it explains why for that platform, including links opened inside social apps' built-in browsers, which usually can't use the mic. After the first visit it works offline.

## How it hears notes

Everything runs locally in the page, with no server and no sign-up. The mic signal is downsampled to 16 kHz. A new note starts at a jump in loudness from quiet or a spike in spectral flux, measured against the last few frames so echoes and the wobble of a ringing note don't count. The note's pitch is read from the energy that appeared since the key strike, by matching harmonic patterns, and only sounds with a clear pitch are accepted. Overtones of a note that's still ringing are ignored unless most of what's sounding is new. One note at a time, so melodies work and chords don't.

The mic needs the page served over https (GitHub Pages works) or opened as a local file in Chrome.

## Development

`index.html` is generated. Edit the files in `src/`, then run:

```
python3 build.py              # writes index.html
node test/test_core.js        # pitch detection tests on synthetic piano audio
node test/realistic_test.js   # piano with string beating and room echo, plus clicks and thumps in the silences
node test/fast_test.js        # 4 to 9 notes a second, detached, legato and pedal
node test/make_media.js       # test WAVs and a MIDI file for the browser test
python3 test/ui.py            # drives the page in headless Chrome with a fake mic (needs playwright)
```
