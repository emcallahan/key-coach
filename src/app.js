{
const $ = id => document.getElementById(id);
const store = {
  get(k, d){ try { const v = localStorage.getItem('kc.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v){ try { localStorage.setItem('kc.' + k, JSON.stringify(v)); } catch (e) {} }
};
const settings = Object.assign({anyOct: true, letters: true, blackNames: false, sens: 7, tempo: 90, clef: 'auto', style: 'wait', paTempo: 60, repeat: false, demo: false}, store.get('settings', {}));
let history = store.get('history', []), days = store.get('days', {});
const BUILD = '__BUILD__';
let custom = store.get('songs', []);
let best = store.get('best', {});

const BUILTIN = [
  {id: 'nf5', group: 'Start here', title: 'Note finder: C to G', blurb: 'Random notes on the five white keys from middle C', pool: [60, 62, 64, 65, 67], len: 12},
  {id: 'nf8', group: 'Start here', title: 'Note finder: one octave', blurb: 'Random white keys from middle C up to the next C', pool: [60, 62, 64, 65, 67, 69, 71, 72], len: 16},
  {id: 'scale', group: 'Start here', title: 'C major scale', blurb: 'Up and back down, white keys only', src: 'C4 D4 E4 F4 G4 A4 B4 C5:2 C5 B4 A4 G4 F4 E4 D4 C4:2'},
  {id: 'five', group: 'Start here', title: 'Five-finger warm-up', blurb: 'Thumb on middle C, one finger per key', src: 'C4 D4 E4 F4 G4:2 G4 F4 E4 D4 C4:2 C4 E4 G4:2 G4 E4 C4:2'},
  {id: 'hcb', group: 'Start here', title: 'Hot Cross Buns', blurb: 'Uses 3 keys', src: 'E4 D4 C4:2 E4 D4 C4:2 C4:0.5 C4:0.5 C4:0.5 C4:0.5 D4:0.5 D4:0.5 D4:0.5 D4:0.5 E4 D4 C4:2'},
  {id: 'mary', group: 'Start here', title: 'Mary Had a Little Lamb', blurb: 'Uses 4 keys', src: 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4'},
  {id: 'twinkle', group: 'Easy songs', title: 'Twinkle, Twinkle, Little Star', blurb: 'Uses 6 keys', src: 'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2'},
  {id: 'frere', group: 'Easy songs', title: 'Frère Jacques', blurb: 'Dips below middle C at the end', src: 'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 C4 G3 C4:2 C4 G3 C4:2'},
  {id: 'ode', group: 'Easy songs', title: 'Ode to Joy', blurb: 'Beethoven', src: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2 D4 D4 E4 C4 D4 E4:0.5 F4:0.5 E4 C4 D4 E4:0.5 F4:0.5 E4 D4 C4 D4 G3:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2'},
  {id: 'row', group: 'Easy songs', title: 'Row, Row, Row Your Boat', blurb: 'Climbs to high C', src: 'C4:1.5 C4:1.5 C4 D4:0.5 E4:1.5 E4 D4:0.5 E4 F4:0.5 G4:3 C5:0.5 C5:0.5 C5:0.5 G4:0.5 G4:0.5 G4:0.5 E4:0.5 E4:0.5 E4:0.5 C4:0.5 C4:0.5 C4:0.5 G4 F4:0.5 E4 D4:0.5 C4:3'},
  {id: 'saints', group: 'Easy songs', title: 'When the Saints Go Marching In', blurb: 'Uses 5 keys', src: 'C4 E4 F4 G4:4 C4 E4 F4 G4:4 C4 E4 F4 G4:2 E4:2 C4:2 E4:2 D4:4 E4 E4 D4 C4:3 C4 E4:2 G4:2 G4 F4:3 E4 F4 G4:2 E4:2 C4:2 D4:2 C4:4'},
  {id: 'lightly', group: 'Easy songs', title: 'Lightly Row', blurb: 'Classic first-lesson tune, 5 keys', src: 'G4 E4 E4:2 F4 D4 D4:2 C4 D4 E4 F4 G4 G4 G4:2 G4 E4 E4:2 F4 D4 D4:2 C4 E4 G4 G4 C4:4 D4 D4 D4 D4 D4 E4 F4:2 E4 E4 E4 E4 E4 F4 G4:2 G4 E4 E4:2 F4 D4 D4:2 C4 E4 G4 G4 C4:4'},
  {id: 'london', group: 'Easy songs', title: 'London Bridge', blurb: 'Uses 5 keys', src: 'G4:1.5 A4:0.5 G4 F4 E4 F4 G4:2 D4 E4 F4:2 E4 F4 G4:2 G4:1.5 A4:0.5 G4 F4 E4 F4 G4:2 D4:2 G4:2 E4 C4:3'},
  {id: 'korobeiniki', group: 'Easy songs', title: 'Korobeiniki (the Tetris theme)', blurb: 'Russian folk song, all white keys', src: 'E5 B4:0.5 C5:0.5 D5 C5:0.5 B4:0.5 A4 A4:0.5 C5:0.5 E5 D5:0.5 C5:0.5 B4:1.5 C5:0.5 D5 E5 C5 A4 A4:2 D5:1.5 F5:0.5 A5 G5:0.5 F5:0.5 E5:1.5 C5:0.5 E5 D5:0.5 C5:0.5 B4 B4:0.5 C5:0.5 D5 E5 C5 A4 A4:2'},
  {id: 'jingle', group: 'Holiday', title: 'Jingle Bells', blurb: 'The chorus', src: 'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:0.5 E4:4 F4 F4 F4:1.5 F4:0.5 F4 E4 E4 E4:0.5 E4:0.5 E4 D4 D4 E4 D4:2 G4:2 E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:0.5 E4:4 F4 F4 F4:1.5 F4:0.5 F4 E4 E4 E4:0.5 E4:0.5 G4 G4 F4 D4 C4:4'},
  {id: 'wish', group: 'Holiday', title: 'We Wish You a Merry Christmas', blurb: 'Reaches up to F above high C', src: 'G4 C5 C5:0.5 D5:0.5 C5:0.5 B4:0.5 A4 A4 A4 D5 D5:0.5 E5:0.5 D5:0.5 C5:0.5 B4 G4 G4 E5 E5:0.5 F5:0.5 E5:0.5 D5:0.5 C5 A4 G4:0.5 G4:0.5 A4 D5 B4 C5:2'},
  {id: 'silent', group: 'Holiday', title: 'Silent Night', blurb: 'Slow and pretty, wider range', src: 'G4:1.5 A4:0.5 G4 E4:3 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3 A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 F5:1.5 D5:0.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:0.5 D4 C4:3'},
  {id: 'deck', group: 'Holiday', title: 'Deck the Halls', blurb: 'One black key near the end', src: 'G4:1.5 F4:0.5 E4 D4 C4 D4 E4 C4 D4:0.5 E4:0.5 F4:0.5 D4:0.5 E4:1.5 D4:0.5 C4 B3 C4:2 G4:1.5 F4:0.5 E4 D4 C4 D4 E4 C4 D4:0.5 E4:0.5 F4:0.5 D4:0.5 E4:1.5 D4:0.5 C4 B3 C4:2 D4:1.5 E4:0.5 F4 D4 E4:1.5 F4:0.5 G4 D4 E4:0.5 F#4:0.5 G4 A4:0.5 B4:0.5 C5 B4 A4 G4:2 G4:1.5 F4:0.5 E4 D4 C4 D4 E4 C4 A4:0.5 A4:0.5 A4:0.5 A4:0.5 G4:1.5 F4:0.5 E4 D4 C4:2'},
  {id: 'carol', group: 'Holiday', title: 'Carol of the Bells (opening)', blurb: 'The four-note bell pattern, in A minor', src: 'C5 B4:0.5 C5:0.5 A4 C5 B4:0.5 C5:0.5 A4 C5 B4:0.5 C5:0.5 A4 C5 B4:0.5 C5:0.5 A4 E5 D5:0.5 E5:0.5 C5 E5 D5:0.5 E5:0.5 C5 E5 D5:0.5 E5:0.5 C5 E5 D5:0.5 E5:0.5 C5 C5 B4:0.5 C5:0.5 A4 C5 B4:0.5 C5:0.5 A4 C5 B4:0.5 C5:0.5 A4 C5 B4:0.5 C5:0.5 A4:3'},
  {id: 'auld', group: 'Holiday', title: 'Auld Lang Syne', blurb: 'For New Year’s Eve', src: 'G3 C4:1.5 C4:0.5 C4 E4 D4:1.5 C4:0.5 D4 E4 C4:1.5 C4:0.5 E4 G4 A4:3 A4 G4:1.5 E4:0.5 E4 C4 D4:1.5 C4:0.5 D4 E4 C4:1.5 A3:0.5 A3 G3 C4:3'},
  {id: 'grace', group: 'Classics', title: 'Amazing Grace', blurb: 'Slow and simple, dips below middle C', src: 'G3 C4:2 E4:0.5 C4:0.5 E4:2 D4 C4:2 A3 G3:2 G3 C4:2 E4:0.5 C4:0.5 E4:2 D4 G4:2 E4 G4:2 E4:0.5 C4:0.5 E4:2 D4 C4:2 A3 G3:2 G3 C4:2 E4:0.5 C4:0.5 E4:2 D4 C4:3'},
  {id: 'brahms', group: 'Classics', title: 'Brahms’ Lullaby', blurb: 'Gentle, white keys only', src: 'E4:0.5 E4:0.5 G4:2 E4:0.5 E4:0.5 G4:2 E4:0.5 G4:0.5 C5 B4:1.5 A4:0.5 A4 G4 D4:0.5 E4:0.5 F4 D4 D4:0.5 E4:0.5 F4:2 D4:0.5 F4:0.5 B4 A4 G4 B4 C5:2 C4:0.5 C4:0.5 C5:2 A4:0.5 F4:0.5 G4:2 E4:0.5 C4:0.5 F4 G4 A4 G4:2 C4:0.5 C4:0.5 C5:2 A4:0.5 F4:0.5 G4:2 E4:0.5 C4:0.5 F4 E4 D4 C4:2'},
  {id: 'greensleeves', group: 'Classics', title: 'Greensleeves', blurb: 'Moody and minor, a few black keys', src: 'A4 C5:2 D5 E5:1.5 F5:0.5 E5 D5:2 B4 G4:1.5 A4:0.5 B4 C5:2 A4 A4:1.5 G#4:0.5 A4 B4:2 G#4 E4:2 A4 C5:2 D5 E5:1.5 F5:0.5 E5 D5:2 B4 G4:1.5 A4:0.5 B4 C5:1.5 B4:0.5 A4 G#4:1.5 F#4:0.5 G#4 A4:3 G5:3 G5:1.5 F#5:0.5 E5 D5:2 B4 G4:1.5 A4:0.5 B4 C5:2 A4 A4:1.5 G#4:0.5 A4 B4:2 G#4 E4:3 G5:3 G5:1.5 F#5:0.5 E5 D5:2 B4 G4:1.5 A4:0.5 B4 C5:1.5 B4:0.5 A4 G#4:1.5 F#4:0.5 G#4 A4:3'},
  {id: 'minuet', group: 'Classics', title: 'Minuet in G (first half)', blurb: 'Bach notebook piece, uses F♯', src: 'D5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5 G4 G4 E5 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5 G4 G4 C5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 B4 C5:0.5 B4:0.5 A4:0.5 G4:0.5 F#4 G4:0.5 A4:0.5 B4:0.5 G4:0.5 A4:3 D5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5 G4 G4 E5 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5 G4 G4 C5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 B4 C5:0.5 B4:0.5 A4:0.5 G4:0.5 A4 B4:0.5 A4:0.5 G4:0.5 F#4:0.5 G4:3'},
  {id: 'prelude', group: 'Classics', title: 'Prelude in C (opening)', blurb: 'Bach, flowing broken chords', src: 'C4:0.5 E4:0.5 G4:0.5 C5:0.5 E5:0.5 G4:0.5 C5:0.5 E5:0.5 C4:0.5 E4:0.5 G4:0.5 C5:0.5 E5:0.5 G4:0.5 C5:0.5 E5:0.5 C4:0.5 D4:0.5 A4:0.5 D5:0.5 F5:0.5 A4:0.5 D5:0.5 F5:0.5 C4:0.5 D4:0.5 A4:0.5 D5:0.5 F5:0.5 A4:0.5 D5:0.5 F5:0.5 B3:0.5 D4:0.5 G4:0.5 D5:0.5 F5:0.5 G4:0.5 D5:0.5 F5:0.5 B3:0.5 D4:0.5 G4:0.5 D5:0.5 F5:0.5 G4:0.5 D5:0.5 F5:0.5 C4:0.5 E4:0.5 G4:0.5 C5:0.5 E5:0.5 G4:0.5 C5:0.5 E5:0.5 C4:0.5 E4:0.5 G4:0.5 C5:0.5 E5:0.5 G4:0.5 C5:0.5 E5:0.5 C4:0.5 E4:0.5 A4:0.5 E5:0.5 A5:0.5 A4:0.5 E5:0.5 A5:0.5 C4:0.5 E4:0.5 A4:0.5 E5:0.5 A5:0.5 A4:0.5 E5:0.5 A5:0.5 C4:0.5 D4:0.5 F#4:0.5 A4:0.5 D5:0.5 F#4:0.5 A4:0.5 D5:0.5 C4:0.5 D4:0.5 F#4:0.5 A4:0.5 D5:0.5 F#4:0.5 A4:0.5 D5:0.5 B3:0.5 D4:0.5 G4:0.5 D5:0.5 G5:0.5 G4:0.5 D5:0.5 G5:0.5 B3:0.5 D4:0.5 G4:0.5 D5:0.5 G5:0.5 G4:0.5 D5:0.5 G5:0.5 B3:0.5 C4:0.5 E4:0.5 G4:0.5 C5:0.5 E4:0.5 G4:0.5 C5:0.5 B3:0.5 C4:0.5 E4:0.5 G4:0.5 C5:0.5 E4:0.5 G4:0.5 C5:0.5'},
  {id: 'entertainer', group: 'Classics', title: 'The Entertainer (opening)', blurb: 'Scott Joplin, ragtime with black keys', src: 'D4:0.5 D#4:0.5 E4:0.5 C5 E4:0.5 C5 E4:0.5 C5:2.5 C5:0.5 D5:0.5 D#5:0.5 E5:0.5 C5:0.5 D5:0.5 E5 B4:0.5 D5 C5:2 D4:0.5 D#4:0.5 E4:0.5 C5 E4:0.5 C5 E4:0.5 C5:2.5 A4:0.5 G4:0.5 F#4:0.5 A4:0.5 C5:0.5 E5 D5:0.5 C5:0.5 A4:0.5 D5:2.5'},
  {id: 'bday', group: 'Stretch', title: 'Happy Birthday', blurb: 'Starts below middle C', src: 'G3:0.75 G3:0.25 A3 G3 C4 B3:2 G3:0.75 G3:0.25 A3 G3 D4 C4:2 G3:0.75 G3:0.25 G4 E4 C4 B3 A3:2 F4:0.75 F4:0.25 E4 C4 D4 C4:2'},
  {id: 'elise', group: 'Stretch', title: 'Für Elise (opening)', blurb: 'Beethoven, uses two black keys', src: 'E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 A4:1.5 C4:0.5 E4:0.5 A4:0.5 B4:1.5 E4:0.5 G#4:0.5 B4:0.5 C5:1.5 E4:0.5 E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 A4:1.5 C4:0.5 E4:0.5 A4:0.5 B4:1.5 E4:0.5 C5:0.5 B4:0.5 A4:3'}
];
{
  const srcOf = id => BUILTIN.find(s => s.id === id).src;
  const octDown = src => notesToText(parseNotes(src).notes.map(n => Object.assign({}, n, {o: n.o - 1, midi: n.midi - 12})));
  BUILTIN.splice(BUILTIN.findIndex(s => s.id === 'twinkle'), 0,
    {id: 'nfb5', group: 'Bass clef', title: 'Note finder: bass C to G', blurb: 'Random notes on the five white keys from the C below middle C', pool: [48, 50, 52, 53, 55], len: 12},
    {id: 'nfb8', group: 'Bass clef', title: 'Note finder: bass octave', blurb: 'Random white keys from low C up to middle C', pool: [48, 50, 52, 53, 55, 57, 59, 60], len: 16},
    {id: 'nfgs', group: 'Bass clef', title: 'Note finder: both clefs', blurb: 'Random white keys from low C to high C on the grand staff', pool: [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72], len: 20},
    {id: 'lh-scale', group: 'Bass clef', title: 'Left hand: C major scale', blurb: 'One octave below middle C', src: octDown(srcOf('scale'))},
    {id: 'lh-five', group: 'Bass clef', title: 'Left hand: five-finger warm-up', blurb: 'Pinky on low C', src: octDown(srcOf('five'))},
    {id: 'lh-mary', group: 'Bass clef', title: 'Left hand: Mary Had a Little Lamb', blurb: 'An octave lower than usual', src: octDown(srcOf('mary'))},
    {id: 'lh-ode', group: 'Bass clef', title: 'Left hand: Ode to Joy', blurb: 'Reaches down to the bottom line, G', src: octDown(srcOf('ode'))});
}
const allSongs = () => BUILTIN.concat(custom.map(c => Object.assign({group: 'My songs', custom: true}, c)));

const pcOf = m => ((m % 12) + 12) % 12;
const pcEq = (a, b) => pcOf(a) === pcOf(b);
const letterOf = n => LETTERS[n.l] + (n.a > 0 ? '♯' : n.a < 0 ? '♭' : '');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

/* ---------- state ---------- */
const startTip = 'Tap Start listening, then play the blue key.';
let mode = 'practice', song = null, notes = [], pos = 0, tries = [], marks = [], slips = 0, t0 = 0, done = false;
let clef = 'treble', freeHist = [], lastHeard = null, checkMarks = null;
let style = settings.style === 'along' ? 'along' : 'wait', pa = null, paRaf = 0, loop = null, loopSel = null;
let kbLo = 60, kbHi = 72, keyEls = {};

/* ---------- audio out ---------- */
let ac = null, master = null, voices = [], playing = false, playTimers = [], mutedUntil = 0;
function ensureAudio(){
  if (!ac){
    const AC = window.AudioContext || window.webkitAudioContext;
    ac = new AC(); master = ac.createGain(); master.gain.value = 0.7; master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
function tone(m, when, dur){
  const f = 440 * Math.pow(2, (m - 69) / 12), end = when + Math.max(0.45, dur) + 0.5;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(0.32, when + 0.006);
  g.gain.exponentialRampToValueAtTime(0.11, when + 0.25);
  g.gain.exponentialRampToValueAtTime(0.0006, end);
  const o1 = ac.createOscillator(), o2 = ac.createOscillator(), g2 = ac.createGain();
  o1.type = 'triangle'; o1.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.value = 0.25;
  o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(master);
  o1.start(when); o2.start(when); o1.stop(end); o2.stop(end);
  voices.push(o1, o2); if (voices.length > 80) voices.splice(0, voices.length - 80);
  return end;
}
function playNow(m){
  try { ensureAudio(); const end = tone(m, ac.currentTime + 0.01, 0.6); mutedUntil = performance.now() + (end - ac.currentTime) * 1000 * 0.75; } catch (e) {}
}
function stopPlay(){
  playTimers.forEach(clearTimeout); playTimers = [];
  if (ac) voices.forEach(v => { try { v.stop(); } catch (e) {} });
  voices = []; playing = false; $('hearBtn').textContent = 'Hear it';
  document.querySelectorAll('#strip .chip.play').forEach(c => c.classList.remove('play'));
  mutedUntil = performance.now() + 300;
  renderKeys();
}
function playSeq(seq, onStep, tempo){
  if (playing){ stopPlay(); return; }
  if (!seq.length) return;
  try { ensureAudio(); } catch (e) { return; }
  playing = true; $('hearBtn').textContent = 'Stop';
  const spb = 60 / (tempo || settings.tempo), start = ac.currentTime + 0.12;
  let t = 0, end = 0;
  seq.forEach((n, i) => {
    end = tone(n.midi, start + t, n.b * spb);
    playTimers.push(setTimeout(() => onStep && onStep(i, n), (t + 0.12) * 1000));
    t += n.b * spb;
  });
  const total = (end - ac.currentTime) * 1000;
  mutedUntil = performance.now() + total;
  playTimers.push(setTimeout(() => { playing = false; $('hearBtn').textContent = 'Hear it'; onStep && onStep(-1); }, (t + 0.3) * 1000));
}

/* ---------- songs ---------- */
function songNotes(s){
  if (s.pool){
    const out = []; let prev = -1;
    for (let i = 0; i < s.len; i++){ let m; do { m = s.pool[Math.floor(Math.random() * s.pool.length)]; } while (m === prev); prev = m; out.push(noteFromMidi(m, 1)); }
    return out;
  }
  return parseNotes(s.src).notes;
}
function loadSong(id){
  const list = allSongs();
  song = list.find(s => s.id === id) || list.find(s => s.id === 'mary');
  notes = songNotes(song);
  clef = pickClef(notes.map(n => n.midi));
  store.set('last', song.id);
  checkMarks = null; $('ckRes').innerHTML = ''; $('ckAudio').hidden = true;
  if (typeof stopAlong === 'function') stopAlong(true);
  loop = settings.repeat && notes.length ? wholeLoop() : null; loopSel = null;
  reset();
  buildKeyboard();
  render();
}
function reset(regen){
  if (regen && song && song.pool) notes = songNotes(song);
  pos = loop ? loop.a : 0; tries = notes.map(() => 0); marks = notes.map(() => null); slips = 0; t0 = 0; done = false;
  setFb(style === 'along' ? 'Tap Start for a four-beat count-in, then play along.' : (listening ? '' : startTip), '');
}

/* ---------- keyboard ---------- */
const stageMode = () => window.innerWidth > window.innerHeight && window.innerHeight <= 560;
function kbRange(avail){
  let lo, hi;
  if (mode === 'free'){ lo = 36; hi = 84; }
  else if (!notes.length){ lo = 60; hi = 72; }
  else {
    lo = Math.min(...notes.map(n => n.midi)); hi = Math.max(...notes.map(n => n.midi));
    while (![0, 5].includes(pcOf(lo))) lo--;           // start on a C or F
    if (isBlack(hi)) hi++;
    while (![4, 11, 0].includes(pcOf(hi))) hi++;      // end on an E, B or C
    if (hi - lo < 12) hi = lo + 12;
  }
  // when there's room (sideways phone, big screens) add keys on both sides so it looks like the real keyboard
  const want = Math.floor(avail / (stageMode() ? 42 : 50));
  let w = 0; for (let m = lo; m <= hi; m++) if (!isBlack(m)) w++;
  for (let i = 0; w < want && (lo > 21 || hi < 108); i++, w++){
    if ((i % 2 === 0 && hi < 108) || lo <= 21){ hi++; while (isBlack(hi)) hi++; }
    else { lo--; while (isBlack(lo)) lo--; }
  }
  return [lo, hi];
}
function buildKeyboard(){
  const box = $('kbs'), kb = $('kb');
  const cs = getComputedStyle(box);
  const avail = (box.clientWidth || 360) - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
  [kbLo, kbHi] = kbRange(avail);
  const whites = []; for (let m = kbLo; m <= kbHi; m++) if (!isBlack(m)) whites.push(m);
  const wk = Math.max(36, Math.min(76, avail / whites.length)), bw = wk * 0.6;
  kb.style.width = (wk * whites.length) + 'px';
  let html = '';
  whites.forEach((m, i) => {
    const n = noteFromMidi(m), c = n.l === 0;
    html += `<button class="k w${m === 60 ? ' mc' : ''}" data-m="${m}" aria-label="${noteName(n)}" style="left:${i * wk}px;width:${wk}px"><span class="lbl">${LETTERS[n.l]}${c ? `<sub>${n.o}</sub>` : ''}</span></button>`;
  });
  for (let m = kbLo; m <= kbHi; m++){
    if (!isBlack(m)) continue;
    const i = whites.indexOf(m - 1); if (i < 0) continue;
    const n = noteFromMidi(m);
    html += `<button class="k b" data-m="${m}" aria-label="${noteName(n)}" style="left:${(i + 1) * wk - bw / 2}px;width:${bw}px"><span class="lbl">${letterOf(n)}</span></button>`;
  }
  kb.innerHTML = html;
  keyEls = {};
  kb.querySelectorAll('.k').forEach(el => { keyEls[+el.dataset.m] = el; });
  renderKeys();
  if (mode === 'free') centerKey(60, false);
}
function keyFor(m){
  if (keyEls[m]) return keyEls[m];
  let best = null, bd = 1e9;
  for (const k in keyEls) if (pcEq(+k, m)){ const d = Math.abs(+k - m); if (d < bd){ bd = d; best = keyEls[k]; } }
  return best;
}
function centerKey(m, smooth){
  const el = keyFor(m), box = $('kbs'); if (!el) return;
  if (box.scrollWidth <= box.clientWidth + 2) return;
  const x = el.offsetLeft + el.offsetWidth / 2 - box.clientWidth / 2;
  box.scrollTo({left: Math.max(0, x), behavior: smooth ? 'smooth' : 'auto'});
}
function renderKeys(){
  const target = (mode === 'practice' && !done && notes[pos]) ? notes[pos].midi : null;
  const nextM = (mode === 'practice' && style === 'along' && pa && pa.running && notes[pos + 1] && (!loop || pos + 1 <= loop.b)) ? notes[pos + 1].midi : null;
  for (const k in keyEls){
    const el = keyEls[k], m = +k;
    el.classList.toggle('target', m === target);
    el.classList.toggle('next', m === nextM && m !== target);
    const lbl = el.querySelector('.lbl');
    if (lbl) lbl.style.visibility = isBlack(m) ? ((settings.blackNames || m === target) ? 'visible' : 'hidden') : ((settings.letters || m === target) ? 'visible' : 'hidden');
  }
  if (target !== null) centerKey(target, true);
}
function flash(m, cls, ms){
  const el = keyFor(m); if (!el) return;
  el.classList.remove('hit', 'miss', 'on'); void el.offsetWidth; el.classList.add(cls);
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove(cls), ms || 600);
}

/* ---------- staff ---------- */
const STAVES = {treble: {ref: 30, glyph: 'treble'}, bass: {ref: 18, glyph: 'bass'}};
function pickClef(midis){
  if (settings.clef && settings.clef !== 'auto') return settings.clef;
  if (!midis.length) return 'treble';
  const lo = Math.min(...midis), hi = Math.max(...midis);
  if (lo >= 55) return 'treble';            // down to G below middle C reads fine on treble ledger lines
  if (hi <= 64) return 'bass';              // up to E above middle C reads fine on bass ledger lines
  return 'grand';
}
const currentClef = () => mode === 'free' ? (settings.clef && settings.clef !== 'auto' ? settings.clef : 'grand') : clef;
function bassClefPath(x0, yF){                // F clef drawn as a path so it lines up the same on every phone
  return `<circle class="cf" cx="${x0 + 3.4}" cy="${yF}" r="3.4"/>` +
    `<path class="cfl" d="M${x0 + 3} ${yF - 1} C${x0 + 3} ${yF - 13} ${x0 + 21} ${yF - 14} ${x0 + 21} ${yF - 1} C${x0 + 21} ${yF + 11} ${x0 + 12} ${yF + 19} ${x0 + 2} ${yF + 24}"/>` +
    `<circle class="cf" cx="${x0 + 27}" cy="${yF - 5}" r="1.9"/><circle class="cf" cx="${x0 + 27}" cy="${yF + 5}" r="1.9"/>`;
}
function staffSVG(items, emptyText){
  const kind = currentClef(), grand = kind === 'grand';
  // bottom line y for each staff in use; on the grand staff middle C sits on a ledger line between them
  const T = 92, staves = grand ? [{...STAVES.treble, base: T}, {...STAVES.bass, base: T + 90}] : [{...STAVES[kind], base: T}];
  const staffFor = n => grand ? (n.midi >= 60 ? staves[0] : staves[1]) : staves[0];
  const yOn = (st, dn) => st.base - (dn - st.ref) * 5;
  const x0 = grand ? 12 : 0;
  let top = T - 58, bottom = staves[staves.length - 1].base + 8;
  const geo = items.map((it, i) => {
    const st = staffFor(it.n), dn = it.n.o * 7 + it.n.l, y = yOn(st, dn), up = dn < st.ref + 4, stem = it.n.b < 4;
    top = Math.min(top, y - (stem && up ? 36 : 10));
    bottom = Math.max(bottom, y + (stem && !up ? 34 : 8));
    return {x: x0 + 74 + i * 48, dn, y, up, stem, st};
  });
  const labelY = Math.max(bottom + 18, staves[staves.length - 1].base + 26);
  let s = '';
  for (const st of staves){
    for (let i = 0; i < 5; i++) s += `<line class="sl" x1="${x0}" x2="360" y1="${st.base - i * 10}" y2="${st.base - i * 10}"/>`;
    s += st.glyph === 'bass' ? bassClefPath(x0 + 5, st.base - 30) : `<text class="clef" x="${x0 + 2}" y="${st.base + 6}">𝄞</text>`;
  }
  if (grand){
    const y1 = T - 40, y2 = T + 90, ym = (y1 + y2) / 2;
    s += `<line class="sl" x1="${x0}" x2="${x0}" y1="${y1}" y2="${y2}"/>`;
    s += `<path class="brace" d="M9 ${y1} C2 ${y1 + 14} 8 ${ym - 16} 1.5 ${ym} C8 ${ym + 16} 2 ${y2 - 14} 9 ${y2}"/>`;
  }
  if (!items.length && emptyText) s += `<text class="empty" x="${x0 + 70}" y="${T - 15}">${esc(emptyText)}</text>`;
  items.forEach((it, i) => {
    const n = it.n, {x, dn, y, up, stem, st} = geo[i], c = it.cls || '';
    const ledger = Lx => `<line class="ledger" x1="${x - 11}" x2="${x + 11}" y1="${yOn(st, Lx)}" y2="${yOn(st, Lx)}"/>`;
    s += `<g class="${c}">`;
    if (c.includes('cur')) s += `<circle class="halo" cx="${x}" cy="${y}" r="15"/>`;
    for (let L = st.ref - 2; L >= dn; L -= 2) s += ledger(L);
    for (let L = st.ref + 10; L <= dn; L += 2) s += ledger(L);
    if (n.a) s += `<text class="acc ${c}" x="${x - 21}" y="${y + 6}">${n.a > 0 ? '♯' : '♭'}</text>`;
    s += `<g class="nh ${c}"><ellipse class="${n.b >= 2 ? 'hollow' : ''}" cx="${x}" cy="${y}" rx="6.4" ry="4.6" transform="rotate(-20 ${x} ${y})"/>`;
    if (stem) s += up ? `<line class="stem" x1="${x + 5.8}" x2="${x + 5.8}" y1="${y - 1.5}" y2="${y - 31}"/>` : `<line class="stem" x1="${x - 5.8}" x2="${x - 5.8}" y1="${y + 1.5}" y2="${y + 31}"/>`;
    s += `</g></g><text class="nl ${c}" x="${x}" y="${labelY}">${esc(noteName(n, false))}</text>`;
  });
  const svg = $('staff');
  svg.setAttribute('viewBox', `0 ${top} 360 ${labelY + 5 - top}`);
  svg.setAttribute('aria-label', grand ? 'Grand staff, treble and bass clef' : (kind === 'bass' ? 'Bass clef staff' : 'Treble clef staff'));
  svg.classList.toggle('grand', grand);
  svg.innerHTML = s;
}

/* ---------- rendering ---------- */
function setFb(text, cls){ const el = $('fb'); el.textContent = text; el.className = 'fb' + (cls ? ' ' + cls : ''); }
function render(){
  $('songTitle').textContent = song ? song.title : '';
  $('songMeta').textContent = !song ? '' : (mode === 'practice' && pos > 0 && !done) ? `${pos} of ${notes.length}` : notes.length + ' notes';
  ['practice', 'free', 'check', 'progress'].forEach(m => $('tab-' + m).setAttribute('aria-selected', String(m === mode)));
  document.body.dataset.mode = mode;
  $('prow').hidden = mode !== 'practice';
  $('progressPanel').hidden = mode !== 'progress';
  if (mode === 'progress') renderProgress();
  $('now').hidden = mode === 'check' || mode === 'progress' || (mode === 'practice' && done);
  $('beatBar').hidden = !(mode === 'practice' && style === 'along');
  renderOptions();
  $('donePanel').hidden = !(mode === 'practice' && done);
  $('checkPanel').hidden = mode !== 'check';
  $('micBtn').hidden = mode === 'check';
  $('meter').style.display = mode === 'check' ? 'none' : '';
  $('restartBtn').textContent = mode === 'free' ? 'Clear' : (mode === 'practice' && style === 'along') ? (pa && pa.running ? 'Stop' : 'Start') : 'Restart';
  $('restartBtn').classList.toggle('primary', mode === 'practice' && style === 'along' && !(pa && pa.running));
  $('restartBtn').classList.toggle('ghost', !(mode === 'practice' && style === 'along'));
  $('restartBtn').hidden = mode === 'check';
  $('ckSong').textContent = song ? song.title : '';
  renderStrip(); renderNow(); renderKeys();
}
const CHIP_SAYS = {ok: ', right first try', slip: ', right after a wrong note', bad: ', wrong note', miss: ', not heard', cur: ', play this next'};
const CHIP_SAYS_ALONG = {ok: ', on time', slip: ', right note but off the beat', miss: ', missed', cur: ', playing now'};
function chipHTML(n, cls, i, extra){
  const says = (mode === 'practice' && style === 'along' ? CHIP_SAYS_ALONG : CHIP_SAYS)[cls] || '';
  return `<button class="chip ${cls}${extra || ''}" data-i="${i}" aria-label="${esc(noteName(n))}${says}">${esc(letterOf(n))}<sub>${n.o}</sub></button>`;
}
function renderStrip(){
  const st = $('strip');
  if (mode === 'free'){
    st.innerHTML = freeHist.length ? freeHist.map((n, i) => chipHTML(n, i === freeHist.length - 1 ? 'cur' : '', i)).join('') : '<span class="mute" style="padding:8px 2px">Notes you play show up here.</span>';
    st.scrollLeft = st.scrollWidth;
    return;
  }
  if (mode === 'check'){
    st.innerHTML = notes.map((n, i) => chipHTML(n, checkMarks ? ({ok: 'ok', wrong: 'bad', missed: 'miss'}[checkMarks[i].s]) : '', i)).join('');
    return;
  }
  st.innerHTML = notes.map((n, i) => chipHTML(n, i === pos && !done && (style === 'wait' || (pa && pa.running)) ? 'cur' : (marks[i] || ''), i,
    (loop && (i < loop.a || i > loop.b) ? ' out' : '') + (loopSel && loopSel.a === i ? ' sel' : ''))).join('');
  const cur = st.children[pos];
  if (cur) st.scrollLeft = Math.max(0, cur.offsetLeft - st.clientWidth / 2 + cur.offsetWidth / 2);
}
function renderNow(){
  const big = $('bigNote');
  if (mode === 'free'){
    const n = lastHeard;
    big.className = 'bignote' + (n ? '' : ' idle');
    $('bigLetter').textContent = n ? letterOf(n) : '?';
    $('bigSub').textContent = n ? noteName(n) : 'play a key';
    $('where').textContent = n ? '' : 'Play any key and it lights up here with its name and its spot on the staff.';
    staffSVG(freeHist.slice(-6).map((h, i, a) => ({n: h, cls: i === a.length - 1 ? 'cur' : 'dim'})), 'Waiting for a note…');
    return;
  }
  if (mode !== 'practice' || !notes.length) return;
  if (done){ return; }
  const n = notes[pos];
  big.className = 'bignote';
  $('bigLetter').textContent = letterOf(n);
  $('bigSub').textContent = noteName(n) + (isBlack(n.midi) ? ' · black key' : ' · white key');
  $('where').textContent = '';
  const lo = loop ? loop.a : 0, hi = loop ? loop.b : notes.length - 1;
  const from = Math.max(lo, pos - 1), items = [];
  for (let i = from; i <= Math.min(hi, from + 5); i++) items.push({n: notes[i], cls: i === pos ? 'cur' : i < pos ? 'dim' : ''});
  staffSVG(items);
}

/* ---------- playing ---------- */
function hint(m, n){
  const target = n.midi; let p = m;
  if (settings.anyOct){ while (p - target > 6) p -= 12; while (target - p > 6) p += 12; }
  const heard = midiName(m, false);
  if (pcEq(p, target)) return `That was ${midiName(m)}. Right letter, wrong octave: play the ${noteName(n)} lit up on screen, ${m > target ? 'further left' : 'further right'}.`;
  const dir = target > p ? 'right' : 'left';
  let how;
  if (!isBlack(target) && !isBlack(p)){
    let k = 0; for (let x = Math.min(p, target) + 1; x <= Math.max(p, target); x++) if (!isBlack(x)) k++;
    how = `${k === 1 ? 'one' : k} white key${k > 1 ? 's' : ''} to the ${dir}`;
  } else if (Math.abs(target - p) === 1) how = `the very next key to the ${dir}`;
  else how = `a little to the ${dir}`;
  return `That was ${heard}. ${letterOf(n)} is ${how}.`;
}
function onNote(m, fromTouch, t){
  addPracticeTime();
  if (mode === 'practice' && style === 'along'){ alongNote(m, t || performance.now() / 1000); return; }
  if (mode === 'free'){
    lastHeard = noteFromMidi(m); freeHist.push(lastHeard); if (freeHist.length > 60) freeHist.shift();
    flash(m, 'on', 700); if (!fromTouch) centerKey(m, true);
    renderStrip(); renderNow();
    return;
  }
  if (mode !== 'practice' || done || !notes.length) return;
  if (!t0) t0 = performance.now();
  const n = notes[pos], right = settings.anyOct ? pcEq(m, n.midi) : m === n.midi;
  if (right){
    marks[pos] = tries[pos] ? 'slip' : 'ok';
    flash(n.midi, 'hit', 500);
    let msg = `Yes! That's ${letterOf(n)}.`;
    if (m !== n.midi) msg += ` (You played it ${m > n.midi ? 'an octave higher' : 'an octave lower'}, which counts.)`;
    setFb(msg, 'ok');
    pos++;
    if (loop && pos > loop.b){ loopPassDone(); return; }
    if (pos >= notes.length) finish();
    render();
  } else {
    tries[pos]++; slips++;
    flash(m, 'miss', 700);
    setFb(hint(m, n), 'bad');
  }
}
function finish(){
  done = true;
  $('dTitle').textContent = 'Song complete'; $('tempoAdjBtn').hidden = true;
  const clean = marks.filter(x => x === 'ok').length, pct = Math.round(clean / notes.length * 100);
  const secs = Math.round((performance.now() - t0) / 1000), prev = best[song.id];
  if (prev === undefined || pct > prev){ best[song.id] = pct; store.set('best', best); }
  $('dScore').innerHTML = `${pct}%<small>right on the first try</small>`;
  const time = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
  $('dDetail').textContent = `${clean} of ${notes.length} notes clean · ${slips} wrong ${slips === 1 ? 'note' : 'notes'} along the way · ${time}` +
    (prev !== undefined ? (pct > prev ? ` · new best (was ${prev}%)` : ` · best ${prev}%`) : '');
  logRun({id: song.id, title: song.title, mode: 'wait', pct, n: notes.length, secs});
  chime();
}
function chime(){ setTimeout(() => { try { ensureAudio(); [0, 4, 7, 12].forEach((d, i) => tone(72 + d, ac.currentTime + i * 0.09, 0.3)); mutedUntil = performance.now() + 1200; } catch (e) {} }, 250); }

/* ---------- loops ---------- */
const wholeLoop = () => ({a: 0, b: notes.length - 1, passes: 0, cleanRun: 0, auto: true});
const isWhole = () => loop && loop.a === 0 && loop.b === notes.length - 1;
function setRepeat(on){
  settings.repeat = on; store.set('settings', settings);
  if (on && !loop){ loop = wholeLoop(); setFb(style === 'along' ? 'Song on repeat. Tap Start to play.' : 'Song on repeat. It starts over each time you finish.', ''); }
  if (!on && loop && loop.auto){ loop = null; setFb('', ''); }
  render();
}
function setLoop(a, b){
  if (a > b) [a, b] = [b, a];
  stopAlong(true);
  loop = {a, b, passes: 0, cleanRun: 0}; loopSel = null;
  reset();
  const whole = a === 0 && b === notes.length - 1;
  setFb(style === 'along' ? 'Tap Start to play the looped part.' : whole ? 'Looping the whole song. Start on the blue key.' : `Looping notes ${a + 1} to ${b + 1}. Start on the blue key.`, '');
  render();
  if (style === 'wait') listenFirst();
}
function clearLoop(){ stopAlong(true); loop = settings.repeat ? wholeLoop() : null; loopSel = null; reset(); render(); }
function loopPassDone(){
  loop.passes++;
  const whole = isWhole(), len = loop.b - loop.a + 1;
  let cleanN = 0;
  for (let i = loop.a; i <= loop.b; i++){ if (marks[i] === 'ok') cleanN++; marks[i] = null; tries[i] = 0; }
  const clean = cleanN === len;
  loop.cleanRun = clean ? loop.cleanRun + 1 : 0;
  let msg;
  if (whole){
    const pct = Math.round(cleanN / len * 100), prev = best[song.id];
    if (prev === undefined || pct > prev){ best[song.id] = pct; store.set('best', best); }
    logRun({id: song.id, title: song.title, mode: 'wait', pct, n: len, secs: t0 ? Math.round((performance.now() - t0) / 1000) : 0});
    msg = clean ? `Clean run! ${loop.cleanRun} in a row. Again from the top.` : `Run ${loop.passes} done: ${pct}% right first try. Again from the top.`;
    if (song.pool){ notes = songNotes(song); marks = notes.map(() => null); tries = notes.map(() => 0); loop.b = notes.length - 1; }
  } else {
    msg = clean ? `Clean pass! ${loop.cleanRun} in a row.` : `Pass ${loop.passes} done. Again from the start of the loop.`;
    if (loop.cleanRun >= 3) msg += ' You’ve got this part. Stop looping, or pick a bigger part.';
  }
  t0 = 0; slips = 0;
  pos = loop.a;
  setFb(msg, 'ok');
  render();
}
function renderOptions(){
  $('styleWait').setAttribute('aria-checked', String(style === 'wait'));
  $('styleAlong').setAttribute('aria-checked', String(style === 'along'));
  $('speedBox').hidden = style !== 'along';
  $('paTempo').value = settings.paTempo; $('paTempoOut').textContent = settings.paTempo + ' bpm';
  $('repeatBtn').setAttribute('aria-pressed', String(!!settings.repeat));
  $('demoBtn').setAttribute('aria-pressed', String(!!settings.demo));
  const part = loop && !loop.auto;
  $('loopBtn').hidden = part;
  $('loopBtn').textContent = 'Loop a part';
  $('loopStatus').hidden = !part;
  if (part) $('loopText').textContent = (isWhole() ? 'Whole song' : `Notes ${loop.a + 1}–${loop.b + 1}`) + (loop.passes ? ` · ${loop.passes} ${isWhole() ? 'run' : 'pass'}${loop.passes === 1 ? '' : (isWhole() ? 's' : 'es')}` : '');
  $('repeatBtn').textContent = settings.repeat && loop && loop.auto && loop.passes ? `Repeat song · ${loop.passes}` : 'Repeat song';
}

/* ---------- listen first: play the song (or looped part) once, then it's your turn ---------- */
function markPlaying(i){
  const st = $('strip');
  st.querySelectorAll('.chip.play').forEach(c => c.classList.remove('play'));
  const c = i >= 0 && st.children[i];
  if (c && c.classList){ c.classList.add('play'); st.scrollLeft = Math.max(0, c.offsetLeft - st.clientWidth / 2 + c.offsetWidth / 2); }
}
function listenFirst(then){
  if (!settings.demo || mode !== 'practice' || !notes.length){ if (then) then(); return; }
  if (playing) stopPlay();
  stopAlong(true);
  const [a, b] = rangeOf(), tempo = style === 'along' ? settings.paTempo : settings.tempo;
  setFb(loop && !loop.auto ? 'Listen to the part first…' : 'Listen first…', '');
  playSeq(notes.slice(a, b + 1), (i, n) => {
    if (n){ flash(n.midi, 'on', Math.max(200, n.b * 60000 / tempo * 0.8)); markPlaying(a + i); return; }
    markPlaying(-1);
    if (then) then();
    else { setFb('Your turn. Play the blue key.', ''); renderStrip(); }
  }, tempo);
}
async function beginAlong(){
  if (!listening) await startMic();
  listenFirst(() => startAlong());
}

/* ---------- play along ---------- */
const rangeOf = () => loop ? [loop.a, loop.b] : [0, notes.length - 1];
const tolEarly = () => Math.min(0.45, Math.max(0.2, 0.5 * pa.spb));
const tolLate = () => Math.min(0.45, Math.max(0.2, 0.5 * pa.spb));
const tolOnTime = () => Math.max(0.15, 0.25 * pa.spb);
function click(when, accent){
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'square'; o.frequency.value = accent ? 2000 : 1500;
  g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(accent ? 0.18 : 0.12, when + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
  o.connect(g); g.connect(master); o.start(when); o.stop(when + 0.06);
}
function startAlong(countBeats){
  if (!notes.length) return;
  if (playing) stopPlay();
  countBeats = countBeats || 4;
  const [a, b] = rangeOf(), spb = 60 / settings.paTempo, lead = 0.15;
  const now = performance.now() / 1000, start = now + lead + countBeats * spb;
  const starts = [], ends = []; let t = start;
  for (let i = a; i <= b; i++){ starts[i] = t; t += notes[i].b * spb; ends[i] = t; }
  pa = {a, b, spb, t0: start, starts, ends, hit: {}, wrong: 0, running: true, lastCount: -1, began: pa && pa.began ? pa.began : now};
  for (let i = a; i <= b; i++){ marks[i] = null; tries[i] = 0; }
  pos = a; done = false;
  try {
    ensureAudio();
    const base = ac.currentTime + lead;
    for (let k = 0; k < countBeats; k++) click(base + k * spb, k === 0);
  } catch (e) {}
  mutedUntil = performance.now() + (lead + (countBeats - 1) * spb + 0.12) * 1000;
  setFb('Get ready…', '');
  render();
  cancelAnimationFrame(paRaf); paTick();
}
function stopAlong(quiet){
  if (!pa) return;
  pa.running = false; cancelAnimationFrame(paRaf);
  $('bigNote').classList.remove('count');
  if (!quiet){ setFb('Stopped. Tap Start to go again.', ''); render(); }
}
function paTick(){
  if (!pa || !pa.running) return;
  paRaf = requestAnimationFrame(paTick);
  const now = performance.now() / 1000, bar = $('beatBar').firstElementChild;
  if (now < pa.t0){
    const left = Math.ceil((pa.t0 - now) / pa.spb - 1e-6);
    if (left !== pa.lastCount){
      pa.lastCount = left;
      $('bigNote').className = 'bignote count'; $('bigLetter').textContent = left; $('bigSub').textContent = 'get ready';
    }
    bar.style.width = '0';
    return;
  }
  let changed = false;
  if (pa.lastCount !== 0){ pa.lastCount = 0; $('bigNote').classList.remove('count'); changed = true; setFb('', ''); }
  const late = tolLate();
  for (let i = pa.a; i <= pa.b; i++){
    if (pa.hit[i] === undefined && now > pa.ends[i] + late){ pa.hit[i] = null; marks[i] = 'miss'; changed = true; }
  }
  let cur = pa.a; for (let i = pa.a; i <= pa.b; i++) if (pa.starts[i] <= now) cur = i;
  if (cur !== pos){ pos = cur; changed = true; }
  if (changed) render();
  bar.style.width = (Math.min(1, (now - pa.starts[pos]) / (pa.ends[pos] - pa.starts[pos])) * 100) + '%';
  if (now > pa.ends[pa.b] + late + 0.05) endPass();
}
function alongNote(m, t){
  if (!pa || !pa.running){ flash(m, 'on', 400); return; }
  if (t < pa.t0 - tolEarly()) return;                    // during the count-in
  let bestI = -1, bestD = 1e9;
  for (let i = pa.a; i <= pa.b; i++){
    if (pa.hit[i] !== undefined) continue;
    if (t < pa.starts[i] - tolEarly() || t > pa.ends[i] + tolLate()) continue;
    if (!(settings.anyOct ? pcEq(m, notes[i].midi) : m === notes[i].midi)) continue;
    const d = Math.abs(t - pa.starts[i]);
    if (d < bestD){ bestD = d; bestI = i; }
  }
  if (bestI >= 0){
    const dt = t - pa.starts[bestI], onTime = Math.abs(dt) <= tolOnTime();
    pa.hit[bestI] = dt; marks[bestI] = onTime ? 'ok' : 'slip';
    flash(notes[bestI].midi, 'hit', 280);
    setFb(onTime ? 'On time' : (dt < 0 ? 'A bit early' : 'A bit late'), onTime ? 'ok' : '');
    renderStrip();
  } else {
    pa.wrong++; flash(m, 'miss', 400);
    setFb(`That was ${midiName(m, false)}`, 'bad');
  }
}
function passStats(){
  const n = pa.b - pa.a + 1; let hits = 0, onTime = 0, sum = 0;
  for (let i = pa.a; i <= pa.b; i++){ const d = pa.hit[i]; if (typeof d === 'number'){ hits++; sum += d; if (Math.abs(d) <= tolOnTime()) onTime++; } }
  return {n, hits, onTime, wrong: pa.wrong, avg: hits ? sum / hits : 0};
}
function endPass(){
  const r = passStats();
  if (loop){
    loop.passes++;
    loop.cleanRun = r.onTime === r.n && !r.wrong ? loop.cleanRun + 1 : 0;
    if (isWhole()) logRun({id: song.id, title: song.title, mode: 'along', pct: Math.round(r.onTime / r.n * 100), hit: Math.round(r.hits / r.n * 100), n: r.n, tempo: settings.paTempo});
    let msg = `${isWhole() ? 'Run' : 'Pass'} ${loop.passes}: ${r.onTime} of ${r.n} on time.`;
    if (loop.cleanRun >= 3) msg += ' Nailed it three times. Try it faster, or stop looping.';
    pa.running = false;
    startAlong(2);
    setFb(msg, r.onTime === r.n ? 'ok' : '');
    return;
  }
  pa.running = false; cancelAnimationFrame(paRaf); done = true;
  const pct = Math.round(r.onTime / r.n * 100), hitPct = Math.round(r.hits / r.n * 100);
  $('dTitle').textContent = 'Play-along done';
  $('dScore').innerHTML = `${pct}%<small>of notes on the beat</small>`;
  const beatMs = Math.round(Math.abs(r.avg) * 1000);
  let detail = `${r.hits} of ${r.n} notes played (${hitPct}%) · ${r.onTime} on the beat · ${r.wrong} wrong ${r.wrong === 1 ? 'note' : 'notes'} · ${settings.paTempo} bpm`;
  if (r.hits >= 4 && beatMs >= 60) detail += r.avg > 0 ? ` · on average you were ${beatMs} ms behind the beat` : ` · on average you were ${beatMs} ms ahead of the beat`;
  $('dDetail').textContent = detail;
  const adj = $('tempoAdjBtn');
  if (pct >= 90 && settings.paTempo < 160){ adj.hidden = false; adj.dataset.to = Math.min(160, settings.paTempo + 10); adj.textContent = `Try ${adj.dataset.to} bpm`; }
  else if (pct < 60 && settings.paTempo > 30){ adj.hidden = false; adj.dataset.to = Math.max(30, settings.paTempo - 10); adj.textContent = `Slow down to ${adj.dataset.to} bpm`; }
  else adj.hidden = true;
  logRun({id: song.id, title: song.title, mode: 'along', pct, hit: hitPct, n: r.n, tempo: settings.paTempo});
  render();
  chime();
}

/* ---------- practice history ---------- */
let lastActivity = 0, unsaved = 0;
const dayKey = d => (d || new Date()).toLocaleDateString('en-CA');
function addPracticeTime(){
  const now = Date.now();
  if (lastActivity && now - lastActivity < 30000){
    const k = dayKey(); days[k] = (days[k] || 0) + (now - lastActivity) / 1000;
    if (++unsaved >= 8){ store.set('days', days); unsaved = 0; }
  }
  lastActivity = now;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden'){ store.set('days', days); unsaved = 0; } });
function logRun(entry){
  history.push(Object.assign({t: Date.now()}, entry));
  if (history.length > 500) history.splice(0, history.length - 500);
  store.set('history', history); store.set('days', days); unsaved = 0; keepStorage();
}
const fmtTime = sec => { const m = Math.round(sec / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
function practicedOn(key){ return (days[key] || 0) >= 30 || history.some(h => dayKey(new Date(h.t)) === key); }
function streakDays(){
  const d = new Date(); let n = 0;
  for (let k = 0; k < 400; k++){
    const key = dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - k));
    if (practicedOn(key)) n++; else if (k > 0) break;
  }
  return n;
}
function whenText(t){
  const d = new Date(t), today = new Date(), y = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const time = d.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
  if (dayKey(d) === dayKey(today)) return 'Today ' + time;
  if (dayKey(d) === dayKey(y)) return 'Yesterday ' + time;
  return d.toLocaleDateString([], {month: 'short', day: 'numeric'}) + ' ' + time;
}
const MODE_NAME = {wait: 'Wait for me', along: 'Play along', check: 'Recording'};
function renderProgress(){
  const el = $('progressPanel');
  const today = new Date(), last14 = [];
  for (let k = 13; k >= 0; k--){ const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - k); last14.push({d, key: dayKey(d), sec: days[dayKey(d)] || 0}); }
  const week = last14.slice(-7).reduce((a, x) => a + x.sec, 0), total = Object.values(days).reduce((a, x) => a + x, 0);
  const runs = history.filter(h => h.mode !== 'check').length;
  if (!history.length && total < 60){
    el.innerHTML = `<h2>Your practice</h2><p class="mute">Nothing here yet. Finish a song, a play-along or a recording check and it shows up here, along with how many minutes you practice each day and your streak.</p>`;
    return;
  }
  const max = Math.max(60, ...last14.map(x => x.sec));
  const bars = last14.map((x, i) => {
    const h = Math.round(x.sec / max * 100), min = Math.round(x.sec / 60);
    const label = x.d.toLocaleDateString([], {weekday: 'long', month: 'short', day: 'numeric'}) + ': ' + (min ? min + ' minutes' : 'no practice');
    return `<div class="${i === 13 ? 'today' : ''}" style="--h:${h}%" title="${esc(label)}" aria-label="${esc(label)}">${min ? `<em>${min}</em>` : ''}<i class="${min ? '' : 'zero'}" style="height:${h}%"></i><span>${esc(x.d.toLocaleDateString([], {weekday: 'narrow'}))}</span></div>`;
  }).join('');
  const by = {};
  for (const h of history){ (by[h.id] = by[h.id] || {title: h.title, runs: []}).runs.push(h); by[h.id].title = h.title; }
  const songs = Object.entries(by).sort((a, b) => b[1].runs[b[1].runs.length - 1].t - a[1].runs[a[1].runs.length - 1].t).slice(0, 12).map(([id, v]) => {
    const lastRun = v.runs[v.runs.length - 1], along = v.runs.filter(r => r.mode === 'along').pop();
    const bits = [`${v.runs.length} ${v.runs.length === 1 ? 'run' : 'runs'}`, 'last ' + whenText(lastRun.t).toLowerCase()];
    if (best[id] !== undefined) bits.push(`best ${best[id]}%`);
    if (along) bits.push(`play-along ${along.pct}% at ${along.tempo} bpm`);
    const spark = v.runs.slice(-8).map(r => `<i style="height:${Math.max(8, r.pct)}%" title="${esc(MODE_NAME[r.mode] + ' ' + r.pct + '%')}"></i>`).join('');
    return `<div class="sr"><b>${esc(v.title)}</b><small>${esc(bits.join(' · '))}</small><span class="spark" aria-label="Recent scores">${spark}</span></div>`;
  }).join('');
  const recent = history.slice(-8).reverse().map(h => `<li>${esc(h.title)} <span>· ${esc(MODE_NAME[h.mode] || '')} · ${h.pct}%${h.tempo ? ' at ' + h.tempo + ' bpm' : ''} · ${esc(whenText(h.t))}</span></li>`).join('');
  el.innerHTML = `<h2>Your practice</h2>
    <div class="stats"><div><b>${streakDays()}</b><span>day streak</span></div><div><b>${esc(fmtTime(week))}</b><span>last 7 days</span></div><div><b>${esc(fmtTime(total))}</b><span>all time</span></div><div><b>${runs}</b><span>${runs === 1 ? 'song' : 'songs'} finished</span></div></div>
    <h3>Minutes per day</h3><div class="days14">${bars}</div>
    ${songs ? `<h3>Songs</h3><div class="songs">${songs}</div>` : ''}
    ${recent ? `<h3>Recent</h3><ul class="recent">${recent}</ul>` : ''}
    <p class="hint" style="margin-top:14px">Practice time counts while you’re playing notes. It’s saved on this device and included in backups.</p>`;
}

/* ---------- keep the screen on while listening ---------- */
let wakeLock = null;
async function keepAwake(on){
  try {
    if (on && !wakeLock && navigator.wakeLock){ wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    else if (!on && wakeLock){ const w = wakeLock; wakeLock = null; await w.release(); }
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && listening) keepAwake(true); });

/* ---------- ask the browser not to clear saved songs ---------- */
function keepStorage(){
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if (!p) navigator.storage.persist(); }).catch(() => {}); } catch (e) {}
}

/* ---------- full screen ---------- */
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const standalone = () => { try { return matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true; } catch (e) { return false; } };
async function toggleFull(){
  const d = document, el = d.documentElement;
  if (fsEl()){ try { await (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} return; }
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req){ openSheet('fsHelp'); return; }
  try { await req.call(el, {navigationUI: 'hide'}); } catch (e) { openSheet('fsHelp'); return; }
  try { await screen.orientation.lock('landscape'); } catch (e) {}
}
function syncFs(){
  const b = $('fsBtn'); if (!b) return;
  const on = !!fsEl();
  b.hidden = standalone() && !on;
  b.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
  b.querySelector('.fs-in').style.display = on ? 'none' : '';
  b.querySelector('.fs-out').style.display = on ? '' : 'none';
}
['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { syncFs(); setTimeout(buildKeyboard, 200); }));

/* ---------- microphone ---------- */
let stream = null, analyser = null, abuf = null, tracker = null, raf = 0, floor = 0.002, calib = null, listening = false;
const gateNow = () => Math.max(0.0025, floor * (12 - settings.sens));
function showMsg(text, info){ const el = $('micMsg'); el.textContent = text; el.hidden = !text; el.className = 'msg' + (info ? ' info' : ''); }
const UA = navigator.userAgent || '';
const isIOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/i.test(UA);
// in-app browsers (social apps, Google app, Android webviews) usually can't use the mic
const inAppBrowser = /FBAN|FBAV|FB_IAB|Instagram|Line\/|LinkedInApp|Snapchat|Pinterest|Twitter|TikTok|musical_ly|BytedanceWebview|GSA\/|; wv\)/i.test(UA);
const openInBrowserText = isIOS ? 'Tap the ⋯ or share button and choose Open in Safari (or Open in browser).' : 'Tap the ⋮ menu and choose Open in Chrome (or Open in browser).';
function micErrorText(e){
  let framed = true; try { framed = window.top !== window.self; } catch (x) {}
  const name = (e && e.name) || '';
  if (inAppBrowser) return 'This app’s built-in browser can’t use the microphone. ' + openInBrowserText;
  if (!window.isSecureContext) return 'The microphone only works when Key Coach is opened over a secure (https) address.';
  if (framed && name !== 'NotFoundError') return 'The microphone is blocked in this viewer, so live listening can’t start here. Open Key Coach from its own web address in Safari or Chrome. Tapping the keys works anywhere.';
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError'){
    if (isIOS) return 'Microphone access is turned off for this site. In Safari, tap the page-settings button in the address bar (aA), choose Website Settings, set Microphone to Allow, then reload. If you opened Key Coach from your Home Screen, also check Microphone in the Safari section of the Settings app.';
    if (isAndroid) return 'Microphone access is turned off for this site. Tap the icon just left of the web address, choose Permissions or Site settings, set Microphone to Allow, then reload the page.';
    return 'Microphone access is turned off for this site. Click the icon just left of the web address, set Microphone to Allow, then reload the page.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') return 'No microphone was found. Plug one in or switch to a device that has one.';
  if (name === 'NotReadableError' || name === 'AbortError' || name === 'TrackStartError') return 'The microphone is busy. Another app or a call may be using it. Close that, then try again.';
  if (name === 'NotSupported') return 'This browser can’t use the microphone. Try a current version of Safari or Chrome.';
  return 'The microphone couldn’t start (' + (name || 'unknown error') + '). Reload the page and try again.';
}
async function startMic(){
  showMsg('');
  try {
    ensureAudio();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('nomedia'), {name: 'NotSupported'});
    stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}});
  } catch (e) {
    showMsg(micErrorText(e));
    if (!$('micMsg').hidden) $('micMsg').scrollIntoView({block: 'nearest', behavior: 'smooth'});
    return false;
  }
  const src = ac.createMediaStreamSource(stream);
  analyser = ac.createAnalyser(); analyser.fftSize = 4096; analyser.smoothingTimeConstant = 0;
  src.connect(analyser);
  abuf = new Float32Array(analyser.fftSize);
  tracker = makeTracker((m, t) => { if (performance.now() < mutedUntil) return; if (setup) setupNote(m); else onNote(m, false, t); });
  listening = true; keepAwake(true);
  if ($('fb').textContent === startTip) setFb('', '');
  $('micBtn').textContent = 'Stop listening'; $('micBtn').classList.add('live');
  calibrate();
  micLoop();
  return true;
}
function calibrate(){ calib = {until: performance.now() + 700, vals: []}; $('heard').textContent = 'Hush, measuring…'; }
function stopMic(){
  listening = false; cancelAnimationFrame(raf); keepAwake(false);
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null; analyser = null;
  $('micBtn').textContent = 'Start listening'; $('micBtn').classList.remove('live');
  $('heard').textContent = 'Mic off'; $('lvl').style.width = '0';
}
const dbPct = r => Math.max(0, Math.min(100, (20 * Math.log10(Math.max(r, 1e-6)) + 60) / 54 * 100));
function micLoop(){
  if (!listening) return;
  raf = requestAnimationFrame(micLoop);
  analyser.getFloatTimeDomainData(abuf);
  const w = analyzeWindow(abuf, ac.sampleRate), now = performance.now();
  $('lvl').style.width = dbPct(w.rms) + '%';
  if (calib){
    calib.vals.push(w.rms);
    if (now > calib.until){
      const v = calib.vals.sort((a, b) => a - b);
      floor = Math.max(0.0006, v[Math.floor(v.length / 2)] || 0.002);
      calib = null; $('heard').textContent = 'Listening…';
      $('gateMark').style.left = dbPct(gateNow()) + '%';
      if (setup) setupReady();
    }
    return;
  }
  if (setup) setupFrame(w.rms, now);
  const gate = gateNow();
  const est = w.rms > gate ? yin(w.x, w.srd) : null;
  if (est && est.clarity > 0.7) $('heard').textContent = 'Hearing ' + midiName(Math.round(est.midi));
  else if (w.rms <= gate) $('heard').textContent = 'Listening…';
  tracker.frame(now / 1000, w.rms, est, gate, w.hf, w.spec, w.srd);
}

/* ---------- sound check: play middle C, confirm it's heard, set sensitivity ---------- */
let setup = null;
function setupFb(text, cls){ const el = $('setupFb'); el.textContent = text; el.className = 'fb' + (cls ? ' ' + cls : ''); }
async function openSetup(){
  if (!listening){ const ok = await startMic(); if (!ok) return; }
  setup = {hits: 0, wrong: 0, peaks: [], lvl: [], start: performance.now(), ready: false, hinted: false, done: false};
  $('setupHits').querySelectorAll('span').forEach(x => x.classList.remove('on'));
  $('setupMsg').textContent = 'Measuring the room. Stay quiet for a moment…';
  setupFb('', ''); $('setupDone').hidden = true; $('setupSkip').hidden = false;
  openSheet('setup');
  calibrate();
}
function setupReady(){
  setup.ready = true; setup.start = performance.now();
  $('setupMsg').textContent = 'Now play middle C three times, one at a time. It’s the white key just left of the two black keys nearest the middle of your keyboard.';
  $('setupGate').style.left = dbPct(gateNow()) + '%';
}
function setupFrame(rms, now){
  $('setupLvl').style.width = dbPct(rms) + '%';
  setup.lvl.push([now, rms]); while (setup.lvl.length && now - setup.lvl[0][0] > 6000) setup.lvl.shift();
  if (setup.ready && !setup.done && !setup.hits && !setup.hinted && now - setup.start > 12000){
    setup.hinted = true;
    const loudest = Math.max(...setup.lvl.map(x => x[1]));
    setupFb(loudest < gateNow() ? 'It isn’t hearing anything yet. Turn the keyboard up, or move the phone closer to its speakers.' : 'It hears sound but no clear notes yet. Play one key at a time and let it ring for a moment.', 'bad');
  }
}
function setupNote(m){
  if (!setup.ready || setup.done) return;
  const now = performance.now();
  const peak = Math.max(0, ...setup.lvl.filter(x => now - x[0] < 600).map(x => x[1]));
  if (pcOf(m) === 0){
    setup.peaks.push(peak);
    const dots = $('setupHits').querySelectorAll('span'); if (dots[setup.hits]) dots[setup.hits].classList.add('on');
    setup.hits++;
    setupFb(m === 60 ? 'Heard middle C.' : `Heard ${midiName(m)}. That’s a C, just not the middle one, which still counts.`, 'ok');
    if (setup.hits >= 3) finishSetup();
  } else {
    setup.wrong++;
    setupFb(`That sounded like ${midiName(m, false)}. Middle C is the white key just left of the two black keys.`, 'bad');
  }
}
function finishSetup(){
  setup.done = true;
  const p = setup.peaks.slice().sort((a, b) => a - b)[setup.peaks.length >> 1];
  // put the gate halfway (on a log scale) between the room's noise and a soft note, within the slider's range
  const mult = Math.max(2, Math.min(11, Math.sqrt(3 * floor * 0.12 * p) / floor));
  settings.sens = Math.max(1, Math.min(10, Math.round(12 - mult)));
  store.set('settings', settings); $('sSens').value = settings.sens; $('sensOut').textContent = settings.sens;
  $('gateMark').style.left = dbPct(gateNow()) + '%';
  const faint = p < Math.max(floor * 20, 0.015);
  $('setupMsg').textContent = faint
    ? 'It can hear your keyboard, but only just. For better results turn the keyboard up or move the phone a little closer, then run the sound check again from Settings.'
    : 'Your keyboard comes through clearly. You’re all set.';
  setupFb(`Mic sensitivity is set to ${settings.sens}. You can change it any time in Settings.`, 'ok');
  $('setupDone').hidden = false; $('setupSkip').hidden = true;
  store.set('setupDone', true);
}
function closeSetup(){ setup = null; closeSheet('setup'); }

/* ---------- first-run intro ---------- */
let introStep = 0;
function showIntroStep(i){
  introStep = i;
  $('intro').querySelectorAll('section[data-step]').forEach(sec => { sec.hidden = +sec.dataset.step !== i; });
  $('intro').querySelectorAll('.steps i').forEach((d, k) => d.classList.toggle('on', k <= i));
  $('introBack').hidden = i === 0;
  $('introNext').textContent = i < 2 ? 'Next' : 'Turn on the mic';
  $('introSkip').textContent = i < 2 ? 'Skip' : 'Not now';
}
function openIntro(){ showIntroStep(0); openSheet('intro'); $('introNext').focus(); }
function finishIntro(){ store.set('introDone', true); closeSheet('intro'); }

/* ---------- backups ---------- */
function backupText(){ store.set('days', days); return JSON.stringify({app: 'key-coach', version: 2, saved: new Date().toISOString(), songs: custom, best, settings, history, days}); }
function backupMsg(text){ $('backupMsg').textContent = text; }
function restoreFrom(text){
  let d;
  try { d = JSON.parse(text); } catch (e) { return 'That isn’t a Key Coach backup. It should start with {"app":"key-coach".'; }
  if (!d || d.app !== 'key-coach') return 'That isn’t a Key Coach backup.';
  let added = 0, updated = 0, scores = 0;
  for (const sng of Array.isArray(d.songs) ? d.songs : []){
    if (!sng || typeof sng.id !== 'string' || typeof sng.title !== 'string' || typeof sng.src !== 'string') continue;
    if (!parseNotes(sng.src).notes.length) continue;
    const clean = {id: sng.id.slice(0, 40), title: sng.title.slice(0, 120), src: sng.src.slice(0, 20000), blurb: 'Your song'};
    const i = custom.findIndex(c => c.id === clean.id);
    if (i >= 0){ custom[i] = clean; updated++; } else { custom.push(clean); added++; }
  }
  if (d.best && typeof d.best === 'object') for (const [k, v] of Object.entries(d.best)){
    if (typeof v === 'number' && v >= 0 && v <= 100 && (best[k] === undefined || v > best[k])){ best[k] = v; scores++; }
  }
  let runs = 0;
  if (Array.isArray(d.history)){
    const seen = new Set(history.map(h => h.t + '|' + h.id + '|' + h.mode));
    for (const h of d.history){
      if (!h || typeof h.t !== 'number' || typeof h.id !== 'string' || typeof h.pct !== 'number') continue;
      const k = h.t + '|' + h.id + '|' + h.mode; if (seen.has(k)) continue; seen.add(k);
      history.push({t: h.t, id: String(h.id).slice(0, 40), title: String(h.title || '').slice(0, 120), mode: ['wait', 'along', 'check'].includes(h.mode) ? h.mode : 'wait',
        pct: Math.max(0, Math.min(100, h.pct)), n: +h.n || 0, ...(h.tempo ? {tempo: +h.tempo} : {}), ...(h.secs ? {secs: +h.secs} : {}), ...(h.hit ? {hit: +h.hit} : {})});
      runs++;
    }
    history.sort((a, b) => a.t - b.t); if (history.length > 500) history.splice(0, history.length - 500);
  }
  if (d.days && typeof d.days === 'object') for (const [k, v] of Object.entries(d.days)) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'number') days[k] = Math.max(days[k] || 0, v);
  store.set('songs', custom); store.set('best', best); store.set('history', history); store.set('days', days);
  if (song) loadSong(song.id);
  return `Restored ${added} new song${added === 1 ? '' : 's'}` + (updated ? `, updated ${updated}` : '') + `, ${scores} best score${scores === 1 ? '' : 's'} and ${runs} practice run${runs === 1 ? '' : 's'}.`;
}

/* ---------- offline support (only where service workers are allowed) ---------- */
try {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost'))
    navigator.serviceWorker.register('sw.js').catch(() => {});
} catch (e) {}

/* ---------- recording check ---------- */
function decode(ab){
  return new Promise((res, rej) => { try { const p = ac.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } });
}
async function checkFile(f){
  $('ckRes').innerHTML = ''; $('ckProg').hidden = false; $('ckBar').style.width = '0';
  try {
    if (!ac){ const AC = window.AudioContext || window.webkitAudioContext; ac = new AC(); master = ac.createGain(); master.connect(ac.destination); }
    const audio = await decode(await f.arrayBuffer());
    const ch = audio.numberOfChannels; let mono = audio.getChannelData(0);
    if (ch > 1){ mono = new Float32Array(audio.length); for (let c = 0; c < ch; c++){ const d = audio.getChannelData(c); for (let i = 0; i < d.length; i++) mono[i] += d[i] / ch; } }
    const events = await analyzeRecording(mono, audio.sampleRate, p => { $('ckBar').style.width = Math.round(p * 100) + '%'; });
    showCheck(events);
    try { const a = $('ckAudio'); if (a.src) URL.revokeObjectURL(a.src); a.src = URL.createObjectURL(f); a.hidden = false; } catch (e) {}
  } catch (e) {
    $('ckRes').innerHTML = '<p class="err">Couldn’t read that file. Try an audio recording such as .m4a, .mp3 or .wav.</p>';
  }
  $('ckProg').hidden = true;
}
function showCheck(events){
  if (!events.length){ checkMarks = null; renderStrip(); $('ckRes').innerHTML = '<p class="err">No notes came through. Record closer to the keyboard, or turn it up a little.</p>'; return; }
  const al = alignNotes(notes.map(n => n.midi), events.map(e => e.midi), settings.anyOct);
  checkMarks = al.res;
  const okN = al.res.filter(r => r.s === 'ok').length;
  logRun({id: song.id, title: song.title, mode: 'check', pct: Math.round(okN / notes.length * 100), n: notes.length});
  const ok = okN, wrong = al.res.filter(r => r.s === 'wrong').length, missed = al.res.filter(r => r.s === 'missed').length;
  const spots = [];
  al.res.forEach((r, i) => { if (r.s !== 'ok' && spots.length < 6) spots.push(`<li>Note ${i + 1}, ${esc(letterOf(notes[i]))}: ${r.s === 'wrong' ? 'you played ' + esc(midiName(r.p, false)) : 'not heard'}</li>`); });
  const parts = [];
  if (wrong) parts.push(`${wrong} wrong`); if (missed) parts.push(`${missed} missed`); if (al.extra) parts.push(`${al.extra} extra ${al.extra === 1 ? 'note' : 'notes'} heard`);
  $('ckRes').innerHTML = `<div class="score">${ok}<small>of ${notes.length} notes right</small></div>
    <p class="mute">${parts.length ? parts.join(' · ') : 'Every note matched. Nice playing.'}</p>
    ${spots.length ? `<p style="margin:8px 0 0;font-weight:600">Spots to practice</p><ul class="spots">${spots.join('')}</ul>` : ''}
    <p class="hint">Tap a note in the row at the top to see it on the keyboard. If you only played part of the song, the rest shows as missed.</p>`;
  renderStrip();
}

/* ---------- library and editor ---------- */
function openSheet(id){ $(id).hidden = false; document.body.style.overflow = 'hidden'; const c = $(id).querySelector('.x'); if (c) c.focus(); }
function closeSheet(id){ $(id).hidden = true; if (['lib', 'editor', 'fsHelp', 'intro', 'setup', 'restore', 'loopPick'].every(x => $(x).hidden)) document.body.style.overflow = ''; }
function renderLib(){
  const groups = {};
  allSongs().forEach(s => (groups[s.group] = groups[s.group] || []).push(s));
  let html = '';
  for (const g of Object.keys(groups)){
    html += `<div class="grp">${esc(g)}</div>`;
    for (const s of groups[g]){
      const count = s.pool ? s.len : parseNotes(s.src).notes.length;
      const right = s.custom ? `<span class="edit" data-edit="${esc(s.id)}" role="button" tabindex="0">Edit</span>` : (best[s.id] !== undefined ? `<span class="best">${best[s.id]}%</span>` : '');
      html += `<button class="songrow" data-id="${esc(s.id)}" aria-current="${song && s.id === song.id}"><span><b>${esc(s.title)}</b><small>${esc(s.blurb || '')}${s.blurb ? ' · ' : ''}${count} notes</small></span>${right}</button>`;
    }
  }
  $('libList').innerHTML = html;
}
let editing = null, midiData = null;
function openEditor(s){
  editing = s || null; midiData = null;
  $('edTitle').textContent = s ? 'Edit song' : 'Add your own song';
  $('edName').value = s ? s.title : ''; $('edNotes').value = s ? s.src : '';
  $('edMsg').textContent = ''; $('midiTracks').innerHTML = ''; $('edDelete').hidden = !s;
  closeSheet('lib'); openSheet('editor');
}
function saveSong(){
  const title = $('edName').value.trim() || 'My song', src = $('edNotes').value.trim();
  const p = parseNotes(src);
  if (p.bad.length){ $('edMsg').textContent = `Couldn’t read: ${p.bad.slice(0, 5).join(', ')}. Use notes like C4, F#4, Bb3 or E4:2.`; return; }
  if (!p.notes.length){ $('edMsg').textContent = 'Add at least one note.'; return; }
  if (editing){ editing.title = title; editing.src = src; const c = custom.find(x => x.id === editing.id); if (c){ c.title = title; c.src = src; } }
  else { editing = {id: 'my' + Date.now().toString(36), title, src, blurb: 'Your song'}; custom.push(editing); }
  store.set('songs', custom); keepStorage();
  closeSheet('editor');
  if (mode === 'free') mode = 'practice';
  loadSong(editing.id);
}
async function importMidi(f){
  $('edMsg').textContent = ''; $('midiTracks').innerHTML = '';
  try {
    midiData = parseMidi(await f.arrayBuffer());
    const tracks = midiData.tracks.map((t, i) => ({i, name: t.name || 'Track ' + (i + 1), n: t.notes.length})).filter(t => t.n);
    if (!tracks.length) throw new Error('No notes found in that file.');
    const allN = tracks.reduce((a, t) => a + t.n, 0);
    let html = `<p class="hint" style="margin:4px 0 0">Pick the part with the melody. Chords are thinned to their top note.</p>`;
    html += `<button data-tr="all">Top line of all parts <span class="mute">· ${allN} notes</span></button>`;
    tracks.forEach(t => { html += `<button data-tr="${t.i}">${esc(t.name)} <span class="mute">· ${t.n} notes</span></button>`; });
    $('midiTracks').innerHTML = html;
    if (!$('edName').value.trim()) $('edName').value = f.name.replace(/\.(mid|midi)$/i, '');
  } catch (e) { $('edMsg').textContent = (e && e.message) || 'Couldn’t read that MIDI file.'; }
}
function pickTrack(which){
  if (!midiData) return;
  const ons = which === 'all' ? midiData.tracks.flatMap(t => t.notes) : midiData.tracks[+which].notes;
  const mel = melodyFromMidi(ons, midiData.div, 400);
  $('edNotes').value = notesToText(mel);
  $('midiTracks').querySelectorAll('button').forEach(b => b.style.borderColor = b.dataset.tr === String(which) ? 'var(--blue)' : '');
  $('edMsg').textContent = mel.length >= 400 ? 'Long file: kept the first 400 notes.' : '';
}

/* ---------- modes ---------- */
function setMode(m){
  if (playing) stopPlay();
  if (m !== 'practice') stopAlong(true);
  mode = m; setFb(mode === 'practice' && !listening && !pos ? startTip : '', '');
  buildKeyboard(); render();
  store.set('mode', m === 'check' || m === 'progress' ? 'practice' : m);
}

/* ---------- events ---------- */
document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button[data-mode]'); if (b && b.dataset.mode !== mode) setMode(b.dataset.mode); });
$('songBtn').addEventListener('click', () => { renderLib(); openSheet('lib'); });
$('libClose').addEventListener('click', () => closeSheet('lib'));
$('edClose').addEventListener('click', () => closeSheet('editor'));
['lib', 'editor'].forEach(id => $(id).addEventListener('click', e => { if (e.target.id === id) closeSheet(id); }));
document.addEventListener('keydown', e => { if (e.key === 'Escape'){ ['lib', 'editor', 'fsHelp', 'restore', 'loopPick'].forEach(closeSheet); if (setup) closeSetup(); if (!$('intro').hidden) finishIntro(); } });
$('libList').addEventListener('click', e => {
  const ed = e.target.closest('[data-edit]');
  if (ed){ e.stopPropagation(); openEditor(custom.find(c => c.id === ed.dataset.edit)); return; }
  const row = e.target.closest('.songrow'); if (!row) return;
  closeSheet('lib'); if (mode === 'free') mode = 'practice';
  loadSong(row.dataset.id);
  listenFirst();
});
$('libList').addEventListener('keydown', e => { const ed = e.target.closest('[data-edit]'); if (ed && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); e.stopPropagation(); openEditor(custom.find(c => c.id === ed.dataset.edit)); } });
$('addSongBtn').addEventListener('click', () => openEditor(null));
$('edSave').addEventListener('click', saveSong);
$('edPreview').addEventListener('click', () => { const p = parseNotes($('edNotes').value); if (p.notes.length) playSeq(p.notes); });
$('edDelete').addEventListener('click', () => {
  if (!editing) return;
  if ($('edDelete').dataset.sure !== '1'){ $('edDelete').dataset.sure = '1'; $('edDelete').textContent = 'Tap again to delete'; return; }
  custom = custom.filter(c => c.id !== editing.id); store.set('songs', custom);
  $('edDelete').dataset.sure = ''; $('edDelete').textContent = 'Delete song';
  closeSheet('editor'); if (song && song.id === editing.id) loadSong('mary');
});
$('midiFile').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importMidi(f); });
$('midiTracks').addEventListener('click', e => { const b = e.target.closest('button[data-tr]'); if (b) pickTrack(b.dataset.tr); });
$('recFile').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) checkFile(f); });

$('kb').addEventListener('pointerdown', e => {
  const k = e.target.closest('.k'); if (!k) return;
  e.preventDefault();
  const m = +k.dataset.m;
  playNow(m);
  if (mode === 'check'){ flash(m, 'on', 500); return; }
  onNote(m, true);
});
$('bigNote').addEventListener('click', () => {
  if (mode === 'practice' && notes[pos] && !done) playNow(notes[pos].midi);
  else if (mode === 'free' && lastHeard) playNow(lastHeard.midi);
});
$('strip').addEventListener('click', e => {
  const c = e.target.closest('.chip'); if (!c) return;
  const i = +c.dataset.i;
  if (mode === 'free'){ const n = freeHist[i]; if (n){ playNow(n.midi); flash(n.midi, 'on', 600); } return; }
  const n = notes[i]; if (!n) return;
  playNow(n.midi); flash(n.midi, 'on', 900); centerKey(n.midi, true);
  if (mode === 'check' && checkMarks && checkMarks[i] && checkMarks[i].s === 'wrong') setTimeout(() => flash(checkMarks[i].p, 'miss', 900), 350);
});
$('micBtn').addEventListener('click', () => listening ? stopMic() : startMic());
$('fsBtn').addEventListener('click', toggleFull);
$('fsHelpClose').addEventListener('click', () => closeSheet('fsHelp'));
$('fsHelp').addEventListener('click', e => { if (e.target.id === 'fsHelp') closeSheet('fsHelp'); });
$('restore').addEventListener('click', e => { if (e.target.id === 'restore') closeSheet('restore'); });
$('hearBtn').addEventListener('click', () => {
  if (playing){ stopPlay(); if (mode === 'practice' && /^Listen/.test($('fb').textContent)) setFb(style === 'along' ? 'Stopped. Tap Start when you’re ready.' : 'Your turn. Play the blue key.', ''); return; }
  if (mode === 'free'){ playSeq(freeHist.slice(-24), (i, n) => { if (n) flash(n.midi, 'on', 300); }); return; }
  if (mode === 'practice' && pa && pa.running) stopAlong();
  const [a, b] = rangeOf();
  const start = (mode === 'practice' && !done && style === 'wait') ? Math.max(a, pos) : a;
  const tempo = mode === 'practice' && style === 'along' ? settings.paTempo : settings.tempo;
  playSeq(notes.slice(start, b + 1), (i, n) => { if (n){ flash(n.midi, 'on', Math.max(200, n.b * 60000 / tempo * 0.8)); markPlaying(start + i); } else markPlaying(-1); }, tempo);
});
$('restartBtn').addEventListener('click', async () => {
  if (playing) stopPlay();
  if (mode === 'free'){ freeHist = []; lastHeard = null; render(); return; }
  if (mode === 'practice' && style === 'along'){
    if (pa && pa.running){ stopAlong(); return; }
    reset(true); beginAlong(); return;
  }
  reset(true); render(); listenFirst();
});
$('againBtn').addEventListener('click', () => { reset(true); if (style === 'along') beginAlong(); else { render(); listenFirst(); } });
$('tempoAdjBtn').addEventListener('click', () => {
  settings.paTempo = +$('tempoAdjBtn').dataset.to; store.set('settings', settings);
  reset(true); beginAlong();
});
$('demoBtn').addEventListener('click', () => {
  settings.demo = !settings.demo; store.set('settings', settings); renderOptions();
  if (settings.demo && style === 'wait' && mode === 'practice') listenFirst();
  else if (!settings.demo && playing) stopPlay();
});
function setStyle(s){
  if (s === style) return;
  stopAlong(true); style = s; settings.style = s; store.set('settings', settings);
  if (loop){ loop.passes = 0; loop.cleanRun = 0; }
  reset(); render();
}
$('styleWait').addEventListener('click', () => setStyle('wait'));
$('styleAlong').addEventListener('click', () => setStyle('along'));
$('paTempo').addEventListener('input', e => { settings.paTempo = +e.target.value; $('paTempoOut').textContent = settings.paTempo + ' bpm'; store.set('settings', settings); });
/* loop picker: works in any orientation */
let lpPick = {a: null, b: null};
function renderLoopPicker(){
  const {a, b} = lpPick, lo = a === null ? -1 : Math.min(a, b === null ? a : b), hi = a === null ? -1 : Math.max(a, b === null ? a : b);
  $('lpNotes').innerHTML = notes.map((n, i) => {
    const cls = (i === a || i === b) ? ' end' : (i > lo && i < hi ? ' in' : '');
    return `<button class="chip${cls}" data-i="${i}" aria-label="Note ${i + 1}, ${esc(noteName(n))}"><small>${i + 1}</small>${esc(letterOf(n))}<sub>${n.o}</sub></button>`;
  }).join('');
  const go = $('lpGo');
  if (a !== null && b !== null){ go.disabled = false; go.textContent = `Loop notes ${lo + 1}–${hi + 1}`; }
  else { go.disabled = true; go.textContent = a === null ? 'Pick a part' : 'Now tap the last note'; }
}
function openLoopPicker(){
  stopAlong(true);
  lpPick = {a: null, b: null};
  const here = Math.min(pos, notes.length - 1);
  $('lpFrom').textContent = `Quick picks, starting from the note you’re on (note ${here + 1}, ${letterOf(notes[here])}):`;
  $('lpQuick').querySelector('[data-q="4"]').hidden = notes.length < 5;
  $('lpQuick').querySelector('[data-q="8"]').hidden = notes.length < 9;
  renderLoopPicker(); openSheet('loopPick');
}
$('loopBtn').addEventListener('click', openLoopPicker);
$('lpClose').addEventListener('click', () => closeSheet('loopPick'));
$('loopPick').addEventListener('click', e => { if (e.target.id === 'loopPick') closeSheet('loopPick'); });
$('lpQuick').addEventListener('click', e => {
  const q = e.target.closest('button[data-q]'); if (!q) return;
  const here = Math.min(pos, notes.length - 1);
  closeSheet('loopPick');
  if (q.dataset.q === 'all') setLoop(0, notes.length - 1);
  else setLoop(here, Math.min(notes.length - 1, here + (+q.dataset.q) - 1));
});
$('lpNotes').addEventListener('click', e => {
  const c = e.target.closest('.chip'); if (!c) return;
  const i = +c.dataset.i;
  if (lpPick.a === null || lpPick.b !== null) lpPick = {a: i, b: null}; else lpPick.b = i;
  renderLoopPicker();
});
$('lpGo').addEventListener('click', () => { if (lpPick.a === null || lpPick.b === null) return; closeSheet('loopPick'); setLoop(lpPick.a, lpPick.b); });
$('loopClear').addEventListener('click', clearLoop);
$('repeatBtn').addEventListener('click', () => setRepeat(!settings.repeat));
$('fbLink').addEventListener('click', () => {
  const body = ['What happened:', '', '', 'What you expected:', '', '', 'Your keyboard or piano:', '', '', '---',
    `Key Coach build: ${BUILD}`, `Browser: ${navigator.userAgent}`, `Screen: ${screen.width}x${screen.height}, window ${innerWidth}x${innerHeight}`,
    `Song: ${song ? song.title : ''}`, `Mic sensitivity: ${settings.sens}`].join('\n');
  $('fbLink').href = 'https://github.com/emcallahan/key-coach/issues/new?title=' + encodeURIComponent('Feedback: ') + '&body=' + encodeURIComponent(body);
});
$('nextBtn').addEventListener('click', () => {
  const list = allSongs(), i = list.findIndex(s => s.id === song.id);
  loadSong(list[(i + 1) % list.length].id);
  listenFirst();
});
$('setupBtn').addEventListener('click', () => openSetup());
$('introBtn').addEventListener('click', () => openIntro());
$('setupClose').addEventListener('click', closeSetup);
$('setupSkip').addEventListener('click', closeSetup);
$('setupDone').addEventListener('click', () => { closeSetup(); setFb('', ''); });
$('introNext').addEventListener('click', async () => {
  if (introStep < 2){ showIntroStep(introStep + 1); return; }
  finishIntro(); await openSetup();
});
$('introBack').addEventListener('click', () => showIntroStep(Math.max(0, introStep - 1)));
$('introSkip').addEventListener('click', finishIntro);
$('noticeClose').addEventListener('click', () => { $('notice').hidden = true; });
$('backupDl').addEventListener('click', () => {
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([backupText()], {type: 'application/json'}));
    a.download = 'key-coach-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    backupMsg('Backup saved to your downloads. If nothing appeared, use Copy as text instead.');
  } catch (e) { backupMsg('Couldn’t download here. Use Copy as text instead.'); }
});
$('backupCopy').addEventListener('click', () => {
  const p = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(backupText()) : Promise.reject();
  p.then(() => backupMsg('Copied. Paste it into a note or an email to yourself to keep it safe.'))
   .catch(() => backupMsg('Couldn’t copy here. Use Download backup instead.'));
});
$('backupRestore').addEventListener('click', () => { $('restoreMsg').textContent = ''; $('restoreText').value = ''; openSheet('restore'); });
$('restoreClose').addEventListener('click', () => closeSheet('restore'));
$('restoreFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const msg = restoreFrom(await f.text()); $('restoreMsg').textContent = msg;
  if (msg.startsWith('Restored')){ closeSheet('restore'); backupMsg(msg); }
});
$('restoreGo').addEventListener('click', () => {
  const msg = restoreFrom($('restoreText').value.trim()); $('restoreMsg').textContent = msg;
  if (msg.startsWith('Restored')){ closeSheet('restore'); backupMsg(msg); }
});
$('recalBtn').addEventListener('click', () => { if (listening) calibrate(); else showMsg('Start listening first, then re-measure.', true); });

function bindSettings(){
  const save = () => store.set('settings', settings);
  $('sAny').checked = settings.anyOct; $('sLetters').checked = settings.letters; $('sBlack').checked = settings.blackNames;
  $('sSens').value = settings.sens; $('sTempo').value = settings.tempo;
  const outs = () => { $('sensOut').textContent = settings.sens; $('tempoOut').textContent = settings.tempo + ' bpm'; if (!calib) $('gateMark').style.left = dbPct(gateNow()) + '%'; };
  outs();
  $('sAny').addEventListener('change', e => { settings.anyOct = e.target.checked; save(); });
  $('sLetters').addEventListener('change', e => { settings.letters = e.target.checked; save(); renderKeys(); });
  $('sBlack').addEventListener('change', e => { settings.blackNames = e.target.checked; save(); renderKeys(); });
  $('sClef').value = settings.clef;
  $('sClef').addEventListener('change', e => { settings.clef = e.target.value; save(); clef = pickClef(notes.map(n => n.midi)); renderNow(); });
  $('sSens').addEventListener('input', e => { settings.sens = +e.target.value; save(); outs(); });
  $('sTempo').addEventListener('input', e => { settings.tempo = +e.target.value; save(); outs(); });
}
let rt = 0;
window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(buildKeyboard, 150); });
window.addEventListener('orientationchange', () => { clearTimeout(rt); rt = setTimeout(buildKeyboard, 350); });

bindSettings();
syncFs();
if (standalone() || custom.length) keepStorage();
mode = store.get('mode', 'practice') === 'free' ? 'free' : 'practice';
loadSong(store.get('last', 'mary'));
if (inAppBrowser){ $('noticeText').textContent = 'This app’s built-in browser can’t use the microphone, so Key Coach can’t hear you here. ' + openInBrowserText; $('notice').hidden = false; }
if (!store.get('introDone', false)) openIntro();
}
